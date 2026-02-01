
// Import what we need
import { Connection, PublicKey } from "@solana/web3.js";
import { ProgramTestContext } from "solana-bankrun";


export const SOL_USD_PRICE_FEED_ID =
  "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";

export const PYTH_SOL_USD_ACCOUNT = new PublicKey(
  "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d"
);

export async function clonePythAccount(
  context: ProgramTestContext  // Our test environment
): Promise<PublicKey> {


  const mainnetConnection = new Connection(
    "https://api.mainnet-beta.solana.com",  // Mainnet RPC endpoint
    "confirmed"                              // Commitment level
  );



  console.log("📡 Fetching Pyth account from mainnet...");

  // ============================================================================
  // STEP 2: Fetch the Pyth Account
  // ============================================================================

  // Download the account data from mainnet
  const accountInfo = await mainnetConnection.getAccountInfo(
    PYTH_SOL_USD_ACCOUNT  // The Pyth price account address
  );

  // Check if we actually got the account
  if (!accountInfo) {
    throw new Error("Could not fetch Pyth account from mainnet");
  }

  // What did we get?
  // - accountInfo.data: Raw bytes containing price information
  // - accountInfo.lamports: How much SOL the account has
  // - accountInfo.owner: Who owns this account (Pyth program)

  console.log(`✅ Fetched Pyth account: ${accountInfo.data.length} bytes`);

  // ============================================================================
  // STEP 3: Copy the Account into Bankrun
  // ============================================================================

  // Now we'll create an exact copy of this account in our test environment
  await context.setAccount(PYTH_SOL_USD_ACCOUNT, {
    lamports: accountInfo.lamports,      // Copy SOL balance
    data: accountInfo.data,              // Copy all the price data
    owner: accountInfo.owner,            // Copy owner (Pyth program)
    executable: accountInfo.executable,  // Is it a program? (no)
    rentEpoch: accountInfo.rentEpoch ?? 0,  // Rent info
  });

  // What happened?
  // - We created a clone of the real Pyth account
  // - This clone lives in our test environment (Bankrun)
  // - It has the same data as the real account
  // - Now our program can read prices from it!

  console.log("✅ Cloned Pyth account into Bankrun");

  // ============================================================================
  // STEP 4: Return the Address
  // ============================================================================

  // Return the address so tests can use it
  return PYTH_SOL_USD_ACCOUNT;
}

