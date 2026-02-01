import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { Stablecoin } from "../target/types/stablecoin";
import fs from "fs";
import path from "path";

// Constants from the Rust program
const CONFIG_SEED = "config";
const MINT_ACCOUNT_SEED = "mint_account";

async function initializeConfig() {
  console.log("🚀 Starting config initialization...\n");

  // Set up the provider
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  // Load the program
  const programId = new PublicKey("2dBRKCdYAyU4d6n5zZbsAnSWhbrn12VnGvBYGAa53Dby");
  const program = anchor.workspace.Stablecoin as Program<Stablecoin>;

  console.log("📋 Program ID:", programId.toString());
  console.log("👤 Authority:", provider.wallet.publicKey.toString());
  console.log("🌐 Cluster:", provider.connection.rpcEndpoint);
  console.log();

  // Derive PDAs
  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from(CONFIG_SEED)],
    programId
  );

  const [mintAccountPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from(MINT_ACCOUNT_SEED)],
    programId
  );

  console.log("🔑 Derived PDAs:");
  console.log("  Config PDA:", configPDA.toString());
  console.log("  Mint Account PDA:", mintAccountPDA.toString());
  console.log();

  // Check if config already exists
  try {
    const configAccount = await program.account.config.fetch(configPDA);
    console.log("⚠️  Config already initialized!");
    console.log("📊 Current Config:");
    console.log("  Authority:", configAccount.authority.toString());
    console.log("  Mint Account:", configAccount.mintAccount.toString());
    console.log("  Liquidation Threshold:", configAccount.liquidationThreshold.toString(), "(80%)");
    console.log("  Liquidation Bonus:", configAccount.liquidationBonus.toString(), "(5%)");
    console.log("  Min Health Factor:", configAccount.minHealthFactor.toString());
    console.log();
    console.log("✅ Config is already set up. No action needed.");
    return;
  } catch (error) {
    // Config doesn't exist, proceed with initialization
    console.log("✨ Config not found. Proceeding with initialization...\n");
  }

  try {
    // Get Token-2022 program ID
    const token2022ProgramId = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");

    console.log("📝 Sending transaction...");

    // Initialize the config
    const tx = await program.methods
      .initializeConfig()
      .accounts({
        authority: provider.wallet.publicKey
      })
      .rpc();

    console.log("✅ Transaction successful!");
    console.log("🔗 Transaction signature:", tx);
    console.log();

    // Fetch and display the initialized config
    const configAccount = await program.account.config.fetch(configPDA);
    console.log("📊 Initialized Config:");
    console.log("  Authority:", configAccount.authority.toString());
    console.log("  Mint Account:", configAccount.mintAccount.toString());
    console.log("  Liquidation Threshold:", configAccount.liquidationThreshold.toString(), "(80%)");
    console.log("  Liquidation Bonus:", configAccount.liquidationBonus.toString(), "(5%)");
    console.log("  Min Health Factor:", configAccount.minHealthFactor.toString());
    console.log("  Config Bump:", configAccount.bump);
    console.log("  Mint Account Bump:", configAccount.bumpMintAccount);
    console.log();
    console.log("🎉 Config initialization complete!");

  } catch (error) {
    console.error("❌ Error initializing config:");
    console.error(error);
    throw error;
  }
}

// Run the script
initializeConfig()
  .then(() => {
    console.log("\n✨ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Script failed:");
    console.error(error);
    process.exit(1);
  });
