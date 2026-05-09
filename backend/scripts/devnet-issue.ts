import fs from 'fs';
import crypto from 'crypto';
import * as anchor from '@coral-xyz/anchor';
import { Connection, Keypair, PublicKey, SystemProgram } from '@solana/web3.js';

const PROGRAM_ID = new PublicKey('imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const SPONSOR_KEYPAIR_PATH = process.env.SOLANA_KEYPAIR_PATH || '/home/buumba/.config/solana/id.json';

async function main() {
  const connection = new Connection(RPC_URL, 'confirmed');
  const keyData = JSON.parse(fs.readFileSync(SPONSOR_KEYPAIR_PATH, 'utf8')) as number[];
  const sponsor = Keypair.fromSecretKey(Uint8Array.from(keyData));

  const wallet = new anchor.Wallet(sponsor);
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: 'confirmed' });
  anchor.setProvider(provider);

  const idl = JSON.parse(fs.readFileSync('target/idl/proofpass.json', 'utf8')) as anchor.Idl;
  const program = new anchor.Program(idl, provider);

  const student = Keypair.generate();

  const credentialHash = crypto.createHash('sha256').update('proofpass-devnet-test').digest();
  const identityHash = crypto.createHash('sha256').update('student-id-test').digest();
  const storageCid = 'devnet-test-cid';

  const [credentialPda] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('credential'),
      sponsor.publicKey.toBuffer(),
      student.publicKey.toBuffer(),
      credentialHash,
    ],
    PROGRAM_ID
  );

  const signature = await program.methods
    .issueCredential(Array.from(credentialHash), Array.from(identityHash), storageCid)
    .accounts({
      issuer: sponsor.publicKey,
      funder: sponsor.publicKey,
      studentWallet: student.publicKey,
      credential: credentialPda,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('Issuer/Funder:', sponsor.publicKey.toBase58());
  console.log('Student Wallet:', student.publicKey.toBase58());
  console.log('Credential PDA:', credentialPda.toBase58());
  console.log('Signature:', signature);
  console.log(`Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
}

main().catch((error) => {
  console.error('Devnet issue_credential failed:', error);
  process.exit(1);
});
