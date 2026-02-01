# Scripts

This folder contains utility scripts for managing the Stablecoin program.

## Available Scripts

### `initializeConfig.ts`

Initializes the program's global configuration account and mint account.

**What it does:**
- Creates the Config PDA (Program Derived Address) with default settings
- Creates the Mint Account PDA for the stablecoin token
- Sets up initial configuration values:
  - Liquidation Threshold: 8000 (80%)
  - Liquidation Bonus: 500 (5%)
  - Min Health Factor: 1.0000
  - Authority: Your wallet's public key

**Usage:**

```bash
# Make sure you're in the stablecoin directory
cd /path/to/stablecoin

# Run with ts-node (recommended)
npx ts-node --esm scripts/initializeConfig.ts

# Or using anchor's test runner
anchor run initialize-config
```

**Prerequisites:**
- Anchor CLI installed
- Program deployed to devnet
- Wallet configured in `Anchor.toml` with sufficient SOL for transaction fees
- Environment variables set (if not using Anchor.toml defaults)

**Environment Setup:**

The script uses Anchor's environment provider, which reads from:
1. `Anchor.toml` for cluster and wallet settings
2. Environment variables (if set):
   - `ANCHOR_PROVIDER_URL` - RPC endpoint
   - `ANCHOR_WALLET` - Path to wallet keypair

**Output:**

The script will:
- Display the program ID and authority
- Show derived PDA addresses
- Check if config already exists
- Initialize the config if not already set up
- Display the final configuration values

**Error Handling:**

- If the config is already initialized, the script will display the current values and exit gracefully
- If there's an error during initialization, it will display the error and exit with code 1

## Adding to package.json

You can add this script to your `package.json` for easier access:

```json
{
  "scripts": {
    "init-config": "ts-node --esm scripts/initializeConfig.ts"
  }
}
```

Then run with:
```bash
yarn init-config
```
