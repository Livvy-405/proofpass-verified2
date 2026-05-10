'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAppStore } from '@/lib/store'
import toast from 'react-hot-toast'

const institutionTypes = [
  'University',
  'College',
  'Employer',
  'Professional Body',
]

const countries = [
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'France',
  'India',
  'Nigeria',
  'South Africa',
  'Kenya',
  'Ghana',
  'Zambia',
  'Other',
]

export default function IssuerOnboardPage() {
  const router = useRouter()
  const { addIssuer, setCurrentIssuer, setCurrentStudent, issuers } = useAppStore()
  
  const [formData, setFormData] = useState({
    institutionName: '',
    institutionType: '',
    country: '',
    email: '',
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    
    // Check if issuer already exists
    const existingIssuer = issuers.find(i => i.email.toLowerCase() === formData.email.toLowerCase())
    
    if (existingIssuer) {
      setCurrentStudent(null)
      setCurrentIssuer(existingIssuer)
      toast.success('Welcome back!')
      router.push('/dashboard/issuer')
      return
    }
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    const newIssuer = addIssuer(formData)
    setCurrentStudent(null)
    setCurrentIssuer(newIssuer)
    
    toast.success('Account created successfully!')
    router.push('/dashboard/issuer')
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
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Create Issuer Account</h1>
            <p className="text-[#CBD5E1]">Register your institution to start issuing verifiable credentials</p>
          </div>
          
          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-[#0F1623] rounded-xl p-8 shadow-xl border border-[#1E293B]">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="institutionName" className="text-white">Institution Name</Label>
                <Input
                  id="institutionName"
                  placeholder="University of Example"
                  value={formData.institutionName}
                  onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                  required
                  className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#9945FF] focus:ring-[#9945FF]"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="institutionType" className="text-white">Institution Type</Label>
                <Select
                  value={formData.institutionType}
                  onValueChange={(value) => setFormData({ ...formData, institutionType: value })}
                  required
                >
                  <SelectTrigger className="bg-[#151E2E] border-[#1E293B] text-white focus:border-[#9945FF] focus:ring-[#9945FF]">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151E2E] border-[#1E293B]">
                    {institutionTypes.map((type) => (
                      <SelectItem key={type} value={type} className="text-white hover:bg-[#1E293B]">
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="country" className="text-white">Country</Label>
                <Select
                  value={formData.country}
                  onValueChange={(value) => setFormData({ ...formData, country: value })}
                  required
                >
                  <SelectTrigger className="bg-[#151E2E] border-[#1E293B] text-white focus:border-[#9945FF] focus:ring-[#9945FF]">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151E2E] border-[#1E293B]">
                    {countries.map((country) => (
                      <SelectItem key={country} value={country} className="text-white hover:bg-[#1E293B]">
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Official Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@university.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#9945FF] focus:ring-[#9945FF]"
                />
              </div>
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#9945FF] hover:bg-[#9945FF]/90 text-white py-6 rounded-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating account...
                  </div>
                ) : (
                  'Create Issuer Account'
                )}
              </Button>
            </div>
          </form>
          
          <p className="text-center text-[#64748B] mt-6 text-sm">
            Already have an account? Enter your email above to sign in.
          </p>
        </div>
      </div>
    </div>
  )
}
