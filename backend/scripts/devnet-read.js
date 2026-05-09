const fs = require('fs');
const anchor = require('@coral-xyz/anchor');
const { Connection, Keypair, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';

const credentialPdaArg = process.argv[2];
const defaultPda = '8ZGF5QgPbHTh2p55Z7AkX6wJ7AqB3SzS1sWRvsaAkqZ3';
const credentialPda = new PublicKey(credentialPdaArg || defaultPda);

async function main() {
  const connection = new Connection(RPC_URL, 'confirmed');
  const wallet = new anchor.Wallet(Keypair.generate());
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: 'confirmed' });
  anchor.setProvider(provider);

  const idl = JSON.parse(fs.readFileSync('target/idl/proofpass.json', 'utf8'));
  const program = new anchor.Program(idl, provider);

  const account = await program.account.credentialAccount.fetch(credentialPda);

  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('Credential PDA:', credentialPda.toBase58());
  console.log('Issuer:', account.issuer.toBase58());
  console.log('Student Wallet:', account.studentWallet.toBase58());
  console.log('Credential Hash:', Buffer.from(account.credentialHash).toString('hex'));
  console.log('Identity Commitment:', Buffer.from(account.identityCommitment).toString('hex'));
  console.log('Storage CID:', account.storageCid);
  console.log('Is Revoked:', account.isRevoked);
  console.log('Bump:', account.bump);
}

main().catch((error) => {
  console.error('Devnet read failed:', error);
  process.exit(1);
});
