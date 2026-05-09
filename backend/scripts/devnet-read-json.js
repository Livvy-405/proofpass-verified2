const fs = require('fs');
const anchor = require('@coral-xyz/anchor');
const { Connection, Keypair, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';

const credentialPdaArg = process.argv[2];
const outputPath = process.argv[3];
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

  const json = {
    programId: PROGRAM_ID.toBase58(),
    credentialPda: credentialPda.toBase58(),
    issuer: account.issuer.toBase58(),
    studentWallet: account.studentWallet.toBase58(),
    credentialHash: Buffer.from(account.credentialHash).toString('hex'),
    identityCommitment: Buffer.from(account.identityCommitment).toString('hex'),
    storageCid: account.storageCid,
    isRevoked: account.isRevoked,
    bump: account.bump,
  };

  const output = JSON.stringify(json, null, 2);
  if (outputPath) {
    fs.writeFileSync(outputPath, output);
    console.log(`Wrote: ${outputPath}`);
  } else {
    console.log(output);
  }
}

main().catch((error) => {
  console.error('Devnet read-json failed:', error);
  process.exit(1);
});
