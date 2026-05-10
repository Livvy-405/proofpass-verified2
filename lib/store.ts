import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Issuer {
  id: string
  email: string
  institutionName: string
  institutionType: string
  country: string
  createdAt: string
}

export interface Credential {
  id: string
  issuerId: string
  studentName: string
  degreeTitle: string
  institution: string
  fieldOfStudy: string
  grade: string
  dateOfAward: string
  studentWallet: string
  credentialHash: string
  solanaTxSignature: string
  solanaNetwork: string
  isRevoked: boolean
  issuedAt: string
}

export interface Student {
  id: string
  walletAddress: string
  fullName: string
  university: string
  email: string
  createdAt: string
}

export interface Verification {
  id: string
  credentialId: string
  verifiedAt: string
  userAgent: string
}

const CREDENTIAL_REGISTRY_KEY = 'proofpass-credential-registry'

function readCredentialRegistry(): Credential[] {
  if (typeof window === 'undefined') return []

  try {
    const rawRegistry = window.localStorage.getItem(CREDENTIAL_REGISTRY_KEY)
    return rawRegistry ? JSON.parse(rawRegistry) as Credential[] : []
  } catch {
    return []
  }
}

function writeCredentialRegistry(credentials: Credential[]) {
  if (typeof window === 'undefined') return

  window.localStorage.setItem(CREDENTIAL_REGISTRY_KEY, JSON.stringify(credentials))
}

export function saveCredentialToRegistry(credential: Credential) {
  const registry = readCredentialRegistry()
  const normalizedCredential = {
    ...credential,
    studentWallet: credential.studentWallet.trim(),
  }
  const nextRegistry = [
    normalizedCredential,
    ...registry.filter((item) => item.id !== normalizedCredential.id),
  ]

  writeCredentialRegistry(nextRegistry)
}

export function getRegistryCredentialsByWallet(walletAddress: string): Credential[] {
  const normalizedWallet = walletAddress.trim().toLowerCase()
  return readCredentialRegistry().filter((credential) => (
    credential.studentWallet.trim().toLowerCase() === normalizedWallet
  ))
}

export function getRegistryCredentialById(credentialId: string): Credential | undefined {
  return readCredentialRegistry().find((credential) => credential.id === credentialId)
}

interface AppState {
  // Issuers
  issuers: Issuer[]
  currentIssuer: Issuer | null
  addIssuer: (issuer: Omit<Issuer, 'id' | 'createdAt'>) => Issuer
  setCurrentIssuer: (issuer: Issuer | null) => void
  
  // Students
  students: Student[]
  currentStudent: Student | null
  addStudent: (student: Omit<Student, 'id' | 'createdAt'>) => Student
  setCurrentStudent: (student: Student | null) => void
  
  // Credentials
  credentials: Credential[]
  addCredential: (credential: Omit<Credential, 'id' | 'issuedAt'>) => Credential
  getCredentialById: (id: string) => Credential | undefined
  getCredentialsByIssuer: (issuerId: string) => Credential[]
  getCredentialsByWallet: (walletAddress: string) => Credential[]
  
  // Verifications
  verifications: Verification[]
  addVerification: (verification: Omit<Verification, 'id' | 'verifiedAt'>) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      issuers: [],
      currentIssuer: null,
      students: [],
      currentStudent: null,
      credentials: [],
      verifications: [],
      
      // Issuer actions
      addIssuer: (issuer) => {
        const newIssuer: Issuer = {
          ...issuer,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((state) => ({ issuers: [...state.issuers, newIssuer] }))
        return newIssuer
      },
      
      setCurrentIssuer: (issuer) => set({ currentIssuer: issuer }),
      
      // Student actions
      addStudent: (student) => {
        const newStudent: Student = {
          ...student,
          walletAddress: student.walletAddress.trim(),
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((state) => ({ students: [...state.students, newStudent] }))
        return newStudent
      },
      
      setCurrentStudent: (student) => set({ currentStudent: student }),
      
      // Credential actions
      addCredential: (credential) => {
        const newCredential: Credential = {
          ...credential,
          studentWallet: credential.studentWallet.trim(),
          id: crypto.randomUUID(),
          issuedAt: new Date().toISOString(),
        }
        set((state) => ({ credentials: [...state.credentials, newCredential] }))
        return newCredential
      },
      
      getCredentialById: (id) => {
        return get().credentials.find((c) => c.id === id)
      },
      
      getCredentialsByIssuer: (issuerId) => {
        return get().credentials.filter((c) => c.issuerId === issuerId)
      },
      
      getCredentialsByWallet: (walletAddress) => {
        const normalizedWallet = walletAddress.trim().toLowerCase()
        return get().credentials.filter((c) => c.studentWallet.trim().toLowerCase() === normalizedWallet)
      },
      
      // Verification actions
      addVerification: (verification) => {
        const newVerification: Verification = {
          ...verification,
          id: crypto.randomUUID(),
          verifiedAt: new Date().toISOString(),
        }
        set((state) => ({ verifications: [...state.verifications, newVerification] }))
      },
    }),
    {
      name: 'proofpass-storage',
    }
  )
)

// Helper to generate credential hash
export async function generateCredentialHash(credential: {
  studentName: string
  degreeTitle: string
  institution: string
  fieldOfStudy: string
  grade: string
  dateOfAward: string
  studentWallet: string
}): Promise<string> {
  const data = JSON.stringify(credential)
  const encoder = new TextEncoder()
  const dataBuffer = encoder.encode(data)
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Mock Solana transaction signature
export function generateMockTxSignature(): string {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let result = ''
  for (let i = 0; i < 87; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}
