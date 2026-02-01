# SolStable - Algorithmic Stablecoin Protocol on Solana

<div align="center">

![Solana](https://img.shields.io/badge/Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)
![Anchor](https://img.shields.io/badge/Anchor-0.30.1-blue?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js&logoColor=white)

**A decentralized, over-collateralized stablecoin protocol built on Solana**


</div>

---

## 📖 Table of Contents

- [Overview](#overview)
- [Key Features](#-key-features)
- [Core Concepts](#-core-concepts)
- [Protocol Mechanics](#-protocol-mechanics)
- [Architecture](#-architecture)
- [Smart Contract Details](#-smart-contract-details)
- [End-to-End Flow](#-end-to-end-flow)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [Testing](#-testing)
- [Security](#-security)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**SolStable** is a decentralized algorithmic stablecoin protocol built on the Solana blockchain. Users can deposit SOL as collateral to mint USD-pegged stablecoins. The protocol uses **Pyth Network** for real-time price feeds, ensuring accurate collateralization and liquidation mechanics.

The protocol maintains stability through:
- **Over-collateralization** - Users must maintain collateral value above their minted debt
- **Liquidation mechanism** - Undercollateralized positions can be liquidated by anyone
- **Health factor monitoring** - Real-time tracking of position safety

---

## 🌟 Key Features

| Feature | Description |
|---------|-------------|
| **SOL Collateralization** | Deposit native SOL to back your stablecoin positions |
| **USD-Pegged Stablecoin** | Mint stablecoins pegged 1:1 to the US Dollar |
| **Real-time Price Feeds** | Pyth Network oracle integration for accurate pricing |
| **Health Factor System** | Visual indicator of position safety (1.0 = minimum) |
| **Liquidation Protection** | 80% liquidation threshold with 5% bonus for liquidators |
| **Permissionless Liquidations** | Anyone can liquidate unhealthy positions and earn rewards |
| **Token2022 Standard** | Built using Solana's latest token standard |
| **Modern Frontend** | Next.js dashboard for easy protocol interaction |

---

## 💡 Core Concepts

### Collateralization Ratio

The **collateralization ratio** represents the value of your deposited collateral relative to your minted stablecoins:

```
Collateralization Ratio = (Collateral Value in USD / Minted Stablecoins) × 100%
```

**Example:** If you deposit 10 SOL worth $1,000 and mint 500 stablecoins, your collateralization ratio is 200%.

### Health Factor

The **health factor** is a crucial metric that determines the safety of your position:

```
Health Factor = (Collateral Value × Liquidation Threshold) / Total Debt
```

| Health Factor | Status |
|---------------|--------|
| > 1.5 | ✅ Safe - Position is well-collateralized |
| 1.0 - 1.5 | ⚠️ Caution - Consider adding collateral |
| < 1.0 | 🚨 Danger - Position can be liquidated |

### Liquidation Threshold

The protocol uses an **80% liquidation threshold**. This means:
- Your collateral is valued at 80% of its market price for health calculations
- Provides a safety buffer against sudden price drops
- Prevents bad debt from accumulating in the protocol

### Liquidation Bonus

Liquidators receive a **5% bonus** on top of the debt they repay. This incentivizes:
- Quick liquidation of unhealthy positions
- Maintenance of protocol solvency
- Active participation from arbitrageurs

---

## ⚙️ Protocol Mechanics

### 1. Depositing Collateral & Minting

When a user deposits SOL and mints stablecoins:

1. **Collateral Account Creation** - A unique PDA (Program Derived Address) is created for the user
2. **SOL Transfer** - SOL is transferred to a protocol-controlled escrow account
3. **Health Check** - The protocol verifies the position will remain healthy after minting
4. **Token Minting** - Stablecoins are minted to the user's associated token account

```
Minimum Collateral Required = Mint Amount × (1 / Liquidation Threshold)
                            = Mint Amount × 1.25 (for 80% threshold)
```

### 2. Withdrawing Collateral & Burning

When a user wants to withdraw their collateral:

1. **Health Factor Check** - Verify position remains healthy after withdrawal
2. **Burn Stablecoins** - User's stablecoins are burned from their token account
3. **Release Collateral** - SOL is transferred back to the user's wallet
4. **Update State** - Collateral account balances are updated

### 3. Liquidation Process

When a position's health factor drops below 1.0:

1. **Detection** - Anyone can identify unhealthy positions on-chain
2. **Liquidator Action** - Liquidator calls `liquidate()` with the debt amount to cover
3. **Debt Repayment** - Liquidator's stablecoins are burned
4. **Collateral Seizure** - Liquidator receives collateral + 5% bonus
5. **Position Update** - Victim's position is updated with reduced debt and collateral

```
Collateral Received = (Debt Covered / SOL Price) × (1 + Liquidation Bonus)
                    = (Debt Covered / SOL Price) × 1.05
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           SolStable Protocol                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐    │
│  │   Frontend   │────▶│   Solana     │────▶│  Stablecoin Program  │    │
│  │   (Next.js)  │     │   Network    │     │      (Anchor)        │    │
│  └──────────────┘     └──────────────┘     └──────────────────────┘    │
│         │                    │                       │                  │
│         │                    │                       │                  │
│         ▼                    ▼                       ▼                  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐    │
│  │    Wallet    │     │    Pyth      │     │      On-chain        │    │
│  │   Adapter    │     │   Oracle     │     │       State          │    │
│  └──────────────┘     └──────────────┘     └──────────────────────┘    │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### On-Chain Components

| Component | Description |
|-----------|-------------|
| **Config Account** | Stores global protocol settings (thresholds, bonus rates) |
| **Mint Account** | PDA-controlled token mint for stablecoins |
| **Collateral Account** | Per-user account tracking deposits and minted tokens |
| **SOL Account** | Per-user escrow holding deposited SOL |

### Off-Chain Components

| Component | Description |
|-----------|-------------|
| **Frontend** | Next.js application for user interaction |
| **Pyth Service** | Fetches and caches price updates from Pyth Network |
| **Wallet Integration** | Supports Phantom, Solflare, Backpack, Coinbase |

---

## 📜 Smart Contract Details

### Program ID

| Network | Program ID |
|---------|------------|
| Devnet | `2dBRKCdYAyU4d6n5zZbsAnSWhbrn12VnGvBYGAa53Dby` |
| Localnet | `7YYzjV1PiTy7X2yCMQqUuAoFeyr2yFVAHCSEsZmHjdEp` |

### Instructions

#### `initialize_config`
Initializes the protocol configuration. Admin only.
- Creates the config PDA
- Sets up the stablecoin mint account
- Configures default parameters

#### `update_config`
Updates protocol parameters. Admin only.
- `min_health_factor`: Minimum required health factor

#### `deposit_collateral_and_mint_tokens`
Deposits SOL and mints stablecoins.
- `amount_collateral`: Amount of lamports to deposit
- `amount_to_mint`: Amount of stablecoins to mint

#### `redeem_collateral_and_burn_tokens`
Withdraws collateral and burns stablecoins.
- `amount_collateral`: Amount of lamports to withdraw
- `amount_to_burn`: Amount of stablecoins to burn

#### `burn_tokens_only`
Burns stablecoins without withdrawing collateral.
- `amount_to_burn`: Amount of stablecoins to burn

#### `liquidate`
Liquidates an unhealthy position.
- `amount_to_burn`: Amount of debt to cover

### Account Structures

```rust
// Global protocol configuration
pub struct Config {
    pub authority: Pubkey,           // Admin authority
    pub mint_account: Pubkey,        // Stablecoin mint address
    pub liquidation_threshold: u64,  // 8000 = 80%
    pub liquidation_bonus: u64,      // 500 = 5%
    pub min_health_factor: u64,      // 10000 = 1.0
    pub bump: u8,
    pub bump_mint_account: u8,
}

// Per-user collateral position
pub struct Collateral {
    pub depositor: Pubkey,       // User's wallet address
    pub sol_account: Pubkey,     // SOL escrow PDA
    pub token_account: Pubkey,   // User's stablecoin ATA
    pub lamport_balance: u64,    // Deposited SOL in lamports
    pub token_minted: u64,       // Minted stablecoins
    pub is_initialized: bool,
    pub bump: u8,
    pub bump_sol_account: u8,
}
```

### Constants

| Constant | Value | Description |
|----------|-------|-------------|
| `LIQUIDATION_THRESHOLD` | 8000 (80%) | Collateral value factor for health calculation |
| `LIQUIDATION_BONUS` | 500 (5%) | Bonus reward for liquidators |
| `MIN_HEALTH_FACTOR` | 10000 (1.0) | Minimum safe health factor |
| `FEED_ID` | SOL/USD | Pyth price feed identifier |

---

## 🔄 End-to-End Flow

### User Journey: Depositing and Minting

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DEPOSIT & MINT FLOW                              │
└─────────────────────────────────────────────────────────────────────────┘

    User                    Frontend                 Solana Program
     │                         │                          │
     │  1. Enter SOL amount    │                          │
     │  & stablecoin amount    │                          │
     │ ───────────────────────▶│                          │
     │                         │                          │
     │                         │  2. Fetch Pyth price     │
     │                         │     update               │
     │                         │ ────────────────────────▶│
     │                         │                          │
     │                         │  3. Calculate health     │
     │                         │     factor preview       │
     │                         │◀────────────────────────│
     │                         │                          │
     │  4. Review & confirm    │                          │
     │◀─────────────────────── │                          │
     │                         │                          │
     │  5. Sign transaction    │                          │
     │ ───────────────────────▶│                          │
     │                         │                          │
     │                         │  6. Submit transaction   │
     │                         │     with price update    │
     │                         │ ────────────────────────▶│
     │                         │                          │
     │                         │                   ┌──────┴──────┐
     │                         │                   │ • Validate  │
     │                         │                   │   health    │
     │                         │                   │ • Transfer  │
     │                         │                   │   SOL       │
     │                         │                   │ • Mint      │
     │                         │                   │   tokens    │
     │                         │                   └──────┬──────┘
     │                         │                          │
     │                         │  7. Transaction          │
     │                         │     confirmed            │
     │                         │◀────────────────────────│
     │                         │                          │
     │  8. Success notification│                          │
     │◀─────────────────────── │                          │
     │                         │                          │
```

### User Journey: Withdrawing and Burning

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       WITHDRAW & BURN FLOW                              │
└─────────────────────────────────────────────────────────────────────────┘

    User                    Frontend                 Solana Program
     │                         │                          │
     │  1. Enter withdraw      │                          │
     │     amount & burn amt   │                          │
     │ ───────────────────────▶│                          │
     │                         │                          │
     │                         │  2. Validate remaining   │
     │                         │     health factor        │
     │                         │ ────────────────────────▶│
     │                         │                          │
     │  3. Preview new         │                          │
     │     position            │                          │
     │◀─────────────────────── │                          │
     │                         │                          │
     │  4. Confirm & sign      │                          │
     │ ───────────────────────▶│                          │
     │                         │                          │
     │                         │  5. Execute redeem       │
     │                         │ ────────────────────────▶│
     │                         │                          │
     │                         │                   ┌──────┴──────┐
     │                         │                   │ • Check     │
     │                         │                   │   health    │
     │                         │                   │ • Burn      │
     │                         │                   │   tokens    │
     │                         │                   │ • Transfer  │
     │                         │                   │   SOL back  │
     │                         │                   └──────┬──────┘
     │                         │                          │
     │  6. SOL received        │                          │
     │◀─────────────────────────────────────────────────│
     │                         │                          │
```

### Liquidation Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        LIQUIDATION FLOW                                 │
└─────────────────────────────────────────────────────────────────────────┘

    Liquidator              Unhealthy Position           Program
        │                         │                         │
        │  1. Monitor positions   │                         │
        │ ────────────────────────────────────────────────▶│
        │                         │                         │
        │  2. Identify position   │                         │
        │     with HF < 1.0       │                         │
        │◀────────────────────────────────────────────────│
        │                         │                         │
        │  3. Call liquidate()    │                         │
        │     with debt amount    │                         │
        │ ────────────────────────────────────────────────▶│
        │                         │                         │
        │                         │                  ┌──────┴──────┐
        │                         │                  │ • Verify    │
        │                         │                  │   HF < 1.0  │
        │                         │                  │ • Calculate │
        │                         │                  │   collateral│
        │                         │                  │   + bonus   │
        │                         │                  │ • Burn      │
        │                         │                  │   liquidator│
        │                         │                  │   tokens    │
        │                         │                  │ • Transfer  │
        │                         │                  │   collateral│
        │                         │                  │   + 5%      │
        │                         │                  └──────┬──────┘
        │                         │                         │
        │  4. Receive collateral  │                         │
        │     + 5% bonus          │                         │
        │◀────────────────────────────────────────────────│
        │                         │                         │
        │                         │  5. Position updated    │
        │                         │     (debt reduced)      │
        │                         │◀────────────────────────│
```

### Complete Protocol State Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      POSITION STATE MACHINE                             │
└─────────────────────────────────────────────────────────────────────────┘

                            ┌─────────────┐
                            │   No        │
                            │  Position   │
                            └──────┬──────┘
                                   │
                                   │ deposit_collateral_and_mint()
                                   ▼
                            ┌─────────────┐
                 ┌─────────▶│   Active    │◀─────────┐
                 │          │  Position   │          │
                 │          └──────┬──────┘          │
                 │                 │                  │
                 │    ┌────────────┼────────────┐    │
                 │    │            │            │    │
                 │    ▼            ▼            ▼    │
          deposit() ┌────┐    ┌────────┐    ┌────┐  │ redeem() /
              │      │Safe│    │Caution │    │Risky│  │ burn()
              │      │HF>1.5   │1<HF<1.5│    │HF<1 │──┘
              │      └────┘    └────────┘    └──┬──┘
              │                                  │
              │                                  │ Price drops
              │                                  ▼
              │                           ┌───────────┐
              │                           │Liquidatable│
              │                           │  HF < 1.0  │
              │                           └─────┬─────┘
              │                                 │
              │                                 │ liquidate()
              │                                 ▼
              │                           ┌───────────┐
              └───────────────────────────│ Partially │
                                          │Liquidated │
                                          └───────────┘
```

---

## 🛠️ Tech Stack

### Smart Contract (Backend)

| Technology | Purpose |
|------------|---------|
| **Rust** | Smart contract programming language |
| **Anchor Framework** | Solana development framework |
| **Pyth Network** | Decentralized oracle for price feeds |
| **Token2022** | Solana's latest token program standard |

### Frontend

| Technology | Purpose |
|------------|---------|
| **Next.js 14** | React framework with SSR |
| **Tailwind CSS** | Utility-first CSS framework |
| **@solana/wallet-adapter** | Multi-wallet support |
| **@coral-xyz/anchor** | Client-side Anchor integration |
| **TanStack Query** | Server state management |
| **react-hot-toast** | User notifications |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+
- **Rust** 1.70+
- **Solana CLI** 1.18+
- **Anchor CLI** 0.30.1
- **A Solana Wallet** (Phantom, Solflare, etc.)

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/solstable.git
cd solstable
```

#### 2. Install Smart Contract Dependencies

```bash
cd stablecoin
yarn install
```

#### 3. Build the Program

```bash
anchor build
```

#### 4. Deploy to Devnet

```bash
# Set your wallet
solana config set --keypair ./keypair.json
solana config set --url devnet

# Get devnet SOL
solana airdrop 5

# Deploy
anchor deploy
```

#### 5. Initialize Protocol

```bash
yarn ts-node scripts/initializeConfig.ts
```

#### 6. Setup Frontend

```bash
cd ../Front-end
npm install
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_NETWORK=devnet
NEXT_PUBLIC_RPC_ENDPOINT=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=2dBRKCdYAyU4d6n5zZbsAnSWhbrn12VnGvBYGAa53Dby
```

#### 7. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
Algorithmic Stable Coin/
├── README.md                      # This file
├── stablecoin/                    # Anchor smart contract
│   ├── Anchor.toml                # Anchor configuration
│   ├── Cargo.toml                 # Rust dependencies
│   ├── programs/
│   │   └── stablecoin/
│   │       └── src/
│   │           ├── lib.rs         # Program entry point
│   │           ├── constants.rs   # Protocol constants
│   │           ├── error.rs       # Custom errors
│   │           ├── state/         # Account structures
│   │           │   ├── config.rs
│   │           │   └── collateral.rs
│   │           └── instructions/  # Program instructions
│   │               ├── initialize.rs
│   │               ├── deposit/
│   │               ├── withdraw/
│   │               └── admin/
│   ├── tests/                     # Integration tests
│   └── scripts/                   # Deployment scripts
│
└── Front-end/                     # Next.js frontend
    ├── components/                # React components
    │   ├── layout/                # Layout components
    │   ├── ui/                    # Reusable UI components
    │   ├── dashboard/             # Dashboard components
    │   ├── deposit/               # Deposit page
    │   ├── withdraw/              # Withdraw page
    │   └── liquidations/          # Liquidations page
    ├── contexts/                  # React contexts
    ├── hooks/                     # Custom hooks
    ├── services/                  # Solana interactions
    ├── utils/                     # Utility functions
    └── pages/                     # Next.js pages
```

---

## 🧪 Testing

### Run Unit Tests

```bash
cd stablecoin
anchor test
```

### Test Coverage

The test suite covers:
- ✅ Protocol initialization
- ✅ Deposit and mint operations
- ✅ Withdrawal and burn operations
- ✅ Health factor calculations
- ✅ Liquidation mechanics
- ✅ Edge cases and error handling

---

## 🔒 Security

### Audit Status

⚠️ **This protocol has not been audited.** Use at your own risk.

### Security Features

- **Reentrancy Protection** - State updates before external calls
- **Math Overflow Checks** - All calculations use checked arithmetic
- **PDA Authority** - All protocol accounts are PDA-controlled
- **Price Staleness Checks** - Prices must be recent (< 100 seconds)
- **Health Factor Validation** - Pre and post-operation checks

### Known Risks

1. **Smart Contract Risk** - Bugs may exist in the code
2. **Oracle Risk** - Pyth price feeds could be manipulated or delayed
3. **Liquidation Risk** - Rapid price movements may cause liquidations
4. **Economic Risk** - Black swan events could affect collateralization

---





<div align="center">

**Built with ❤️ on Solana**

</div>
