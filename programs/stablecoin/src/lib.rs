pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("2dBRKCdYAyU4d6n5zZbsAnSWhbrn12VnGvBYGAa53Dby");

#[program]
pub mod stablecoin {
    use super::*;

    pub fn initialize_config(ctx: Context<IntializeConfig>) -> Result<()> {
        ctx.accounts.initialize_config(ctx.bumps.config, ctx.bumps.mint_account)
    }

    pub fn update_config(ctx: Context<UpdateConfig>, min_health_factor: u64) -> Result<()> {
        ctx.accounts.update_config(min_health_factor)
    }

    pub fn deposit_collateral_and_mint_tokens(ctx: Context<DepositCollateral>, amount_collateral: u64, amount_to_mint: u64) -> Result<()> {
        ctx.accounts.deposit_collateral(ctx.bumps.collateral_account, ctx.bumps.sol_account, amount_collateral, amount_to_mint)
    }

    pub fn redeem_collateral_and_burn_tokens(ctx: Context<RedeemCollateral>, amount_collateral: u64, amount_to_burn: u64) -> Result<()> {
        ctx.accounts.redeem_collateral(amount_collateral, amount_to_burn)
    }

    pub fn liquidate(ctx: Context<Liquidate>, amount_to_burn: u64) -> Result<()> {
        ctx.accounts.liquidate(amount_to_burn)
    }

    pub fn burn_tokens_only(ctx: Context<BurnTokensOnly>, amount_to_burn: u64) -> Result<()> {
        ctx.accounts.burn_tokens_only(amount_to_burn)
    }
}