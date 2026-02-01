use anchor_lang::prelude::*;
use crate::constants::CONFIG_SEED;

#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = authority,
    )]
    pub config: Account<'info, crate::state::Config>,
}
impl<'info> UpdateConfig<'info>{
    pub fn update_config(&mut self, min_health_factor: u64) -> Result<()> {
        let config = &mut self.config;
        config.min_health_factor = min_health_factor;
        Ok(())
    }
}