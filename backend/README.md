# ProofPass backend

Backend-only package for the ProofPass system (server API + Solana program + scripts/tests). This folder excludes the web app and is ready to push into an existing repo.

## Structure

- server/: Express API (mocked extraction, email notify, share store, tx sponsor)
- programs/: Anchor program (issue_credential)
- scripts/: devnet utilities and CLI tests
- tests/: Anchor tests
- docs/: API, tests, devnet notes, architecture

## Quick start

### Prerequisites

- Node.js 18+
- Rust + Cargo
- Solana CLI
- Anchor CLI

### Install

From this folder:

1) Backend dependencies (Anchor tests/tools)

   npm install

2) API server dependencies

   npm install --prefix server

### Run the API

- npm run dev --prefix server

API listens on http://localhost:4000 by default.

### Run Anchor tests (local validator)

- anchor test

### Devnet program actions

See docs for build, deploy, and devnet issue script.

## Configuration

Copy example env file and edit as needed:

- server/.env.example -> server/.env

## Documentation

- docs/backend-api.md
- docs/backend-test.md
- docs/proofpass-devnet.md
- docs/architecture.md
- docs/setup.md

## Notes

- The API uses in-memory storage and resets on restart.
- Transaction sponsorship is optional; set sponsor key env vars to enable it.
