use anchor_lang ::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, Token2022};
use pyth_solana_receiver_sdk::price_update::PriceUpdateV2;
use crate::{burn_tokens, check_health_factor, withdraw_sol};

use crate::constants::{COLLATERAL_SEED, CONFIG_SEED};
use crate::state::{Collateral, Config};

#[derive(Accounts)]
pub struct RedeemCollateral<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = mint_account,
    )]
    pub config: Box<Account<'info, Config>>,

    #[account(mut)]
    pub mint_account: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        seeds = [COLLATERAL_SEED, user.key().as_ref()],
        bump=collateral_account.bump,
        has_one = sol_account,
        has_one=token_account,
    )]
    pub collateral_account: Box<Account<'info, Collateral>>,

    #[account(mut)]
    pub sol_account: SystemAccount<'info>,
        
    #[account(
        mut,
        associated_token::mint = mint_account,
        associated_token::authority = user,
        associated_token::token_program = token_program,
    )]
    pub token_account: InterfaceAccount<'info, TokenAccount>,

    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token2022>,
    /// CHECK: This is the Pyth price update account
    pub price_update_program: AccountInfo<'info>,
}

impl<'info> RedeemCollateral<'info> {
    pub fn redeem_collateral(&mut self, amount_collateral: u64, amount_to_burn: u64) -> Result<()> {

        let price_update = PriceUpdateV2::try_from_slice(&self.price_update_program.data.borrow())?;
        check_health_factor(
            &self.collateral_account,
            &price_update,
        )?;

        burn_tokens(
            &self.mint_account,
            &self.token_account,
            &self.token_program,
            &self.user,
            amount_to_burn,
        )?;

        withdraw_sol(
            &self.sol_account,
            &self.user.to_account_info(),
            &self.system_program,
            &self.user.key(),
            amount_collateral,
            self.collateral_account.bump_sol_account,
        )?;
        // Implement the logic for redeeming collateral and burning tokens here
        Ok(())
    }
}