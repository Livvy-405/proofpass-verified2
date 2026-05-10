import { NextRequest, NextResponse } from 'next/server'
import type { Credential } from '@/lib/store'

type CredentialRegistryGlobal = typeof globalThis & {
  proofpassCredentialRegistry?: Credential[]
}

function getRegistry(): Credential[] {
  const registryGlobal = globalThis as CredentialRegistryGlobal

  if (!registryGlobal.proofpassCredentialRegistry) {
    registryGlobal.proofpassCredentialRegistry = []
  }

  return registryGlobal.proofpassCredentialRegistry
}

function normalizeWallet(walletAddress: string) {
  return walletAddress.trim().toLowerCase()
}

export async function GET(request: NextRequest) {
  const wallet = request.nextUrl.searchParams.get('wallet')
  const credentialId = request.nextUrl.searchParams.get('id')
  const registry = getRegistry()

  if (credentialId) {
    const credential = registry.find((item) => item.id === credentialId)
    return NextResponse.json({ credential: credential ?? null })
  }

  if (!wallet) {
    return NextResponse.json({ credentials: registry })
  }

  const normalizedWallet = normalizeWallet(wallet)
  const credentials = registry.filter((credential) => (
    normalizeWallet(credential.studentWallet) === normalizedWallet
  ))

  return NextResponse.json({ credentials })
}

export async function POST(request: NextRequest) {
  const credential = await request.json() as Credential

  if (!credential.id || !credential.studentWallet) {
    return NextResponse.json({ error: 'Credential id and studentWallet are required.' }, { status: 400 })
  }

  const registry = getRegistry()
  const normalizedCredential: Credential = {
    ...credential,
    studentWallet: credential.studentWallet.trim(),
  }
  const existingIndex = registry.findIndex((item) => item.id === normalizedCredential.id)

  if (existingIndex >= 0) {
    registry[existingIndex] = normalizedCredential
  } else {
    registry.unshift(normalizedCredential)
  }

  return NextResponse.json({ credential: normalizedCredential })
}
