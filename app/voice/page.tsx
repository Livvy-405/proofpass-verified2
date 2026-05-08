'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Shield, Mic, MicOff, X, Bot, User, ArrowLeft, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAppStore } from '@/lib/store'
import toast from 'react-hot-toast'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

const languages = [
  { code: 'en-US', name: 'English' },
  { code: 'sw-KE', name: 'Swahili' },
  { code: 'fr-FR', name: 'French' },
  { code: 'zu-ZA', name: 'Zulu' },
  { code: 'yo-NG', name: 'Yoruba' },
]

// AI responses for common questions
const aiResponses: Record<string, string> = {
  'how does proofpass work': 'ProofPass works in three simple steps. First, an issuer like a university uploads your certificate PDF. Then, our AI extracts and verifies the credential data. Finally, we mint it as an NFT on the Solana blockchain, giving you a permanent, verifiable proof of your achievement.',
  'how do i get my credentials': 'To get your credentials on ProofPass, contact your university or institution and ask them to register as an issuer on our platform. Once they upload your certificate, the NFT will be sent directly to your Solana wallet.',
  'what is solana': 'Solana is a high-performance blockchain that enables fast, secure, and low-cost transactions. We use Solana to store credential proofs because it offers sub-second verification times and minimal environmental impact.',
  'how do i verify a credential': 'Verifying a credential is easy. Simply visit the verification link shared with you, or scan the QR code. The page will instantly show you the verified credential details, all pulled directly from the Solana blockchain.',
  'is it free': 'For students, ProofPass is completely free. You just need a Solana wallet to receive your credential NFTs. Issuers pay a small minting fee per credential.',
  'how secure is it': 'ProofPass is extremely secure. Your credentials are stored on the Solana blockchain, which is immutable and tamper-proof. No one can alter or forge your verified credentials.',
  'default': 'I\'m ProofPass Voice, your friendly assistant for credential verification. I can help you understand how ProofPass works, how to get credentials issued, and what the Solana blockchain means for you. What would you like to know?'
}

function getAIResponse(input: string): string {
  const normalizedInput = input.toLowerCase().trim()
  
  for (const [key, response] of Object.entries(aiResponses)) {
    if (normalizedInput.includes(key)) {
      return response
    }
  }
  
  if (normalizedInput.includes('hello') || normalizedInput.includes('hi') || normalizedInput.includes('hey')) {
    return 'Hello! I\'m ProofPass Voice, here to help you with credential verification. How can I assist you today?'
  }
  
  if (normalizedInput.includes('thank')) {
    return 'You\'re welcome! Is there anything else you\'d like to know about ProofPass?'
  }
  
  return aiResponses.default
}

export default function VoiceAssistantPage() {
  const { currentStudent } = useAppStore()
  
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('en-US')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Hello${currentStudent ? `, ${currentStudent.fullName}` : ''}! I'm ProofPass Voice, your friendly assistant for credential verification. How can I help you today?`,
      timestamp: new Date(),
    }
  ])
  const [transcript, setTranscript] = useState('')
  const [isSupported, setIsSupported] = useState(true)
  
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Check for browser support
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SpeechRecognition) {
        setIsSupported(false)
        return
      }

      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = selectedLanguage

      recognition.onresult = (event) => {
        const current = event.resultIndex
        const result = event.results[current]
        setTranscript(result[0].transcript)
        
        if (result.isFinal) {
          handleUserMessage(result[0].transcript)
        }
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
        if (event.error === 'not-allowed') {
          toast.error('Microphone access denied. Please allow microphone access.')
        }
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = recognition
    }
  }, [selectedLanguage])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleUserMessage = (text: string) => {
    if (!text.trim()) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setTranscript('')

    // Get AI response
    setTimeout(() => {
      const aiResponse = getAIResponse(text)
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMessage])
      
      // Speak the response
      speakText(aiResponse)
    }, 500)
  }

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = selectedLanguage
      utterance.rate = 0.9
      utterance.pitch = 1
      
      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      
      speechSynthesis.speak(utterance)
    }
  }

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition not supported in this browser')
      return
    }

    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      setTranscript('')
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch (error) {
        toast.error('Failed to start speech recognition')
      }
    }
  }

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
      setIsSpeaking(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-[#0F1623] border-b border-[#1E293B] px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-[#CBD5E1] hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
            Back
          </Link>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white">ProofPass Voice</span>
          </div>
          
          <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
            <SelectTrigger className="w-32 bg-[#151E2E] border-[#1E293B] text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#151E2E] border-[#1E293B]">
              {languages.map((lang) => (
                <SelectItem key={lang.code} value={lang.code} className="text-white hover:bg-[#1E293B]">
                  {lang.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-auto p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.role === 'assistant' 
                  ? 'bg-gradient-to-br from-[#9945FF] to-[#14F195]' 
                  : 'bg-[#151E2E] border border-[#1E293B]'
              }`}>
                {message.role === 'assistant' ? (
                  <Bot className="w-5 h-5 text-white" />
                ) : (
                  <User className="w-5 h-5 text-[#CBD5E1]" />
                )}
              </div>
              
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                message.role === 'assistant'
                  ? 'bg-[#0F1623] border border-[#1E293B]'
                  : 'bg-[#9945FF]'
              }`}>
                <p className="text-white">{message.content}</p>
                <p className="text-xs text-[#64748B] mt-1">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              
              {message.role === 'assistant' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => speakText(message.content)}
                  className="text-[#64748B] hover:text-[#14F195] self-center"
                >
                  <Volume2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Voice Input Area */}
      <div className="bg-[#0F1623] border-t border-[#1E293B] p-6">
        <div className="max-w-3xl mx-auto">
          {/* Transcript Preview */}
          {transcript && (
            <div className="bg-[#151E2E] rounded-lg px-4 py-2 mb-4 text-[#CBD5E1]">
              {transcript}
            </div>
          )}
          
          {/* Waveform Animation */}
          {(isListening || isSpeaking) && (
            <div className="flex items-center justify-center gap-1 mb-4 h-12">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div 
                  key={i} 
                  className={`w-1.5 rounded-full ${isListening ? 'bg-[#EF4444]' : 'bg-[#14F195]'} wave-bar`}
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
          )}
          
          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            {isSpeaking && (
              <Button
                onClick={stopSpeaking}
                variant="outline"
                className="border-[#EF4444] text-[#EF4444] hover:bg-[#EF4444]/10"
              >
                <X className="w-5 h-5 mr-2" />
                Stop
              </Button>
            )}
            
            {isSupported ? (
              <Button
                onClick={toggleListening}
                className={`w-20 h-20 rounded-full transition-all duration-200 ${
                  isListening 
                    ? 'bg-[#EF4444] hover:bg-[#EF4444]/90 scale-110' 
                    : 'bg-gradient-to-br from-[#9945FF] to-[#14F195] hover:scale-105'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-8 h-8 text-white" />
                ) : (
                  <Mic className="w-8 h-8 text-white" />
                )}
              </Button>
            ) : (
              <div className="text-center">
                <p className="text-[#EF4444] mb-2">Speech recognition not supported</p>
                <p className="text-[#64748B] text-sm">Please use Chrome or Edge browser</p>
              </div>
            )}
          </div>
          
          <p className="text-center text-[#64748B] text-sm mt-4">
            {isListening ? 'Listening... Speak now' : 'Tap the microphone to speak'}
          </p>
        </div>
      </div>
    </div>
  )
}

// Type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition
    webkitSpeechRecognition: typeof SpeechRecognition
  }
}
