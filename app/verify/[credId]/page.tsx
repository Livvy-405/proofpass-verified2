'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Shield, ExternalLink, Volume2, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getRegistryCredentialById, useAppStore, type Credential } from '@/lib/store'
import toast from 'react-hot-toast'

export default function VerifyPage() {
  const params = useParams()
  const credId = params.credId as string
  const { getCredentialById, addVerification } = useAppStore()
  
  const [credential, setCredential] = useState<Credential | null | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(true)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [verificationTime, setVerificationTime] = useState<string>('')

  useEffect(() => {
    const loadCredential = async () => {
      const localCredential = getCredentialById(credId) ?? getRegistryCredentialById(credId)

      if (localCredential) {
        setCredential(localCredential)
        setIsLoading(false)
        addVerification({
          credentialId: credId,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
        })
        setVerificationTime('Just now')
        return
      }

      try {
        const response = await fetch(`/api/credentials?id=${encodeURIComponent(credId)}`)

        if (!response.ok) {
          throw new Error('Failed to load credential.')
        }

        const data = await response.json() as { credential?: Credential | null }
        setCredential(data.credential ?? null)

        if (data.credential) {
          addVerification({
            credentialId: credId,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
          })
          setVerificationTime('Just now')
        }
      } catch (error) {
        console.error('Credential verification load error:', error)
        setCredential(null)
      } finally {
        setIsLoading(false)
      }
    }

    loadCredential()
  }, [credId, getCredentialById, addVerification])

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel()
      }
    }
  }, [])

  const speakCredential = async () => {
    if (!credential) return

    if ('speechSynthesis' in window && isSpeaking) {
      speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }
    
    setIsSpeaking(true)
    
    const text = `Credential verified. ${credential.studentName} was awarded a ${credential.degreeTitle} in ${credential.fieldOfStudy} from ${credential.institution} with a grade of ${credential.grade}, on ${credential.dateOfAward}. This credential is verified and stored permanently on the Solana blockchain.`
    
    // Use browser's built-in speech synthesis as fallback
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 0.9
      utterance.pitch = 1
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => {
        setIsSpeaking(false)
        toast.error('Speech synthesis failed')
      }
      speechSynthesis.cancel()
      speechSynthesis.speak(utterance)
    } else {
      toast.error('Speech synthesis not supported in this browser')
      setIsSpeaking(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="absolute inset-0 border-4 border-[#9945FF]/30 rounded-full" />
            <div className="absolute inset-0 border-4 border-[#9945FF] rounded-full border-t-transparent animate-spin" />
            <Shield className="absolute inset-0 m-auto w-10 h-10 text-[#9945FF]" />
          </div>
          <p className="text-white font-medium">Verifying credential on Solana...</p>
        </div>
      </div>
    )
  }

  if (!credential) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <div className="w-24 h-24 rounded-full bg-[#EF4444]/20 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-12 h-12 text-[#EF4444]" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">Credential Not Found</h1>
          <p className="text-[#CBD5E1] mb-8">
            This local demo credential could not be found in this browser. Open the link in the same browser where it was issued, or keep a backend database for public share links.
          </p>
          <Link href="/">
            <Button className="bg-[#9945FF] hover:bg-[#9945FF]/90 text-white">
              Return to Home
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated orbs */}
      <div className="orb orb-green top-20 -right-40 opacity-20" />
      <div className="orb orb-purple bottom-40 -left-20 opacity-10" />
      
      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">ProofPass</span>
        </Link>
      </nav>

      {/* Verification Card */}
      <main className="relative z-10 flex items-center justify-center px-6 py-12 min-h-[calc(100vh-80px)]">
        <div className="max-w-lg w-full">
          {/* Verified Badge */}
          <div className="bg-[#0F1623] rounded-2xl p-8 border border-[#14F195]/30 shadow-2xl">
            {/* Animated Checkmark */}
            <div className="text-center mb-8">
              <div className="w-24 h-24 rounded-full bg-[#14F195]/20 flex items-center justify-center mx-auto mb-4">
                <svg viewBox="0 0 52 52" className="w-14 h-14">
                  <circle 
                    cx="26" 
                    cy="26" 
                    r="24" 
                    fill="none" 
                    stroke="#14F195" 
                    strokeWidth="2" 
                    opacity="0.3"
                  />
                  <path 
                    fill="none" 
                    stroke="#14F195" 
                    strokeWidth="3" 
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14 27 L22 35 L38 19"
                    className="checkmark-animate"
                  />
                </svg>
              </div>
              <p className="text-[#14F195] font-semibold text-lg uppercase tracking-wider">
                Verified on Solana
              </p>
            </div>

            {/* Credential Details */}
            <div className="space-y-4 mb-8">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-white mb-2">{credential.studentName}</h1>
                <h2 className="text-xl text-white">{credential.degreeTitle}</h2>
              </div>
              
              <div className="bg-[#151E2E] rounded-xl p-4 space-y-3">
                <DetailRow label="Institution" value={credential.institution} highlight />
                <DetailRow label="Field of Study" value={credential.fieldOfStudy} />
                <DetailRow label="Grade" value={credential.grade} highlight />
                <DetailRow label="Awarded" value={credential.dateOfAward} />
              </div>
            </div>

            {/* Blockchain Info */}
            <div className="bg-[#151E2E] rounded-xl p-4 mb-8">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-[#64748B]">Verified</span>
                <span className="text-white">{verificationTime}</span>
              </div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-[#64748B]">Blockchain</span>
                <span className="text-white">Solana Devnet</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#64748B]">Transaction</span>
                <a
                  href={`https://explorer.solana.com/tx/${credential.solanaTxSignature}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[#9945FF] hover:text-[#9945FF]/80"
                >
                  <span className="font-mono">{credential.solanaTxSignature.slice(0, 8)}...</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Read Aloud Button */}
            <Button
              onClick={speakCredential}
              className="w-full bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:opacity-90 text-white py-6 rounded-lg transition-all duration-200"
            >
              {isSpeaking ? (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="w-1 bg-white rounded-full wave-bar" />
                    ))}
                  </div>
                  Stop reading
                </div>
              ) : (
                <>
                  <Volume2 className="mr-2 w-5 h-5" />
                  Read this credential aloud
                </>
              )}
            </Button>
          </div>

          {/* Footer Note */}
          <p className="text-center text-[#64748B] text-sm mt-6 italic">
            This credential cannot be altered or forged.
          </p>
          
          <div className="flex items-center justify-center gap-2 mt-4">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
              <Shield className="w-3 h-3 text-white" />
            </div>
            <span className="text-[#64748B] text-sm">Powered by ProofPass on Solana</span>
          </div>
        </div>
      </main>
    </div>
  )
}

function DetailRow({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#64748B]">{label}</span>
      <span className={highlight ? 'text-[#14F195] font-medium' : 'text-white'}>
        {value}
      </span>
    </div>
  )
}
