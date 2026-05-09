# Backend setup

## Prerequisites

- Node.js 18+
- Rust + Cargo
- Solana CLI
- Anchor CLI

## Install dependencies

From the backend folder:

1) Anchor tests/tools

   npm install

2) Server dependencies

   npm install --prefix server

## Configure environment

Copy and edit:

- server/.env.example -> server/.env

## Run the API

- npm run dev --prefix server

The API runs on http://localhost:4000 by default.

## Run Anchor tests

- anchor test

## Devnet deployment

See docs/proofpass-devnet.md for build/deploy steps and a devnet issue example.
