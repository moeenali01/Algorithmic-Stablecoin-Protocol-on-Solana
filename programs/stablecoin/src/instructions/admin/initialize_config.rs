use anchor_lang::prelude::*;
use anchor_spl::token_interface::Mint;
use anchor_spl::token_2022::Token2022;

use crate::constants::{CONFIG_SEED, LIQUIDATION_THRESHOLD, LIQUIDATION_BONUS, MIN_HEALTH_FACTOR, MINT_ACCOUNT_SEED};
use crate::state::Config;

#[derive(Accounts)]
pub struct IntializeConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + Config::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump,
    )]
    pub config: Account<'info, Config>,

    #[account(
        init,
        seeds = [MINT_ACCOUNT_SEED],
        payer = authority,
        mint::decimals = 6,
        mint::authority = mint_account,
        mint::freeze_authority = mint_account,
        mint::token_program = token_program,
        bump,
    )]
    pub mint_account: InterfaceAccount<'info, Mint>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token2022>,
}

impl<'info> IntializeConfig<'info>{
    pub fn initialize_config(&mut self, config_bump: u8, mint_account_bump: u8) -> Result<()> {

        let config = &mut self.config;
        config.authority = self.authority.key();
        config.mint_account = self.mint_account.key();
        config.liquidation_threshold = LIQUIDATION_THRESHOLD;
        config.liquidation_bonus = LIQUIDATION_BONUS;
        config.min_health_factor = MIN_HEALTH_FACTOR;
        config.bump = config_bump;
        config.bump_mint_account = mint_account_bump;
        Ok(())
    }
}