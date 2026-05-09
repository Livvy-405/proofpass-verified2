import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { Connection, Keypair, Transaction, VersionedTransaction } from '@solana/web3.js';
import type { Request, Response } from 'express';
import bs58 from 'bs58';
import nodemailer from 'nodemailer';
import fs from 'fs';

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());

// Devnet connection (override with SOLANA_RPC_URL if needed)
const rpcUrl = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const connection = new Connection(rpcUrl, 'confirmed');

// Mock in-memory database
const db = {
  issuers: [] as any[],
  credentials: [] as any[],
  shares: {} as Record<string, any>
};

let cachedTransport: nodemailer.Transporter | null = null;
let cachedPreviewUrl = '';

const getMailTransport = async (): Promise<nodemailer.Transporter> => {
  if (cachedTransport) return cachedTransport;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    cachedTransport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    return cachedTransport;
  }

  // Open-source fallback: Ethereal test SMTP for dev/demo.
  const testAccount = await nodemailer.createTestAccount();
  cachedTransport = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  return cachedTransport;
};

const sendCredentialAccessEmail = async ({
  studentEmail,
  studentWallet,
  accessPassword,
  verifyUrl,
  institution,
}: {
  studentEmail: string;
  studentWallet: string;
  accessPassword: string;
  verifyUrl: string;
  institution: string;
}) => {
  const transporter = await getMailTransport();
  const from = process.env.SMTP_FROM || 'no-reply@proofpass.local';
  const info = await transporter.sendMail({
    from,
    to: studentEmail,
    subject: `Your ProofPass Credential Access - ${institution}`,
    text: [
      `Your credential has been issued by ${institution}.`,
      '',
      `Wallet: ${studentWallet}`,
      `Default password/key: ${accessPassword}`,
      '',
      `Verification link: ${verifyUrl}`,
      '',
      'Connect the same wallet and use the default password to unlock the full original credential.',
    ].join('\n'),
  });

  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) cachedPreviewUrl = preview;
  return { messageId: info.messageId, previewUrl: preview || '' };
};

app.get('/', (_req: Request, res: Response) => {
  res.send('ProofPass Backend is running!');
});

// AI Extraction (Mocked for demo)
app.post('/api/extract', upload.single('pdf'), async (req: Request, res: Response) => {
  try {
    // Simulate AI extraction delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    res.json({
      studentName: { value: 'John Mwale', confidence: 'High' },
      degreeTitle: { value: 'Bachelor of Science in Computer Science', confidence: 'High' },
      institution: { value: req.body.institutionName || 'Unknown University', confidence: 'High' },
      fieldOfStudy: { value: 'Computer Science', confidence: 'High' },
      grade: { value: 'Merit', confidence: 'Medium' },
      dateOfAward: { value: 'June 2024', confidence: 'High' },
      courses: [
        { name: 'Data Structures', grade: 'A' },
        { name: 'Algorithms', grade: 'B+' },
        { name: 'Database Systems', grade: 'A-' }
      ],
      identityNumber: '8392/11/1',
      identityType: 'National ID'
    });
  } catch (error) {
    res.status(500).json({ error: 'Extraction failed' });
  }
});

// SSS Share Management
app.post('/api/shares/register', async (req: Request, res: Response) => {
  try {
    const { credentialCommitment, encShare3, ephemeralPubkey3 } = req.body;
    db.shares[credentialCommitment] = { encShare3, ephemeralPubkey3 };
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to register share' });
  }
});

app.post('/api/shares/retrieve', async (req: Request, res: Response) => {
  try {
    const { credentialCommitment } = req.body;
    const share = db.shares[credentialCommitment];
    if (!share) {
      return res.status(404).json({ error: 'Share not found' });
    }
    res.json(share);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve share' });
  }
});

// Transaction Sponsorship (ProofPass pays fees)
const loadServerKeypair = (): Keypair | null => {
  const rawKey = process.env.SOLANA_PRIVATE_KEY;
  if (rawKey) {
    try {
      return Keypair.fromSecretKey(bs58.decode(rawKey));
    } catch {
      console.warn('Invalid SOLANA_PRIVATE_KEY provided; continuing without sponsor signature.');
      return null;
    }
  }

  const keypairPath = process.env.SOLANA_KEYPAIR_PATH;
  if (!keypairPath) return null;
  try {
    const secret = JSON.parse(fs.readFileSync(keypairPath, 'utf8')) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(secret));
  } catch {
    console.warn('Invalid SOLANA_KEYPAIR_PATH provided; continuing without sponsor signature.');
    return null;
  }
};

app.post('/api/tx/sponsor', async (req: Request, res: Response) => {
  try {
    const { transaction } = req.body; // Base64 encoded serialized transaction
    if (!transaction || typeof transaction !== 'string') {
      return res.status(400).json({ error: 'Missing base64 transaction payload' });
    }

    const txBuffer = Buffer.from(transaction, 'base64');
    const serverKeypair = loadServerKeypair();
    let signature: string;

    try {
      const versionedTx = VersionedTransaction.deserialize(txBuffer);
      if (serverKeypair) {
        versionedTx.sign([serverKeypair]);
      }
      signature = await connection.sendRawTransaction(versionedTx.serialize());
    } catch {
      const legacyTx = Transaction.from(txBuffer);
      if (serverKeypair) {
        legacyTx.partialSign(serverKeypair);
      }
      signature = await connection.sendRawTransaction(
        legacyTx.serialize({ requireAllSignatures: false, verifySignatures: false })
      );
    }

    await connection.confirmTransaction(signature, 'confirmed');
    res.json({ success: true, signature });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to sponsor transaction' });
  }
});

// CRUD endpoints for UI integration
app.post('/api/issuers', (req: Request, res: Response) => {
  const issuer = { ...req.body, id: Math.random().toString(36).substring(7), createdAt: new Date().toISOString() };
  db.issuers.push(issuer);
  res.json(issuer);
});

app.get('/api/issuers/:walletAddress', (req: Request, res: Response) => {
  const issuer = db.issuers.find(i => i.walletAddress.toLowerCase() === req.params.walletAddress.toLowerCase());
  if (!issuer) return res.status(404).json({ error: 'Not found' });
  res.json(issuer);
});

app.post('/api/credentials', (req: Request, res: Response) => {
  const credential = { ...req.body, id: Math.random().toString(36).substring(7), issuedAt: new Date().toISOString() };
  db.credentials.push(credential);
  res.json(credential);
});

app.post('/api/credentials/notify', async (req: Request, res: Response) => {
  try {
    const { studentEmail, studentWallet, accessPassword, verifyUrl, institution } = req.body;
    if (!studentEmail || !studentWallet || !accessPassword || !verifyUrl) {
      return res.status(400).json({ error: 'Missing notification fields' });
    }
    const mail = await sendCredentialAccessEmail({
      studentEmail,
      studentWallet,
      accessPassword,
      verifyUrl,
      institution: institution || 'Institution',
    });
    res.json({ success: true, ...mail });
  } catch (error) {
    console.error('Failed to send credential email', error);
    res.status(500).json({ error: 'Failed to send credential email' });
  }
});

app.get('/api/system/mail-preview', (_req: Request, res: Response) => {
  res.json({ previewUrl: cachedPreviewUrl || null });
});

app.get('/api/credentials/:id', (req: Request, res: Response) => {
  const credential = db.credentials.find(c => c.id === req.params.id);
  if (!credential) return res.status(404).json({ error: 'Not found' });
  res.json(credential);
});

app.get('/api/credentials/wallet/:walletAddress', (req: Request, res: Response) => {
  const credentials = db.credentials.filter(c => c.studentWallet.toLowerCase() === req.params.walletAddress.toLowerCase());
  res.json(credentials);
});

app.get('/api/credentials/issuer/:issuerId', (req: Request, res: Response) => {
  const credentials = db.credentials.filter(c => c.issuerId === req.params.issuerId);
  res.json(credentials);
});

app.listen(port, () => {
  console.log(`ProofPass Backend listening at http://localhost:${port}`);
});
