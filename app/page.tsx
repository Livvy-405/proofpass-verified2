'use client'

import Link from 'next/link'
import { ArrowRight, Shield, Bot, Link2, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated orbs */}
      <div className="orb orb-purple top-20 -right-40 opacity-30" />
      <div className="orb orb-green bottom-40 -left-20 opacity-20" />
      
      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 md:px-12">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">ProofPass</span>
        </Link>
        
        <div className="hidden md:flex items-center gap-8">
          <Link href="#how-it-works" className="text-[#CBD5E1] hover:text-white transition-colors">
            How it Works
          </Link>
          <Link href="#stats" className="text-[#CBD5E1] hover:text-white transition-colors">
            Stats
          </Link>
          <Link href="/voice" className="text-[#CBD5E1] hover:text-white transition-colors">
            Voice AI
          </Link>
        </div>
      </nav>
      
      {/* Hero Section */}
      <section className="relative z-10 px-6 md:px-12 pt-20 md:pt-32 pb-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="font-serif text-5xl md:text-7xl text-white leading-tight mb-6 text-balance">
            Your degree is yours.
          </h1>
          <p className="text-xl md:text-2xl text-[#14F195] italic mb-8">
            AI-verified. Minted on Solana. Verifiable in one second.
          </p>
          <p className="text-[#CBD5E1] text-lg mb-12">
            One link. Zero calls. Instant trust.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/onboard/issuer">
              <Button 
                size="lg" 
                className="bg-[#9945FF] hover:bg-[#9945FF]/90 text-white px-8 py-6 text-lg rounded-lg transition-all duration-200 hover:scale-105"
              >
                {"I'm an Issuer"}
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/onboard/student">
              <Button 
                size="lg" 
                variant="outline"
                className="border-[#14F195] text-[#14F195] hover:bg-[#14F195]/10 px-8 py-6 text-lg rounded-lg transition-all duration-200 hover:scale-105"
              >
                {"I'm a Student"}
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
      
      {/* Stats Section */}
      <section id="stats" className="relative z-10 px-6 md:px-12 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard value="$1.3B" label="Lost annually to fake degrees" />
            <StatCard value="800M+" label="Unverifiable credentials globally" />
            <StatCard value="<1 sec" label="Verification time with ProofPass" highlight />
          </div>
        </div>
      </section>
      
      {/* How it Works */}
      <section id="how-it-works" className="relative z-10 px-6 md:px-12 py-20">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-16">
            How it works
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <StepCard 
              step={1}
              icon={<GraduationCap className="w-8 h-8" />}
              title="Issuer uploads"
              description="University uploads certificate PDF and student wallet address"
            />
            <StepCard 
              step={2}
              icon={<Bot className="w-8 h-8" />}
              title="AI verifies"
              description="Claude AI extracts and validates credential data automatically"
            />
            <StepCard 
              step={3}
              icon={<Link2 className="w-8 h-8" />}
              title="Minted on Solana"
              description="NFT sent to student wallet, shareable and verifiable forever"
            />
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="relative z-10 px-6 md:px-12 py-12 border-t border-[#1E293B]">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white">ProofPass</span>
          </div>
          
          <div className="flex items-center gap-8 text-[#64748B]">
            <span className="flex items-center gap-2">
              <SolanaLogo />
              Solana
            </span>
            <span>ElevenLabs</span>
            <span>Claude AI</span>
          </div>
          
          <p className="text-[#64748B] text-sm">
            Built for the future of credentials
          </p>
        </div>
      </footer>
    </div>
  )
}

function StatCard({ value, label, highlight = false }: { value: string; label: string; highlight?: boolean }) {
  return (
    <div className={`bg-[#0F1623] rounded-xl p-8 shadow-xl border ${highlight ? 'border-[#14F195]/50' : 'border-[#1E293B]'}`}>
      <p className={`text-4xl md:text-5xl font-bold mb-2 ${highlight ? 'text-[#14F195]' : 'text-white'}`}>
        {value}
      </p>
      <p className="text-[#CBD5E1]">{label}</p>
    </div>
  )
}

function StepCard({ step, icon, title, description }: { step: number; icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="relative">
      {step < 3 && (
        <div className="hidden md:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-[#9945FF] to-[#14F195] opacity-30" />
      )}
      <div className="bg-[#0F1623] rounded-xl p-8 shadow-xl border border-[#1E293B] gradient-border">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center text-white mb-4">
          {icon}
        </div>
        <div className="text-[#9945FF] text-sm font-medium mb-2">Step {step}</div>
        <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
        <p className="text-[#CBD5E1]">{description}</p>
      </div>
    </div>
  )
}

function SolanaLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 397.7 311.7" fill="currentColor">
      <path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z"/>
      <path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z"/>
      <path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z"/>
    </svg>
  )
}
