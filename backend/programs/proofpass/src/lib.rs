use anchor_lang::prelude::*;

declare_id!("imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs");

const MAX_STORAGE_CID_LEN: usize = 64;

#[program]
pub mod proofpass {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("ProofPass Program Initialized!");
        Ok(())
    }

    pub fn issue_credential(
        ctx: Context<IssueCredential>,
        credential_hash: [u8; 32],
        identity_commitment: [u8; 32],
        storage_cid: String,
    ) -> Result<()> {
        let credential = &mut ctx.accounts.credential;
        credential.issuer = *ctx.accounts.issuer.key;
        credential.student_wallet = *ctx.accounts.student_wallet.key;
        credential.credential_hash = credential_hash;
        credential.identity_commitment = identity_commitment;
        credential.storage_cid = storage_cid;
        credential.is_revoked = false;
        credential.bump = ctx.bumps.credential;

        msg!("Credential Issued for student: {}", ctx.accounts.student_wallet.key());
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}

#[derive(Accounts)]
#[instruction(credential_hash: [u8; 32], identity_commitment: [u8; 32], storage_cid: String)]
pub struct IssueCredential<'info> {
    pub issuer: Signer<'info>,
    
    #[account(mut)]
    pub funder: Signer<'info>,

    /// CHECK: This is the student's wallet, only used as a reference
    pub student_wallet: AccountInfo<'info>,

    #[account(
        init,
        payer = funder,
        space = 8 + 32 + 32 + 32 + 32 + 4 + MAX_STORAGE_CID_LEN + 1 + 1,
        seeds = [b"credential", issuer.key().as_ref(), student_wallet.key().as_ref(), credential_hash.as_ref()],
        bump
    )]
    pub credential: Account<'info, CredentialAccount>,

    pub system_program: Program<'info, System>,
}

#[account]
pub struct CredentialAccount {
    pub issuer: Pubkey,
    pub student_wallet: Pubkey,
    pub credential_hash: [u8; 32],
    pub identity_commitment: [u8; 32],
    pub storage_cid: String,
    pub is_revoked: bool,
    pub bump: u8,
}
