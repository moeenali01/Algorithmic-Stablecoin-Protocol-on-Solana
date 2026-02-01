
import { PublicKey } from "@solana/web3.js";

export interface PDAResults {
  // Config: The main settings for the entire protocol
  config: {
    address: PublicKey;  // Where the config is stored
    bump: number;        // A special number to generate the address
  };

  // Mint: Where the stablecoin tokens are created
  mint: {
    address: PublicKey;  // Where the mint is stored
    bump: number;        // Special number for this address
  };

  // Collateral: User's deposit information
  collateral: {
    address: PublicKey;  // Where user's collateral info is stored
    bump: number;        // Special number for this address
  };

  // SOL Account: Where the actual SOL is stored
  solAccount: {
    address: PublicKey;  // Where the SOL is stored
    bump: number;        // Special number for this address
  };
}


export function derivePDAs(
  programId: PublicKey,      // Your program's ID
  userPublicKey: PublicKey   // User's wallet address
): PDAResults {

  // ============================================================================
  // FIND CONFIG PDA
  // ============================================================================
  // Config is global (same for everyone)
  // Seed: just the word "config"

  const [configPDA, configBump] = PublicKey.findProgramAddressSync(
    [Buffer.from("config")],  // Seed: convert "config" to bytes
    programId                  // Your program's ID
  );


  const [mintPDA, mintBump] = PublicKey.findProgramAddressSync(
    [Buffer.from("mint_account")],  // Seed: convert "mint_account" to bytes
    programId                        // Your program's ID
  );


  const [collateralPDA, collateralBump] = PublicKey.findProgramAddressSync(
    [
      Buffer.from("collateral"),        // Seed part 1: the word "collateral"
      userPublicKey.toBuffer()          // Seed part 2: user's address as bytes
    ],
    programId                            // Your program's ID
  );


  const [solAccountPDA, solBump] = PublicKey.findProgramAddressSync(
    [
      Buffer.from("sol_account"),       // Seed part 1: "sol_account"
      userPublicKey.toBuffer()          // Seed part 2: user's address
    ],
    programId                            // Your program's ID
  );

  

  return {
    config: {
      address: configPDA,      // The address we found
      bump: configBump         // The bump number
    },
    mint: {
      address: mintPDA,
      bump: mintBump
    },
    collateral: {
      address: collateralPDA,
      bump: collateralBump
    },
    solAccount: {
      address: solAccountPDA,
      bump: solBump
    },
  };
}