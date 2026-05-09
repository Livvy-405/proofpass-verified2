import { Connection, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import * as fs from 'fs';

async function main() {
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    const keyData = JSON.parse(fs.readFileSync('/home/buumba/.config/solana/id.json', 'utf8'));
    const keypair = Keypair.fromSecretKey(Uint8Array.from(keyData));
    const pubkey = keypair.publicKey;
    
    console.log(`Pubkey: ${pubkey.toBase58()}`);
    let balance = await connection.getBalance(pubkey);
    console.log(`Balance: ${balance / LAMPORTS_PER_SOL} SOL`);
    
    if (balance < 2 * LAMPORTS_PER_SOL) {
        console.log('Requesting airdrop of 1 SOL...');
        try {
            const signature = await connection.requestAirdrop(pubkey, 1 * LAMPORTS_PER_SOL);
            await connection.confirmTransaction(signature);
            console.log(`Airdrop successful. Signature: ${signature}`);
        } catch (e: any) {
            console.error(`Airdrop failed: ${e.message}`);
        }
    }
    
    balance = await connection.getBalance(pubkey);
    console.log(`New Balance: ${balance / LAMPORTS_PER_SOL} SOL`);
}
main().catch(console.error);
