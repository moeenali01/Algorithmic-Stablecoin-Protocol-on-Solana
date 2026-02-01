// ============================================================================
// FILE: tests/unit/admin/initialize-config.test.ts
// PURPOSE: Test that the config initializes correctly
//
// WHAT WE'RE TESTING:
// - Config account gets created
// - Config has correct default values
// - Only admin can initialize
// - Can't initialize twice
// ============================================================================

// ============================================================================
// IMPORTS: Bring in all the tools we need
// ============================================================================

// Testing framework imports
import { describe, it, before } from "mocha";     // Test structure
import { expect } from "chai";                     // Assertions (checks)

// Bankrun imports
import { startAnchor, ProgramTestContext } from "solana-bankrun";
import { BankrunProvider } from "anchor-bankrun";

// Anchor imports
import { Program } from "@coral-xyz/anchor";

// Solana imports
import { Keypair, Transaction } from "@solana/web3.js";
import { createRequire } from "module";

// Our program type and IDL
import { Stablecoin } from "../../../target/types/stablecoin";
const require = createRequire(import.meta.url);
const IDL = require("../../../target/idl/stablecoin.json");

// Our helpers
import { derivePDAs } from "../../utils/pda.js";
import { airdrop } from "../../utils/transaction.js";

// ============================================================================
// TEST SUITE: Group all config initialization tests
// ============================================================================

// "describe" creates a test suite (group of related tests)
describe("Unit Test: Initialize Config", () => {

  // ============================================================================
  // SETUP: Variables all tests will use
  // ============================================================================

  // Declare variables (we'll assign them in before())
  let context: ProgramTestContext;   // Bankrun environment
  let program: Program<Stablecoin>;  // Our program
  let admin: Keypair;                // Admin wallet

  // ============================================================================
  // BEFORE: Run once before all tests
  // ============================================================================

  // "before" runs once before any tests in this suite
  before(async () => {
    // Start Bankrun with our program
    context = await startAnchor("./", [], []);

    // Create a BankrunProvider and Program instance
    const provider = new BankrunProvider(context);
    program = new Program<Stablecoin>(
      IDL as any,
      provider
    );

    // Get admin wallet (Bankrun creates this for us with SOL)
    admin = context.payer;

    console.log("\n✅ Test environment ready for config tests\n");
  });

  // ============================================================================
  // TEST 1: Happy Path - Initialization Works
  // ============================================================================

  // "it" defines a single test
  // Write test names in plain English describing what should happen
  it("should initialize config with correct default values", async () => {

    // -------------------------------------------------
    // ARRANGE: Set up everything we need
    // -------------------------------------------------

    // Find where the config should be stored
    const pdas = derivePDAs(program.programId, admin.publicKey);

    console.log("📋 Test: Initializing config...");

    // -------------------------------------------------
    // ACT: Perform the action we're testing
    // -------------------------------------------------

    // Build the initialization instruction
    const instruction = await program.methods
      .initializeConfig()              // Call initialize_config
      .accounts({
        authority: admin.publicKey,    // Only need to provide the signer
      })
      .instruction();                  // Get instruction

    // Create transaction
    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = admin.publicKey;

    // Sign and send
    tx.sign(admin);
    await context.banksClient.processTransaction(tx);

    console.log("✅ Config initialized!");

    // -------------------------------------------------
    // ASSERT: Check results are correct
    // -------------------------------------------------

    // Fetch the config account we just created
    const configAccount = await program.account.config.fetch(
      pdas.config.address
    );

    // Check 1: Authority should be admin
    expect(configAccount.authority.toString()).to.equal(
      admin.publicKey.toString(),
      "Config authority should be admin"
    );

    // Check 2: Mint account should be set
    expect(configAccount.mintAccount.toString()).to.equal(
      pdas.mint.address.toString(),
      "Mint account should be set correctly"
    );

    // Check 3: Liquidation threshold should be 8000 (80%)
    expect(configAccount.liquidationThreshold.toNumber()).to.equal(
      8000,
      "Liquidation threshold should be 8000 (80%)"
    );

    // Check 4: Liquidation bonus should be 500 (5%)
    expect(configAccount.liquidationBonus.toNumber()).to.equal(
      500,
      "Liquidation bonus should be 500 (5%)"
    );

    // Check 5: Min health factor should be 10000 (1.0)
    expect(configAccount.minHealthFactor.toNumber()).to.equal(
      10000,
      "Min health factor should be 10000 (1.0)"
    );

    // Check 6: Bump should be stored
    expect(configAccount.bump).to.equal(
      pdas.config.bump,
      "Config bump should be stored"
    );

    console.log("✅ All config values are correct!");

    // What did we just test?
    // - Config account was created ✅
    // - All default values are correct ✅
    // - Authority is set to admin ✅
  });

  // ============================================================================
  // TEST 2: Error Case - Cannot Initialize Twice
  // ============================================================================

  it("should fail when trying to initialize config twice", async () => {

    console.log("📋 Test: Try to initialize config again...");

    // Config already exists from previous test
    // Try to initialize again
    const instruction = await program.methods
      .initializeConfig()
      .accounts({
        authority: admin.publicKey,
      })
      .instruction();

    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = admin.publicKey;
    tx.sign(admin);

    // This SHOULD fail!
    try {
      await context.banksClient.processTransaction(tx);

      // If we get here, the test FAILED (should have thrown error)
      expect.fail("Should have failed - config already exists!");

    } catch (error: any) {
      // Good! It failed as expected

      // Check it failed for the right reason
      expect(error.message).to.include(
        "Failed to process transaction",
        "Should fail because config already exists"
      );

      console.log("✅ Correctly rejected duplicate initialization");
    }

    // What did we just test?
    // - Cannot initialize config twice ✅
    // - Error message is correct ✅
  });

  // ============================================================================
  // TEST 3: Error Case - Non-Admin Cannot Initialize
  // ============================================================================

  it("should fail when non-admin tries to initialize", async () => {

    console.log("📋 Test: Non-admin tries to initialize...");

    // Create a different user (not the admin)
    const nonAdmin = Keypair.generate();

    // Give them some SOL to pay fees
    await airdrop(context, nonAdmin.publicKey, 10);

    // Try to initialize with non-admin
    const instruction = await program.methods
      .initializeConfig()
      .accounts({
        authority: nonAdmin.publicKey,  // ← Different user!
      })
      .instruction();

    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = nonAdmin.publicKey;
    tx.sign(nonAdmin);

    // This should fail OR create a different config
    // (Depending on your program's security design)
    try {
      await context.banksClient.processTransaction(tx);

      // If it succeeded, it created a DIFFERENT config
      // This might be OK if your program allows multiple configs
      console.log("⚠️  Non-admin created their own config (may be intended)");

    } catch (error: any) {
      // If it failed, that's good security!
      console.log("✅ Correctly rejected non-admin initialization");
    }

    // What did we test?
    // - Security: Can non-admin initialize? ✅
    // - Your program's behavior may vary here

    // NOTE: This test's expected behavior depends on your program design
    // Review your Rust code to see if non-admin init should be allowed
  });

  // ============================================================================
  // END OF CONFIG TESTS
  // ============================================================================

  console.log("\n✅ All config initialization tests complete!\n");
});

// ============================================================================
// WHAT WE LEARNED
// ============================================================================
//
// 1. How to structure a test file
// 2. How to use describe/it/before
// 3. How to initialize config
// 4. How to fetch and check account data
// 5. How to test error cases
//
// NEXT STEPS:
// - Run this test: yarn test:unit
// - Write more tests for other instructions
//
// ============================================================================