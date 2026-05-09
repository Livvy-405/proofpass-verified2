import { Connection, Keypair, SystemProgram, Transaction, PublicKey } from '@solana/web3.js';
import * as crypto from 'crypto';

// Replicating some logic to run standalone without frontend imports for simplicity
const PROGRAM_ID = new PublicKey('imhcxFpv6DuWMDpd6pYMgGG8B7o83xnymNEvKjKnGPs');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';

// --- 1. JSON Generation & Hashing ---
const studentJson = {
    studentName: 'John Mwale',
    degreeTitle: 'Bachelor of Science in Computer Science',
    institution: 'University of Zambia',
    fieldOfStudy: 'Computer Science',
    grade: 'Merit',
    dateOfAward: 'June 2024',
    identityNumber: '123456/78/9',
    identityType: 'National ID'
};

async function generateHash(data: any): Promise<string> {
    const msg = Buffer.from(JSON.stringify(data));
    const hash = crypto.createHash('sha256').update(msg).digest('hex');
    return hash;
}

const hexToBytes32 = (hex: string): Uint8Array => {
    const bytes = Buffer.from(hex, 'hex');
    if (bytes.length !== 32) {
        const padded = new Uint8Array(32);
        padded.set(bytes.slice(0, 32));
        return padded;
    }
    return new Uint8Array(bytes);
};

async function run() {
    console.log("=== PROOFPASS BACKEND CLI TEST ===\n");
    console.log("1. Generating Credential JSON...");
    console.log(JSON.stringify(studentJson, null, 2));

    const credentialHashHex = await generateHash(studentJson);
    const identityHashHex = await generateHash({ id: studentJson.identityNumber, salt: 'devnetsalt' });
    
    console.log(`\n-> Credential Hash: ${credentialHashHex}`);
    console.log(`-> Identity Hash: ${identityHashHex}`);

    // --- 2. Simulating Backend & Wallets ---
    console.log("\n2. Initializing Wallets & Connecting to Devnet...");
    const connection = new Connection(RPC_URL, 'confirmed');
    
    const issuerWallet = Keypair.generate();
    const studentWallet = Keypair.generate();
    const middleWallet = Keypair.generate(); // Backend Sponsor Wallet

    console.log(`Issuer Wallet: ${issuerWallet.publicKey.toBase58()}`);
    console.log(`Student Wallet: ${studentWallet.publicKey.toBase58()}`);
    console.log(`Middle Wallet (Backend Sponsor): ${middleWallet.publicKey.toBase58()}`);

    // --- 3. Crediting the Middle Wallet ---
    console.log("\n3. Crediting the Middle Wallet with 1 SOL on Devnet...");
    try {
        const signature = await connection.requestAirdrop(middleWallet.publicKey, 1_000_000_000); // 1 SOL
        await connection.confirmTransaction(signature, 'confirmed');
        console.log(`-> Airdrop successful! Signature: ${signature}`);
    } catch (err: any) {
        console.log(`-> Airdrop rate-limited or failed, using alternative funder or continuing to show error: ${err.message}`);
    }

    const balance = await connection.getBalance(middleWallet.publicKey);
    console.log(`-> Middle Wallet Balance: ${balance / 1e9} SOL`);

    // --- 4. Building the Transaction (Plugging into Backend Logic) ---
    console.log("\n4. Building the Transaction...");
    const storageCid = "mock_arweave_cid_for_encrypted_json_123";

    // Replicate Anchor PDA logic
    const [credentialPda] = PublicKey.findProgramAddressSync(
        [
            Buffer.from('credential'),
            issuerWallet.publicKey.toBuffer(),
            studentWallet.publicKey.toBuffer(),
            Buffer.from(credentialHashHex, 'hex')
        ],
        PROGRAM_ID
    );

    console.log(`-> Target Credential PDA: ${credentialPda.toBase58()}`);

    // Manual Instruction construction (since we aren't using the Anchor Provider directly here)
    // The instruction data for Anchor: 8-byte discriminator + arguments
    // issue_credential discriminator is a SHA256 hash of "global:issue_credential"
    const discriminator = crypto.createHash('sha256').update('global:issue_credential').digest().slice(0, 8);
    
    const credentialHashBuf = Buffer.from(hexToBytes32(credentialHashHex));
    const identityHashBuf = Buffer.from(hexToBytes32(identityHashHex));
    
    // String serialization in Borsh: 4 byte length + string bytes
    const cidBuffer = Buffer.from(storageCid, 'utf8');
    const cidLengthBuffer = Buffer.alloc(4);
    cidLengthBuffer.writeUInt32LE(cidBuffer.length, 0);
    
    const instructionData = Buffer.concat([
        discriminator,
        credentialHashBuf,
        identityHashBuf,
        cidLengthBuffer,
        cidBuffer
    ]);

    const tx = new Transaction().add({
        programId: PROGRAM_ID,
        keys: [
            { pubkey: issuerWallet.publicKey, isSigner: true, isWritable: false },
            { pubkey: middleWallet.publicKey, isSigner: true, isWritable: true }, // Funder is Middle Wallet
            { pubkey: studentWallet.publicKey, isSigner: false, isWritable: false },
            { pubkey: credentialPda, isSigner: false, isWritable: true },
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        ],
        data: instructionData,
    });

    tx.feePayer = middleWallet.publicKey; // The Backend pays the fee!
    
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;

    // --- 5. Signing and Sending ---
    console.log("\n5. Issuer signs, then Backend (Middle Wallet) co-signs...");
    tx.partialSign(issuerWallet);
    tx.partialSign(middleWallet);

    console.log("-> Broadcasting to Devnet...");
    try {
        const txSig = await connection.sendRawTransaction(tx.serialize());
        console.log(`-> Transaction Sent! View on Devnet:`);
        console.log(`https://explorer.solana.com/tx/${txSig}?cluster=devnet`);
        
        console.log("\n6. Dehashing/Verification");
        console.log("Since the transaction succeeded, the frontend would now pull the storageCid from chain,");
        console.log("fetch the encrypted JSON from Arweave, decrypt it using the Student's wallet,");
        console.log("and display the following details:");
        console.log(studentJson);

    } catch (error: any) {
        console.log("\n[!] TRANSACTION REJECTED BY DEVNET:");
        console.log(error.message);
        console.log("\n--- WHY DID THIS FAIL ON DEVNET? ---");
        console.log("Check that the program is deployed, the wallet has funds, and the accounts and seeds are correct for this program ID.");
        
        console.log("\n--- SIMULATED DEHASHING ---");
        console.log("If the program was deployed, the verification would fetch the following decrypted payload:");
        console.log(JSON.stringify(studentJson, null, 2));
    }
}

run().catch(console.error);
