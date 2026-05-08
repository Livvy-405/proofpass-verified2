'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, Wallet, GraduationCap, ExternalLink, Copy, QrCode, Mic, LogOut, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAppStore, type Credential } from '@/lib/store'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'

export default function StudentDashboard() {
  const router = useRouter()
  const { currentStudent, setCurrentStudent, getCredentialsByWallet } = useAppStore()
  
  const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null)
  const [isQRModalOpen, setIsQRModalOpen] = useState(false)

  useEffect(() => {
    if (!currentStudent) {
      router.push('/onboard/student')
    }
  }, [currentStudent, router])

  if (!currentStudent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#14F195]" />
      </div>
    )
  }

  const credentials = getCredentialsByWallet(currentStudent.walletAddress)

  const handleLogout = () => {
    setCurrentStudent(null)
    router.push('/')
  }

  const copyShareLink = (credentialId: string) => {
    const url = `${window.location.origin}/verify/${credentialId}`
    navigator.clipboard.writeText(url)
    toast.success('Link copied! Share with employers.')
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
            <div className="flex items-center gap-2 bg-[#151E2E] rounded-lg px-4 py-2 border border-[#1E293B]">
              <Wallet className="w-4 h-4 text-[#14F195]" />
              <span className="text-white font-mono text-sm">
                {currentStudent.walletAddress.slice(0, 4)}...{currentStudent.walletAddress.slice(-4)}
              </span>
            </div>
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
          <p className="text-[#CBD5E1]">
            Manage and share your verified credentials
          </p>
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
          size="sm"
          onClick={onShareLink}
          className="flex-1 bg-[#151E2E] hover:bg-[#1E293B] text-white border border-[#1E293B]"
        >
          <Copy className="w-4 h-4 mr-1" />
          Share Link
        </Button>
        <Button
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
