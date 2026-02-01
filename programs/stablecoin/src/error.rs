use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Custom error message")]
    CustomError,
    #[msg("Health factor is too low")]
    LowHealthFactor,
    #[msg("Math operation resulted in overflow")]
    MathOverflow,
    #[msg("Invalid price feed")]
    InvalidPriceFeed,
    #[msg("Health factor is above minimum threshold")]
    AboveMinHealthFactor,
}
