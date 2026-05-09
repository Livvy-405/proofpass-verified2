# ProofPass backend API

Base URL: http://localhost:4000

## Overview

The backend is a demo API for:

- PDF extraction (mocked)
- Share registration and retrieval (in-memory)
- Credential CRUD (in-memory)
- Transaction sponsorship (optional server signer)
- Email notification (Ethereal test SMTP by default)

All data is stored in-memory and resets when the server restarts.

## Configuration

Environment variables (server/.env or exported in shell):

- PORT: API port (default 4000)
- SOLANA_RPC_URL: RPC URL override (default https://api.devnet.solana.com)
- SOLANA_PRIVATE_KEY: base58-encoded secret key for the sponsor signer
- SOLANA_KEYPAIR_PATH: path to JSON keypair file for the sponsor signer
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM: optional SMTP override

## Endpoints

### GET /

Health check.

Response:

- 200 text: ProofPass Backend is running!

### POST /api/extract

Mocked PDF extraction.

Request (multipart/form-data):

- pdf: file
- institutionName: string

Response:

- 200 JSON with extracted fields (mocked)

### POST /api/shares/register

Store encrypted share 3 and ephemeral pubkey.

Request (JSON):

- credentialCommitment: string
- encShare3: string
- ephemeralPubkey3: string

Response:

- 200 JSON: { success: true }

### POST /api/shares/retrieve

Fetch encrypted share 3 and ephemeral pubkey.

Request (JSON):

- credentialCommitment: string

Response:

- 200 JSON: { encShare3, ephemeralPubkey3 }
- 404 JSON: { error: "Share not found" }

### POST /api/tx/sponsor

Relay a serialized transaction to devnet and optionally co-sign if sponsor
signer is configured.

Request (JSON):

- transaction: base64-encoded serialized transaction

Response:

- 200 JSON: { success: true, signature }
- 400 JSON: { error: "Missing base64 transaction payload" }
- 500 JSON: { error: "Failed to sponsor transaction" }

### POST /api/issuers

Create an issuer record.

Request (JSON): free-form fields

Response:

- 200 JSON: issuer record with id and createdAt

### GET /api/issuers/:walletAddress

Fetch issuer by wallet address.

Response:

- 200 JSON: issuer record
- 404 JSON: { error: "Not found" }

### POST /api/credentials

Create a credential record.

Request (JSON): free-form fields

Response:

- 200 JSON: credential record with id and issuedAt

### GET /api/credentials/:id

Fetch credential by id.

Response:

- 200 JSON: credential record
- 404 JSON: { error: "Not found" }

### GET /api/credentials/wallet/:walletAddress

Fetch credentials by student wallet.

Response:

- 200 JSON: credential[]

### GET /api/credentials/issuer/:issuerId

Fetch credentials by issuer id.

Response:

- 200 JSON: credential[]

### POST /api/credentials/notify

Send student notification email (Ethereal by default).

Request (JSON):

- studentEmail: string
- studentWallet: string
- accessPassword: string
- verifyUrl: string
- institution: string

Response:

- 200 JSON: { success: true, messageId, previewUrl }
- 400 JSON: { error: "Missing notification fields" }
- 500 JSON: { error: "Failed to send credential email" }

### GET /api/system/mail-preview

Get the last Ethereal preview URL.

Response:

- 200 JSON: { previewUrl }

## Notes

- The sponsor wallet only pays transaction fees; the issuer wallet signs the
  program instruction.
- The API does not persist data between restarts.
