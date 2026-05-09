# ProofPass devnet deployment and program docs

## Status

- Deployment succeeded on devnet.
- Deploy authority: /home/buumba/.config/solana/id.json (pubkey: 6n5qBdh7TxSRxP2EcjjaFLG6Q7byEHV64XtQdst7jwkm)
- IDL metadata account: ATyAKSyAsi4xJDo9RHf5ZYRRQTYCrpoe5ebyaS5iFAn
- Devnet RPC: https://api.devnet.solana.com

## Program ID

- proofpass: imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs

## Build and deploy

1) Build and generate IDL

   anchor build

2) Fund the deploy authority (devnet)

   solana airdrop 2 --url https://api.devnet.solana.com
   solana balance --url https://api.devnet.solana.com

3) Deploy

  anchor program deploy --provider.cluster devnet --provider.wallet /home/buumba/.config/solana/id.json

## System integration

### Web app (Next.js)

Defaults to devnet and the deployed program id. Optional override:

- NEXT_PUBLIC_PROOFPASS_PROGRAM_ID=imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs

### Server (sponsor signer)

The backend sponsors transactions. Provide one of the following env vars:

- SOLANA_PRIVATE_KEY (base58 secret key)
- SOLANA_KEYPAIR_PATH (path to json keypair file)

Optional RPC override:

- SOLANA_RPC_URL=https://api.devnet.solana.com

### Scripts

scripts/cli-test.ts uses the deployed program id and devnet by default.
Optional RPC override:

- SOLANA_RPC_URL=https://api.devnet.solana.com

## On-chain test (devnet)

Script:

- node scripts/devnet-issue.js

Run details (2026-05-09):

- Program ID: imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs
- Issuer/Funder: 6n5qBdh7TxSRxP2EcjjaFLG6Q7byEHV64XtQdst7jwkm
- Student Wallet: GjqZQQyWC5FwAy9B1hTKKkZv6Q61Myz2BeSskGsVtUB
- Credential PDA: 8ZGF5QgPbHTh2p55Z7AkX6wJ7AqB3SzS1sWRvsaAkqZ3
- Signature: 4DySNxUCwjWGnPeos4J7VfnZ6iXVdUNPoYTSpBwfULDAWmPNCpNw6f4kRF3GUJJhSc5kn61cCkPcevDv1xGNoNVT
- Explorer: https://explorer.solana.com/tx/4DySNxUCwjWGnPeos4J7VfnZ6iXVdUNPoYTSpBwfULDAWmPNCpNw6f4kRF3GUJJhSc5kn61cCkPcevDv1xGNoNVT?cluster=devnet

## How it works

The program issues a credential account for a student. Each credential is a PDA
account derived from:

- seed: "credential" (const bytes)
- issuer pubkey
- student wallet pubkey
- credential_hash (32 bytes)

The issued credential account stores issuer, student wallet, hash, identity
commitment, storage CID, revoked flag, and bump.

## Instructions (endpoints)

### initialize

- Accounts: none
- Args: none
- Behavior: logs a message. No state changes.

### issue_credential

- Accounts
  - issuer: signer, not writable
  - funder: signer, writable (payer for account creation)
  - student_wallet: unchecked account info (reference only)
  - credential: PDA, writable, initialized
  - system_program: 11111111111111111111111111111111

- Args
  - credential_hash: [u8; 32]
  - identity_commitment: [u8; 32]
  - storage_cid: string (max 64 chars as enforced by allocated space)

- Behavior
  - Creates the credential PDA with seeds above
  - Stores issuer, student wallet, hashes, storage CID, is_revoked = false
  - Stores PDA bump

## Accounts

### CredentialAccount

- issuer: Pubkey
- student_wallet: Pubkey
- credential_hash: [u8; 32]
- identity_commitment: [u8; 32]
- storage_cid: string
- is_revoked: bool
- bump: u8

## Notes

- MAX_STORAGE_CID_LEN is 64 and used for account size allocation.
- student_wallet is unchecked, so clients must validate the input wallet.
- Anchor CLI version mismatch warning remains; consider aligning versions in Anchor.toml.
