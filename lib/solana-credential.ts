import {
  clusterApiUrl,
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js'

const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')

export type PhantomSolanaProvider = {
  isPhantom?: boolean
  publicKey?: PublicKey
  connect: () => Promise<{ publicKey: PublicKey }>
  disconnect?: () => Promise<void>
  signMessage?: (message: Uint8Array, display?: 'utf8' | 'hex') => Promise<{ signature: Uint8Array }>
  signAndSendTransaction: (transaction: Transaction) => Promise<{ signature: string }>
}

type WindowWithSolana = Window & {
  phantom?: {
    solana?: PhantomSolanaProvider
  }
  solana?: PhantomSolanaProvider
}

export type CredentialAnchorInput = {
  credentialHash: string
  studentWallet: string
  issuerId: string
  expectedIssuerWallet?: string
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message

  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    return typeof message === 'string' ? message : JSON.stringify(error)
  }

  return String(error)
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error(message)), milliseconds)
    }),
  ])
}

export function getPhantomSolanaProvider(): PhantomSolanaProvider | null {
  if (typeof window === 'undefined') return null

  const windowWithSolana = window as WindowWithSolana
  const provider = windowWithSolana.phantom?.solana ?? windowWithSolana.solana

  return provider?.isPhantom ? provider : null
}

export async function connectPhantomIssuerWallet(): Promise<string> {
  const provider = getPhantomSolanaProvider()

  if (!provider) {
    throw new Error('Phantom wallet not found. Install Phantom to connect an issuer wallet.')
  }

  const { publicKey } = await withTimeout(
    provider.connect(),
    30000,
    'Timed out waiting for Phantom issuer wallet connection.'
  )
  const issuerWallet = publicKey.toBase58()

  if (!provider.signMessage) {
    throw new Error('Your Phantom wallet does not support message signing. Please update Phantom.')
  }

  const message = new TextEncoder().encode(
    `ProofPass issuer wallet verification\n\nWallet: ${issuerWallet}\nTime: ${new Date().toISOString()}`
  )
  const signedMessage = await withTimeout(
    provider.signMessage(message, 'utf8'),
    30000,
    'Timed out waiting for Phantom issuer wallet verification signature.'
  )

  if (!signedMessage.signature?.length) {
    throw new Error('Issuer wallet verification failed. Please approve the Phantom signature request.')
  }

  return issuerWallet
}

export async function anchorCredentialOnSolanaDevnet(input: CredentialAnchorInput): Promise<string> {
  const provider = getPhantomSolanaProvider()

  if (!provider) {
    throw new Error('Phantom wallet not found. Install Phantom to anchor credentials on Solana devnet.')
  }

  const connection = new Connection(clusterApiUrl('devnet'), 'confirmed')

  const { publicKey } = await provider.connect()
  const issuerWallet = publicKey.toBase58()

  if (input.expectedIssuerWallet && issuerWallet !== input.expectedIssuerWallet) {
    throw new Error(`Phantom is connected to ${issuerWallet}, but the selected issuer wallet is ${input.expectedIssuerWallet}. In Phantom, select the PP-issuer account, then click Switch next to Issuer Phantom Wallet and approve the popup again.`)
  }

  let studentPublicKey: PublicKey

  try {
    studentPublicKey = new PublicKey(input.studentWallet)
  } catch {
    throw new Error('Invalid student wallet address. Paste the student Phantom Solana devnet public key.')
  }

  const balance = await withTimeout(
    connection.getBalance(publicKey, 'confirmed'),
    10000,
    'Timed out checking issuer wallet balance on Solana devnet.'
  )

  if (balance <= 0) {
    throw new Error(`Issuer wallet ${issuerWallet} has no devnet SOL. A small amount is needed to pay the transaction fee.`)
  }

  const latestBlockhash = await withTimeout(
    connection.getLatestBlockhash('confirmed'),
    10000,
    'Timed out getting a Solana devnet blockhash.'
  )

  const memo = JSON.stringify({
    app: 'ProofPass',
    type: 'credential-anchor',
    version: 1,
    network: 'devnet',
    issuerId: input.issuerId,
    issuerWallet,
    studentWallet: studentPublicKey.toBase58(),
    credentialHash: input.credentialHash,
  })

  const transaction = new Transaction({
    feePayer: publicKey,
    recentBlockhash: latestBlockhash.blockhash,
  }).add(
    new TransactionInstruction({
      keys: [
        { pubkey: publicKey, isSigner: true, isWritable: false },
      ],
      programId: MEMO_PROGRAM_ID,
      data: Buffer.from(memo, 'utf8'),
    })
  )

  const simulation = await withTimeout(
    connection.simulateTransaction(transaction),
    10000,
    'Timed out simulating the Solana devnet transaction.'
  )

  if (simulation.value.err) {
    throw new Error(`Solana devnet rejected the credential transaction before signing: ${JSON.stringify(simulation.value.err)}`)
  }

  let signature: string

  try {
    const result = await provider.signAndSendTransaction(transaction)
    signature = result.signature
  } catch (error) {
    const message = getErrorMessage(error)

    throw new Error(`Phantom could not sign/send the devnet transaction. Make sure Phantom is on Solana Devnet, the issuer wallet has devnet SOL, and you approved the popup. Details: ${message}`)
  }

  try {
    await withTimeout(
      connection.confirmTransaction({
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      }, 'confirmed'),
      15000,
      'Solana confirmation is taking longer than expected.'
    )
  } catch (error) {
    console.warn('Solana confirmation warning:', error)
  }

  return signature
}
