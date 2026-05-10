'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Wallet, ArrowLeft, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAppStore } from '@/lib/store'
import toast from 'react-hot-toast'

type PhantomProvider = {
  isPhantom?: boolean
  publicKey?: { toString: () => string }
  connect: () => Promise<{ publicKey: { toString: () => string } }>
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

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message

  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    return typeof message === 'string' ? message : JSON.stringify(error)
  }

  return String(error)
}

export default function StudentOnboardPage() {
  const router = useRouter()
  const { addStudent, setCurrentIssuer, setCurrentStudent, students } = useAppStore()
  
  const [walletAddress, setWalletAddress] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    university: '',
    email: '',
  })
  const [isLoading, setIsLoading] = useState(false)

  const connectWallet = async () => {
    setIsLoading(true)

    try {
      const provider = getPhantomProvider()

      if (!provider) {
        toast.error('Phantom wallet not found. Please install Phantom and try again.')
        window.open('https://phantom.app/', '_blank', 'noopener,noreferrer')
        return
      }

      const response = await provider.connect()
      const publicKey = response.publicKey.toString()

      if (!provider.signMessage) {
        toast.error('Your Phantom wallet does not support message signing. Please update Phantom.')
        return
      }

      const message = new TextEncoder().encode(
        `ProofPass student login verification\n\nWallet: ${publicKey}\nTime: ${new Date().toISOString()}`
      )
      const signedMessage = await provider.signMessage(message, 'utf8')

      if (!signedMessage.signature?.length) {
        toast.error('Wallet verification failed. Please approve the Phantom signature request.')
        return
      }

      setWalletAddress(publicKey)
      setIsConnected(true)
      toast.success('Phantom wallet connected and verified!')
    } catch (error) {
      const message = getErrorMessage(error)

      if (message.toLowerCase().includes('user rejected')) {
        toast.error('Wallet connection was rejected in Phantom.')
        return
      }

      console.error('Phantom connection error:', error)
      toast.error(`Wallet connection failed: ${message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!isConnected) {
      toast.error('Please connect your wallet first')
      return
    }
    
    setIsLoading(true)
    
    // Check if student already exists
    const existingStudent = students.find(s => s.walletAddress.toLowerCase() === walletAddress.toLowerCase())
    
    if (existingStudent) {
      setCurrentIssuer(null)
      setCurrentStudent(existingStudent)
      toast.success('Welcome back!')
      router.push('/dashboard/student')
      return
    }
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    const newStudent = addStudent({
      ...formData,
      walletAddress,
    })
    setCurrentIssuer(null)
    setCurrentStudent(newStudent)
    
    toast.success('Account created successfully!')
    router.push('/dashboard/student')
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated orbs */}
      <div className="orb orb-purple top-20 -right-40 opacity-20" />
      <div className="orb orb-green bottom-40 -left-20 opacity-10" />
      
      {/* Back link */}
      <div className="relative z-10 px-6 py-4">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-[#CBD5E1] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
      </div>
      
      <div className="relative z-10 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#14F195] to-[#9945FF] flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Student Portal</h1>
            <p className="text-[#CBD5E1]">Connect your wallet to access your verified credentials</p>
          </div>
          
          {/* Wallet Connection */}
          <div className="bg-[#0F1623] rounded-xl p-8 shadow-xl border border-[#1E293B] mb-6">
            {!isConnected ? (
              <Button
                onClick={connectWallet}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:opacity-90 text-white py-6 rounded-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Connecting...
                  </div>
                ) : (
                  <>
                    <Wallet className="mr-2 w-5 h-5" />
                    Connect Phantom Wallet
                  </>
                )}
              </Button>
            ) : (
              <div className="flex items-center gap-3 bg-[#151E2E] rounded-lg p-4 border border-[#14F195]/30">
                <div className="w-10 h-10 rounded-full bg-[#14F195]/20 flex items-center justify-center">
                  <Check className="w-5 h-5 text-[#14F195]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#14F195] font-medium">Wallet Connected</p>
                  <p className="text-white font-mono text-sm truncate">{walletAddress}</p>
                </div>
              </div>
            )}
          </div>
          
          {/* Form */}
          {isConnected && (
            <form onSubmit={handleSubmit} className="bg-[#0F1623] rounded-xl p-8 shadow-xl border border-[#1E293B]">
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-white">Full Name</Label>
                  <Input
                    id="fullName"
                    placeholder="John Doe"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                    className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#14F195] focus:ring-[#14F195]"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="university" className="text-white">University</Label>
                  <Input
                    id="university"
                    placeholder="University of Example"
                    value={formData.university}
                    onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                    required
                    className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#14F195] focus:ring-[#14F195]"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-white">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="student@university.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#14F195] focus:ring-[#14F195]"
                  />
                </div>
                
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#14F195] hover:bg-[#14F195]/90 text-[#07090F] font-semibold py-6 rounded-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-[#07090F]/30 border-t-[#07090F] rounded-full animate-spin" />
                      Entering dashboard...
                    </div>
                  ) : (
                    'Enter Dashboard'
                  )}
                </Button>
              </div>
            </form>
          )}
          
          {isConnected && (
            <p className="text-center text-[#64748B] mt-6 text-sm">
              Your credentials will be displayed based on your connected wallet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
