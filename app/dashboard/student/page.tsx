'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, Wallet, GraduationCap, ExternalLink, Copy, QrCode, Mic, LogOut, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getRegistryCredentialsByWallet, useAppStore, type Credential } from '@/lib/store'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'

async function copyTextToClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.style.position = 'fixed'
  textArea.style.left = '-9999px'
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()
  document.execCommand('copy')
  document.body.removeChild(textArea)
}

type PhantomProvider = {
  isPhantom?: boolean
  connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString: () => string } }>
  disconnect?: () => Promise<void>
  signMessage?: (message: Uint8Array, display?: 'utf8' | 'hex') => Promise<{ signature: Uint8Array }>
}

type WindowWithPhantom = Window & {
  phantom?: {
    solana?: PhantomProvider
  }
  solana?: PhantomProvider
}

function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === 'undefined') return null

  const windowWithPhantom = window as WindowWithPhantom
  const provider = windowWithPhantom.phantom?.solana ?? windowWithPhantom.solana

  return provider?.isPhantom ? provider : null
}

export default function StudentDashboard() {
  const router = useRouter()
  const { currentStudent, setCurrentStudent, credentials: allCredentials } = useAppStore()
  
  const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null)
  const [isQRModalOpen, setIsQRModalOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false)
  const [registryCredentials, setRegistryCredentials] = useState<Credential[]>([])
  const [serverCredentials, setServerCredentials] = useState<Credential[]>([])
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false)

  const loadReceivedCredentials = async (walletAddress: string) => {
    setIsLoadingCredentials(true)

    try {
      const response = await fetch(`/api/credentials?wallet=${encodeURIComponent(walletAddress)}`)

      if (!response.ok) {
        throw new Error('Failed to load received credentials.')
      }

      const data = await response.json() as { credentials?: Credential[] }
      setServerCredentials(data.credentials ?? [])
    } catch (error) {
      console.error('Received credential load error:', error)
      toast.error('Could not refresh received credentials.')
    } finally {
      setIsLoadingCredentials(false)
    }
  }

  useEffect(() => {
    if (!currentStudent) {
      router.push('/onboard/student')
    }
  }, [currentStudent, router])

  useEffect(() => {
    if (currentStudent) {
      setRegistryCredentials(getRegistryCredentialsByWallet(currentStudent.walletAddress))
    }
  }, [currentStudent])

  useEffect(() => {
    if (!currentStudent) return

    loadReceivedCredentials(currentStudent.walletAddress)
  }, [currentStudent])

  if (!currentStudent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#14F195] mx-auto mb-4" />
          <p className="text-[#CBD5E1] mb-4">Redirecting to student login...</p>
          <Button
            onClick={() => router.push('/onboard/student')}
            className="bg-[#14F195] hover:bg-[#14F195]/90 text-[#07090F] font-semibold"
          >
            Go to Student Login
          </Button>
        </div>
      </div>
    )
  }

  const normalizedStudentWallet = currentStudent.walletAddress.trim().toLowerCase()
  const localCredentials = allCredentials.filter((credential) => (
    credential.studentWallet.trim().toLowerCase() === normalizedStudentWallet
  ))
  const credentials = Array.from(
    new Map([...localCredentials, ...registryCredentials, ...serverCredentials].map((credential) => [credential.id, credential])).values()
  )
  const issuedWallets = Array.from(new Set(
    [...allCredentials, ...registryCredentials, ...serverCredentials].map((credential) => credential.studentWallet.trim()).filter(Boolean)
  ))

  const handleLogout = () => {
    setCurrentStudent(null)
    router.push('/')
  }

  const copyShareLink = async (credentialId: string) => {
    const url = `${window.location.origin}/verify/${credentialId}`
    setShareUrl(url)
    setIsShareDialogOpen(true)

    try {
      await copyTextToClipboard(url)
      toast.success('Link copied! Share with employers.')
    } catch (error) {
      console.error('Share link copy error:', error)
      toast.error('Copy failed. You can copy the link from the popup.')
    }
  }

  const copyWalletAddress = () => {
    copyTextToClipboard(currentStudent.walletAddress)
      .then(() => toast.success('Wallet address copied!'))
      .catch(() => toast.error('Copy failed. Please copy the wallet address manually.'))
  }

  const switchStudentWallet = async () => {
    try {
      const provider = getPhantomProvider()

      if (!provider) {
        toast.error('Phantom wallet not found. Please install Phantom and try again.')
        window.open('https://phantom.app/', '_blank', 'noopener,noreferrer')
        return
      }

      const response = await provider.connect({ onlyIfTrusted: false })
      const walletAddress = response.publicKey.toString()

      if (!provider.signMessage) {
        toast.error('Your Phantom wallet does not support message signing. Please update Phantom.')
        return
      }

      const message = new TextEncoder().encode(
        `ProofPass student wallet verification\n\nWallet: ${walletAddress}\nTime: ${new Date().toISOString()}`
      )
      const signedMessage = await provider.signMessage(message, 'utf8')

      if (!signedMessage.signature?.length) {
        toast.error('Wallet verification failed. Please approve the Phantom signature request.')
        return
      }

      setCurrentStudent({
        ...currentStudent,
        walletAddress,
      })
      toast.success('Student wallet switched')
    } catch (error) {
      console.error('Student wallet switch error:', error)
      toast.error('Wallet switch was cancelled or failed.')
    }
  }

  const openQRModal = (credential: Credential) => {
    setSelectedCredential(credential)
    setIsQRModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <nav className="bg-[#0F1623] border-b border-[#1E293B] px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white">ProofPass</span>
          </Link>
          
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard/student"
              className="flex items-center gap-2 bg-[#14F195] text-[#07090F] font-semibold rounded-lg px-4 py-2 hover:bg-[#14F195]/90 transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              My Credentials
            </Link>
            <button
              onClick={copyWalletAddress}
              className="flex items-center gap-2 bg-[#151E2E] rounded-lg px-4 py-2 border border-[#1E293B] hover:bg-[#1E293B] transition-colors"
            >
              <Wallet className="w-4 h-4 text-[#14F195]" />
              <span className="text-white font-mono text-sm">
                {currentStudent.walletAddress.slice(0, 4)}...{currentStudent.walletAddress.slice(-4)}
              </span>
              <Copy className="w-4 h-4 text-[#64748B]" />
            </button>
            <Button
              variant="outline"
              onClick={switchStudentWallet}
              className="border-[#1E293B] text-[#CBD5E1] hover:bg-[#151E2E]"
            >
              Switch Wallet
            </Button>
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="text-[#EF4444] hover:text-[#EF4444]/80 hover:bg-[#EF4444]/10"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, {currentStudent.fullName}
          </h1>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="text-[#CBD5E1]">
              Manage and share your verified credentials
            </p>
            <Button
              variant="outline"
              onClick={() => loadReceivedCredentials(currentStudent.walletAddress)}
              disabled={isLoadingCredentials}
              className="border-[#1E293B] text-[#CBD5E1] hover:bg-[#151E2E]"
            >
              {isLoadingCredentials ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Refreshing
                </span>
              ) : 'Refresh Credentials'}
            </Button>
          </div>
        </div>

        {/* Credentials Grid */}
        {credentials.length === 0 ? (
          <div className="bg-[#0F1623] rounded-xl p-12 border border-[#1E293B] text-center">
            <GraduationCap className="w-16 h-16 text-[#64748B] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No credentials found</h3>
            <p className="text-[#CBD5E1] mb-2">
              No credentials have been issued to this wallet yet.
            </p>
            <p className="text-[#64748B] text-sm">
              Ask your institution to issue your credential on ProofPass using your wallet address:
            </p>
            <code className="block mt-4 text-[#14F195] font-mono text-sm bg-[#151E2E] rounded-lg px-4 py-2 inline-block">
              {currentStudent.walletAddress}
            </code>
            {issuedWallets.length > 0 && (
              <div className="mt-6 bg-[#151E2E] rounded-lg p-4 border border-[#1E293B] text-left">
                <p className="text-[#CBD5E1] text-sm font-medium mb-2">
                  Issued credential wallet addresses found in this browser:
                </p>
                <div className="space-y-2">
                  {issuedWallets.map((wallet) => (
                    <code key={wallet} className="block text-[#64748B] text-xs break-all">
                      {wallet}
                    </code>
                  ))}
                </div>
                <p className="text-[#F59E0B] text-xs mt-3">
                  If one of these is your Phantom wallet, use Switch Wallet or log in with that exact account.
                </p>
              </div>
            )}
            <div className="mt-4">
              <Button
                onClick={copyWalletAddress}
                className="bg-[#14F195] hover:bg-[#14F195]/90 text-[#07090F] font-semibold"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Wallet Address
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {credentials.map((credential) => (
              <CredentialCard
                key={credential.id}
                credential={credential}
                onShareLink={() => copyShareLink(credential.id)}
                onShowQR={() => openQRModal(credential)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Voice Assistant Floating Button */}
      <Link
        href="/voice"
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center shadow-xl hover:scale-110 transition-transform"
      >
        <Mic className="w-6 h-6 text-white" />
      </Link>

      {/* QR Code Modal */}
      <Dialog open={isQRModalOpen} onOpenChange={setIsQRModalOpen}>
        <DialogContent className="bg-[#0F1623] border-[#1E293B] text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Share Credential</DialogTitle>
          </DialogHeader>
          {selectedCredential && (
            <div className="text-center">
              <div className="bg-white rounded-lg p-4 inline-block mb-4">
                <QRCodeSVG 
                  value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${selectedCredential.id}`}
                  size={200}
                />
              </div>
              <p className="text-[#CBD5E1] mb-4">
                Scan this QR code to verify the credential
              </p>
              <div className="bg-[#151E2E] rounded-lg p-3 text-left">
                <p className="text-white font-medium">{selectedCredential.degreeTitle}</p>
                <p className="text-[#14F195] text-sm">{selectedCredential.institution}</p>
              </div>
              <Button
                onClick={() => {
                  const url = `${window.location.origin}/verify/${selectedCredential.id}`
                  const link = document.createElement('a')
                  link.download = `proofpass-credential-${selectedCredential.id}.svg`
                  const svg = document.querySelector('.qr-modal svg') as SVGElement
                  if (svg) {
                    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' })
                    link.href = URL.createObjectURL(blob)
                    link.click()
                  }
                  toast.success('QR code downloaded')
                }}
                className="mt-4 w-full bg-[#9945FF] hover:bg-[#9945FF]/90 text-white"
              >
                Download QR Code
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent className="bg-[#0F1623] border-[#1E293B] text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Share Verification Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-[#CBD5E1] text-sm">
              Send this link to employers so they can verify your credential.
            </p>
            <div className="bg-[#151E2E] border border-[#1E293B] rounded-lg p-3">
              <code className="text-[#14F195] text-sm break-all">{shareUrl}</code>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  copyTextToClipboard(shareUrl)
                    .then(() => toast.success('Link copied!'))
                    .catch(() => toast.error('Copy failed. Please copy the link manually.'))
                }}
                className="flex-1 bg-[#9945FF] hover:bg-[#9945FF]/90 text-white"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </Button>
              <Button
                onClick={() => window.open(shareUrl, '_blank', 'noopener,noreferrer')}
                className="flex-1 bg-[#14F195] hover:bg-[#14F195]/90 text-[#07090F] font-semibold"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Open
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CredentialCard({ 
  credential, 
  onShareLink, 
  onShowQR 
}: { 
  credential: Credential
  onShareLink: () => void
  onShowQR: () => void
}) {
  return (
    <div className="bg-[#0F1623] rounded-xl p-6 border border-[#1E293B] gradient-border hover:shadow-xl transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
          <GraduationCap className="w-6 h-6 text-white" />
        </div>
        <span className="px-3 py-1 rounded-full bg-[#F59E0B]/20 text-[#F59E0B] text-sm font-medium">
          {credential.grade}
        </span>
      </div>
      
      <h3 className="text-xl font-semibold text-white mb-2 line-clamp-2">
        {credential.degreeTitle}
      </h3>
      <p className="text-[#14F195] mb-1">{credential.institution}</p>
      <p className="text-[#64748B] text-sm mb-6">{credential.dateOfAward}</p>
      
      <div className="flex gap-2">
        <Button
          asChild
          size="sm"
          className="flex-1 bg-[#151E2E] hover:bg-[#1E293B] text-white border border-[#1E293B]"
        >
          <a
            href={`/verify/${credential.id}`}
            onClick={(event) => {
              event.preventDefault()
              onShareLink()
            }}
          >
            <Copy className="w-4 h-4 mr-1" />
            Share Link
          </a>
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onShowQR}
          className="flex-1 bg-[#151E2E] hover:bg-[#1E293B] text-white border border-[#1E293B]"
        >
          <QrCode className="w-4 h-4 mr-1" />
          QR Code
        </Button>
        <a
          href={`https://explorer.solana.com/tx/${credential.solanaTxSignature}?cluster=devnet`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button
            size="sm"
            variant="ghost"
            className="text-[#9945FF] hover:text-[#9945FF]/80"
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
        </a>
      </div>
    </div>
  )
}
