use anchor_lang::prelude::*;
use anchor_lang::solana_program::native_token::LAMPORTS_PER_SOL;
use pyth_solana_receiver_sdk::price_update::{get_feed_id_from_hex, PriceUpdateV2};

use crate::constants::{FEED_ID, MIN_HEALTH_FACTOR,LIQUIDATION_THRESHOLD};
use crate::state::{Collateral};
use crate::error::ErrorCode;

pub fn check_health_factor(
    collateral:&Account<Collateral>,
    price_feed: &PriceUpdateV2,
) -> Result<()> {
    let health_factor = calculate_health_factor(collateral, price_feed)?;
    if health_factor < MIN_HEALTH_FACTOR {
        return Err(ErrorCode::LowHealthFactor.into());
    }
    Ok(())
}

pub fn calculate_health_factor(
    collateral:&Account<Collateral>,
    price_feed: &PriceUpdateV2, ) -> Result<u64> {
        if collateral.token_minted == 0 {
            msg!("No stablecoin minted, returning max health factor");
            return Ok(u64::MAX);
        }

        let collateral_value_in_usd = get_usd_value(&collateral.lamport_balance, price_feed)?;
    let adjusted_collateral_value = collateral_value_in_usd.checked_mul(LIQUIDATION_THRESHOLD)
            .ok_or(ErrorCode::MathOverflow)?
            .checked_div(10_000)
            .ok_or(ErrorCode::MathOverflow)?;

        let health_factor = adjusted_collateral_value.checked_mul(10_000)
            .ok_or(ErrorCode::MathOverflow)?
            .checked_div(collateral.token_minted)
            .ok_or(ErrorCode::MathOverflow)?;
        Ok(health_factor)
}

pub fn get_usd_value(lamports: &u64, price_feed: &PriceUpdateV2) -> Result<u64> {
    let feed_id = get_feed_id_from_hex(FEED_ID).map_err(|_| ErrorCode::InvalidPriceFeed)?;
    let price = price_feed.get_price_no_older_than(&Clock::get()?,100,&feed_id).map_err(|_| ErrorCode::InvalidPriceFeed)?;
    let price_u64 = price.price as u64;
    let usd_value = lamports.checked_mul(price_u64)
        .ok_or(ErrorCode::MathOverflow)?
        .checked_div(LAMPORTS_PER_SOL)
        .ok_or(ErrorCode::MathOverflow)?;
    Ok(usd_value)
}

pub fn get_lamports_from_usd(usd_amount: &u64, price_feed: &PriceUpdateV2) -> Result<u64>{
    let feed_id = get_feed_id_from_hex(FEED_ID).map_err(|_| ErrorCode::InvalidPriceFeed)?;
    let price = price_feed.get_price_no_older_than(&Clock::get()?,100,&feed_id).map_err(|_| ErrorCode::InvalidPriceFeed)?;
    let price_u64 = price.price as u64;
    let lamports = usd_amount.checked_mul(LAMPORTS_PER_SOL)
        .ok_or(ErrorCode::MathOverflow)?
        .checked_div(price_u64)
        .ok_or(ErrorCode::MathOverflow)?;
    Ok(lamports)
}