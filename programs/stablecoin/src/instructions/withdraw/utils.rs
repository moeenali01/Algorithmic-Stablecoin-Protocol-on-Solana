use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};
use anchor_spl::{token_2022::{burn,Burn}, token_interface::{Mint,Token2022,}};

use crate::constants::SOL_ACCOUNT_SEED;

pub fn withdraw_sol<'info>(
    from: &SystemAccount<'info>,
    to:&AccountInfo<'info>,
    system_program: &Program<'info, System>,
    depositor: &Pubkey,
    amount: u64,
    bump: u8,
)-> Result<()> {
    let signer_seeds: &[&[&[u8]]] = &[&[SOL_ACCOUNT_SEED, depositor.as_ref(), &[bump]]];
    let cpi_accounts = Transfer {
        from: from.to_account_info(),
        to: to.to_account_info(),
    };
    let cpi_program = system_program.to_account_info();
    let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer_seeds);
    transfer(cpi_ctx, amount)
}

pub fn burn_tokens<'info>(
    mint_account: &InterfaceAccount<'info, Mint>,
    token_account: &InterfaceAccount<'info, anchor_spl::token_interface::TokenAccount>,
    token_program: &Program<'info, Token2022>,
    depositor: &Signer<'info>,
    amount: u64,
)-> Result<()> {
    let cpi_accounts = Burn {
        mint: mint_account.to_account_info(),
        from: token_account.to_account_info(),
        authority: depositor.to_account_info(),
    };
    let cpi_program = token_program.to_account_info();
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
    burn(cpi_ctx, amount)
}