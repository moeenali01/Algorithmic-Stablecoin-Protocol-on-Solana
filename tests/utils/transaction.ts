
// Import types we need
import { Transaction, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { ProgramTestContext } from "solana-bankrun";

export async function sendAndConfirmTransaction(
  context: ProgramTestContext,   // Our test environment
  transaction: Transaction,       // The transaction to send
  signers: Keypair[]             // Who needs to sign it
): Promise<void> {

  
  transaction.recentBlockhash = context.lastBlockhash;

  transaction.feePayer = signers[0].publicKey;

  transaction.sign(...signers);

  await context.banksClient.processTransaction(transaction);
}

export async function airdrop(
  context: ProgramTestContext,   // Our test environment
  recipient: PublicKey,          // Who gets the SOL
  amountSol: number              // Amount in SOL (e.g., 10 SOL)
): Promise<void> {


  const lamports = BigInt(amountSol * 1_000_000_000);

  
  const currentBalance = await context.banksClient.getBalance(recipient);

  
  await context.setAccount(recipient, {
    lamports: Number(currentBalance + lamports),  // Old balance + new SOL
    data: Buffer.alloc(0),                // No data (just SOL)
    owner: SystemProgram.programId,       // Owned by Solana system
    executable: false,                    // Not a program
    rentEpoch: 0,                         // Rent info (not important)
  });

  console.log(`✅ Airdropped ${amountSol} SOL to ${recipient.toString()}`);
}
