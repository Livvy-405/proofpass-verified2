# ProofPass backend architecture

## Components

1) API server (server/)
- Express server with mocked PDF extraction
- In-memory stores for issuers, credentials, and SSS share 3
- Optional transaction sponsorship via Solana signer
- Email notifications via SMTP or Ethereal test account

2) Solana program (programs/proofpass/)
- Anchor program deployed to devnet
- Primary instruction: issue_credential
- Stores credential hash, identity commitment, storage CID, and status flags

3) Scripts and tests
- scripts/: devnet and CLI utilities
- tests/: Anchor tests for initialize and issue_credential

## Data flow (issuance)

1) Issuer uploads a PDF to /api/extract (mocked response).
2) Client encrypts payload and splits secret shares.
3) Client registers encrypted share 3 via /api/shares/register.
4) Client builds an issue_credential transaction.
5) Client optionally sends the transaction to /api/tx/sponsor for fee sponsorship.
6) Program stores credential metadata on-chain.
7) Client sends metadata to /api/credentials and notifies the student via email.

## Storage notes

- API uses in-memory storage; data resets on restart.
- Encrypted share 3 is stored server-side only; the API never decrypts it.
