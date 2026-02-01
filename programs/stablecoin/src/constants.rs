use anchor_lang::prelude::*;

#[constant]
pub const CONFIG_SEED: &[u8] = b"config";
#[constant]
pub const MINT_ACCOUNT_SEED: &[u8] = b"mint_account";
pub const COLLATERAL_SEED: &[u8] = b"collateral";
pub const LIQUIDATION_THRESHOLD: u64 = 8000; // 80%
pub const LIQUIDATION_BONUS: u64 = 500; // 5%
pub const MIN_HEALTH_FACTOR: u64 = 1_0000; // 1
pub const SOL_ACCOUNT_SEED: &[u8] = b"sol_account";
pub const FEED_ID: &str = "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";