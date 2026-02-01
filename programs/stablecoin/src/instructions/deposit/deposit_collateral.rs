use anchor_lang::prelude::*;
use crate::constants::{COLLATERAL_SEED, CONFIG_SEED,SOL_ACCOUNT_SEED};
use crate::state::{Collateral, Config};
use crate::{check_health_factor, deposit_sol, mint_token};
use anchor_spl::token_interface::{Mint, TokenAccount,Token2022};
use anchor_spl::associated_token::AssociatedToken;
use pyth_solana_receiver_sdk::price_update::PriceUpdateV2;


#[derive(Accounts)]
pub struct DepositCollateral<'info>{
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
    seeds=[CONFIG_SEED],
    bump= config.bump,
    has_one= mint_account,
    )]
    pub config: Box<Account<'info, Config>>,

    #[account(mut)]
    pub mint_account: InterfaceAccount<'info, Mint>,

    #[account(
        init_if_needed,
        payer = user,
        space= 8+Collateral::INIT_SPACE,
        seeds=[COLLATERAL_SEED, user.key().as_ref()],
        bump,
    )]
    pub collateral_account: Box<Account<'info, Collateral>>,

    #[account(
        mut,
        seeds=[SOL_ACCOUNT_SEED, user.key().as_ref()],
        bump,
    )]
    pub sol_account: SystemAccount<'info>,


    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint=mint_account,
        associated_token::authority=user,
        associated_token::token_program=token_program,

    )]
    pub token_account: InterfaceAccount<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token2022>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    /// CHECK: This is the Pyth price update account
    pub price_update_program: AccountInfo<'info>,
}

impl<'info> DepositCollateral<'info>{
    pub fn deposit_collateral(&mut self, collateral_bump: u8, sol_account_bump: u8, amount_collateral: u64, amount_mint: u64) -> Result<()> {
        if amount_collateral == 0 {
            return Err(crate::error::ErrorCode::CustomError.into());
        }
        if !self.collateral_account.is_initialized {
            self.collateral_account.set_inner(Collateral{
                depositor: self.user.key(),
                sol_account: self.sol_account.key(),
                token_account: self.token_account.key(),
                lamport_balance: self.sol_account.lamports().checked_add(amount_collateral).ok_or(crate::error::ErrorCode::MathOverflow)?,
                token_minted: self.collateral_account.token_minted.checked_add(amount_mint).ok_or(crate::error::ErrorCode::MathOverflow)?,
                is_initialized: true,
                bump: collateral_bump,
                bump_sol_account: sol_account_bump,

            })
        } else {
            self.collateral_account.lamport_balance = self.collateral_account.lamport_balance.checked_add(amount_collateral).ok_or(crate::error::ErrorCode::MathOverflow)?;
            self.collateral_account.token_minted = self.collateral_account.token_minted.checked_add(amount_mint).ok_or(crate::error::ErrorCode::MathOverflow)?;
        }
        let price_update = PriceUpdateV2::try_from_slice(&self.price_update_program.data.borrow())?;
        check_health_factor(
            &self.collateral_account,
            &price_update,
        )?;

        deposit_sol(
            &self.user,
            &self.sol_account,
            &self.system_program,
            amount_collateral,
        )?;

        mint_token(
            &self.mint_account,
            &self.token_account,
            &self.token_program,
            amount_mint,
            self.config.bump_mint_account,
        )?;
        Ok(())
    }
}