use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, Token2022};

use crate::burn_tokens;
use crate::constants::{COLLATERAL_SEED, CONFIG_SEED};
use crate::state::{Collateral, Config};

#[derive(Accounts)]
pub struct BurnTokensOnly<'info> {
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
        bump = collateral_account.bump,
        has_one = token_account,
    )]
    pub collateral_account: Box<Account<'info, Collateral>>,

    #[account(
        mut,
        associated_token::mint = mint_account,
        associated_token::authority = user,
        associated_token::token_program = token_program,
    )]
    pub token_account: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Program<'info, Token2022>,
}

impl<'info> BurnTokensOnly<'info> {
    pub fn burn_tokens_only(&mut self, amount_to_burn: u64) -> Result<()> {
        burn_tokens(
            &self.mint_account,
            &self.token_account,
            &self.token_program,
            &self.user,
            amount_to_burn,
        )?;

        self.collateral_account.token_minted = self.collateral_account
            .token_minted
            .checked_sub(amount_to_burn)
            .unwrap();

        Ok(())
    }
}
