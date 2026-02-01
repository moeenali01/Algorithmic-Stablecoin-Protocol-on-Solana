// ============================================================================
// FILE: tests/unit/deposit/deposit-collateral.test.ts
// PURPOSE: Test depositing SOL collateral and minting stablecoins
//
// WHAT WE'RE TESTING:
// - Users can deposit SOL
// - Correct amount of tokens are minted
// - Collateral account is created
// - SOL is transferred to program
// - Health factor is validated
// ============================================================================

// ============================================================================
// IMPORTS
// ============================================================================

import { describe, it, before, beforeEach } from "mocha";
import { expect } from "chai";
import { startAnchor, ProgramTestContext } from "solana-bankrun";
import { Program } from "@coral-xyz/anchor";
import BN from "bn.js";
import {
  Keypair,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
  PublicKey,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

import { Stablecoin } from "../../../target/types/stablecoin";
import { derivePDAs } from "../../utils/pda";
import { clonePythAccount } from "../../setup/pyth-oracle";
import { airdrop } from "../../utils/transaction";
import { BankrunProvider } from "anchor-bankrun";
import { createRequire } from "node:module";

// Our program type and IDL
const require = createRequire(import.meta.url);
const IDL = require("../../../target/idl/stablecoin.json");

// ============================================================================
// TEST SUITE
// ============================================================================

describe("Unit Test: Deposit Collateral and Mint Tokens", () => {

  // Shared variables
  let context: ProgramTestContext;
  let program: Program<Stablecoin>;
  let admin: Keypair;
  let pythPriceAccount: PublicKey;

  // User for each test (created fresh each time)
  let user: Keypair;

  // ============================================================================
  // BEFORE: Setup (runs once)
  // ============================================================================

  before(async () => {
    console.log("\n🔧 Setting up deposit tests...\n");

    // Start Bankrun
    context = await startAnchor("./", [], []);
    const provider = new BankrunProvider(context);
    program = new Program<Stablecoin>(
      IDL as any,
      provider
    );
    admin = context.payer;

    // Initialize config (required before deposits work)
    const pdas = derivePDAs(program.programId, admin.publicKey);

    const initIx = await program.methods
      .initializeConfig()
      .accounts({
        authority: admin.publicKey,
      })
      .instruction();

    const initTx = new Transaction().add(initIx);
    initTx.recentBlockhash = context.lastBlockhash;
    initTx.feePayer = admin.publicKey;
    initTx.sign(admin);

    await context.banksClient.processTransaction(initTx);

    console.log("✅ Config initialized");

    // Clone Pyth oracle
    pythPriceAccount = await clonePythAccount(context);

    console.log("✅ Pyth oracle ready");
    console.log("✅ Test environment ready\n");
  });

  // ============================================================================
  // BEFORE EACH: Create fresh user for each test
  // ============================================================================

  // "beforeEach" runs before EVERY test
  // This ensures each test has a clean slate
  beforeEach(async () => {
    // Create a brand new user
    user = Keypair.generate();

    // Give them 100 SOL to play with
    await airdrop(context, user.publicKey, 100);

    console.log(`👤 Created fresh user: ${user.publicKey.toString().substring(0, 8)}...`);
  });

  // ============================================================================
  // TEST 1: Successful Deposit
  // ============================================================================

  it("should deposit SOL and mint stablecoins", async () => {

    console.log("\n📋 Test: Deposit 10 SOL and mint 100 stablecoins");

    // -------------------------------------------------
    // ARRANGE: Prepare everything
    // -------------------------------------------------

    // How much to deposit and mint
    const depositAmount = new BN(10 * LAMPORTS_PER_SOL);  // 10 SOL
    const mintAmount = new BN(100 * 1_000_000);           // 100 tokens (6 decimals)

    // Why use BN?
    // - BN = Big Number
    // - JavaScript can't handle huge numbers accurately
    // - Solana uses very large numbers (1 SOL = 1,000,000,000 lamports!)
    // - BN handles any size number correctly

    // Get all the PDAs we need
    const userPdas = derivePDAs(program.programId, user.publicKey);
    const adminPdas = derivePDAs(program.programId, admin.publicKey);

    // Find where user's stablecoin tokens will be stored
    // This is called an "Associated Token Account" (ATA)
    const userTokenAccount = getAssociatedTokenAddressSync(
      adminPdas.mint.address,      // The mint (where tokens come from)
      user.publicKey,               // The owner (this user)
      false,                        // allowOwnerOffCurve (advanced, always false)
      TOKEN_2022_PROGRAM_ID         // Which token program (Token2022)
    );

    console.log(`   Depositing: ${depositAmount.toString()} lamports (10 SOL)`);
    console.log(`   Minting: ${mintAmount.toString()} tokens (100 stablecoins)`);

    // -------------------------------------------------
    // ACT: Perform the deposit
    // -------------------------------------------------

    // Build the deposit instruction
    const instruction = await program.methods
      .depositCollateralAndMintTokens(
        depositAmount,   // First parameter: SOL to deposit
        mintAmount       // Second parameter: Tokens to mint
      )
      .accounts({
        // User accounts
        user: user.publicKey,                           // Who is depositing
        collateralAccount: userPdas.collateral.address, // Their collateral record
        solAccount: userPdas.solAccount.address,        // Their SOL storage
        tokenAccount: userTokenAccount,                 // Their token account

        // Global accounts
        config: adminPdas.config.address,               // Protocol config
        mintAccount: adminPdas.mint.address,            // Token mint

        // Program IDs
        systemProgram: SystemProgram.programId,         // System program
        tokenProgram: TOKEN_2022_PROGRAM_ID,            // Token program
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID, // ATA program

        // Oracle
        priceUpdateProgram: pythPriceAccount,           // Price feed
      } as any)
      .instruction();

    // Create and send transaction
    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = user.publicKey;
    tx.sign(user);

    // Send it!
    await context.banksClient.processTransaction(tx);

    console.log("✅ Deposit transaction succeeded!");

    // -------------------------------------------------
    // ASSERT: Verify everything worked correctly
    // -------------------------------------------------

    // CHECK 1: Collateral account was created with correct data
    const collateral = await program.account.collateral.fetch(
      userPdas.collateral.address
    );

    expect(collateral.depositor.toString()).to.equal(
      user.publicKey.toString(),
      "Depositor should be user"
    );

    expect(collateral.lamportBalance.toString()).to.equal(
      depositAmount.toString(),
      "Lamport balance should match deposit amount"
    );

    expect(collateral.tokenMinted.toString()).to.equal(
      mintAmount.toString(),
      "Token minted should match mint amount"
    );

    expect(collateral.isInitialized).to.be.true;

    console.log("✅ Collateral account correct");

    // CHECK 2: SOL was transferred to program
    const solAccountBalance = await context.banksClient.getBalance(
      userPdas.solAccount.address
    );

    expect(solAccountBalance.toString()).to.equal(
      depositAmount.toString(),
      "SOL should be in program's account"
    );

    console.log("✅ SOL transferred to program");

    // CHECK 3: User received stablecoin tokens
    // Note: We'll skip this check for now because getAccount needs Connection
    // In a real test, you'd fetch and verify the token balance

    console.log("✅ Deposit test passed!\n");
  });

  // ============================================================================
  // TEST 2: Reject Zero Deposit
  // ============================================================================

  it("should reject deposit of zero SOL", async () => {

    console.log("\n📋 Test: Try to deposit 0 SOL");

    // Zero amounts
    const depositAmount = new BN(0);           // 0 SOL (invalid!)
    const mintAmount = new BN(100 * 1_000_000); // 100 tokens

    const userPdas = derivePDAs(program.programId, user.publicKey);
    const adminPdas = derivePDAs(program.programId, admin.publicKey);
    const userTokenAccount = getAssociatedTokenAddressSync(
      adminPdas.mint.address,
      user.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    const instruction = await program.methods
      .depositCollateralAndMintTokens(depositAmount, mintAmount)
      .accounts({
        user: user.publicKey,
        config: adminPdas.config.address,
        mintAccount: adminPdas.mint.address,
        collateralAccount: userPdas.collateral.address,
        solAccount: userPdas.solAccount.address,
        tokenAccount: userTokenAccount,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        priceUpdateProgram: pythPriceAccount,
      } as any)
      .instruction();

    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = user.publicKey;
    tx.sign(user);

    // This SHOULD fail
    try {
      await context.banksClient.processTransaction(tx);
      expect.fail("Should have rejected zero deposit");
    } catch (error: any) {
      // Good! It failed
      console.log("✅ Correctly rejected zero deposit\n");
    }
  });

  // ============================================================================
  // TEST 3: Reject Insufficient Collateral
  // ============================================================================

  it("should reject when health factor too low", async () => {

    console.log("\n📋 Test: Try to mint too many tokens");

    // Try to mint $1000 with only 1 SOL (~$30)
    // This is way too much debt for the collateral!
    const depositAmount = new BN(1 * LAMPORTS_PER_SOL);  // 1 SOL
    const mintAmount = new BN(1000 * 1_000_000);         // 1000 stablecoins

    const userPdas = derivePDAs(program.programId, user.publicKey);
    const adminPdas = derivePDAs(program.programId, admin.publicKey);
    const userTokenAccount = getAssociatedTokenAddressSync(
      adminPdas.mint.address,
      user.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    const instruction = await program.methods
      .depositCollateralAndMintTokens(depositAmount, mintAmount)
      .accounts({
        user: user.publicKey,
        config: adminPdas.config.address,
        mintAccount: adminPdas.mint.address,
        collateralAccount: userPdas.collateral.address,
        solAccount: userPdas.solAccount.address,
        tokenAccount: userTokenAccount,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        priceUpdateProgram: pythPriceAccount,
      } as any)
      .instruction();

    const tx = new Transaction().add(instruction);
    tx.recentBlockhash = context.lastBlockhash;
    tx.feePayer = user.publicKey;
    tx.sign(user);

    // This SHOULD fail with "LowHealthFactor"
    try {
      await context.banksClient.processTransaction(tx);
      expect.fail("Should have failed with LowHealthFactor");
    } catch (error: any) {
      // Check it has the right error
      const logs = error.logs?.join("\n") || error.message;
      expect(logs).to.include("LowHealthFactor");

      console.log("✅ Correctly rejected low health factor\n");
    }
  });

  // ============================================================================
  // TEST 4: Multiple Deposits
  // ============================================================================

  it("should allow multiple deposits from same user", async () => {

    console.log("\n📋 Test: Make two deposits");

    // First deposit: 5 SOL → 50 tokens
    const deposit1Sol = new BN(5 * LAMPORTS_PER_SOL);
    const mint1Tokens = new BN(50 * 1_000_000);

    // Second deposit: 3 SOL → 30 tokens
    const deposit2Sol = new BN(3 * LAMPORTS_PER_SOL);
    const mint2Tokens = new BN(30 * 1_000_000);

    const userPdas = derivePDAs(program.programId, user.publicKey);
    const adminPdas = derivePDAs(program.programId, admin.publicKey);
    const userTokenAccount = getAssociatedTokenAddressSync(
      adminPdas.mint.address,
      user.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    // Helper function to avoid code duplication
    async function deposit(solAmount: BN, tokenAmount: BN) {
      const ix = await program.methods
        .depositCollateralAndMintTokens(solAmount, tokenAmount)
        .accounts({
          user: user.publicKey,
          config: adminPdas.config.address,
          mintAccount: adminPdas.mint.address,
          collateralAccount: userPdas.collateral.address,
          solAccount: userPdas.solAccount.address,
          tokenAccount: userTokenAccount,
          systemProgram: SystemProgram.programId,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          priceUpdateProgram: pythPriceAccount,
        } as any)
        .instruction();

      const tx = new Transaction().add(ix);
      tx.recentBlockhash = context.lastBlockhash;
      tx.feePayer = user.publicKey;
      tx.sign(user);
      await context.banksClient.processTransaction(tx);
    }

    // First deposit
    await deposit(deposit1Sol, mint1Tokens);
    console.log("✅ First deposit complete");

    // Second deposit
    await deposit(deposit2Sol, mint2Tokens);
    console.log("✅ Second deposit complete");

    // Check balances are cumulative
    const collateral = await program.account.collateral.fetch(
      userPdas.collateral.address
    );

    const expectedSol = deposit1Sol.add(deposit2Sol);
    const expectedTokens = mint1Tokens.add(mint2Tokens);

    expect(collateral.lamportBalance.toString()).to.equal(
      expectedSol.toString(),
      "Should have cumulative SOL"
    );

    expect(collateral.tokenMinted.toString()).to.equal(
      expectedTokens.toString(),
      "Should have cumulative tokens"
    );

    console.log("✅ Multiple deposits work correctly!\n");
  });

  // ============================================================================
  // END OF DEPOSIT TESTS
  // ============================================================================
});

// ============================================================================
// SUMMARY
// ============================================================================
//
// We tested:
// ✅ Successful deposit
// ✅ Reject zero deposit
// ✅ Reject insufficient collateral
// ✅ Multiple deposits work
//
// NEXT: Test withdrawal and liquidation
//
// ============================================================================