'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, Upload, FileText, Award, Settings, LogOut, Plus, ExternalLink, Check, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAppStore, generateCredentialHash, generateMockTxSignature } from '@/lib/store'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'

type Tab = 'issue' | 'credentials' | 'settings'
type Step = 'upload' | 'extract' | 'mint' | 'success'

interface ExtractedData {
  studentName: { value: string; confidence: 'High' | 'Medium' | 'Low' }
  degreeTitle: { value: string; confidence: 'High' | 'Medium' | 'Low' }
  institution: { value: string; confidence: 'High' | 'Medium' | 'Low' }
  fieldOfStudy: { value: string; confidence: 'High' | 'Medium' | 'Low' }
  grade: { value: string; confidence: 'High' | 'Medium' | 'Low' }
  dateOfAward: { value: string; confidence: 'High' | 'Medium' | 'Low' }
}

export default function IssuerDashboard() {
  const router = useRouter()
  const { currentIssuer, setCurrentIssuer, addCredential, getCredentialsByIssuer, credentials } = useAppStore()
  
  const [activeTab, setActiveTab] = useState<Tab>('issue')
  const [step, setStep] = useState<Step>('upload')
  const [isExtracting, setIsExtracting] = useState(false)
  const [isMinting, setIsMinting] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null)
  const [studentWallet, setStudentWallet] = useState('')
  const [mintedCredential, setMintedCredential] = useState<{ id: string; txSignature: string } | null>(null)

  useEffect(() => {
    if (!currentIssuer) {
      router.push('/onboard/issuer')
    }
  }, [currentIssuer, router])

  if (!currentIssuer) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#9945FF]" />
      </div>
    )
  }

  const issuedCredentials = getCredentialsByIssuer(currentIssuer.id)

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type === 'application/pdf') {
      setUploadedFile(file)
      toast.success('PDF uploaded successfully')
    } else {
      toast.error('Please upload a PDF file')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type === 'application/pdf') {
      setUploadedFile(file)
      toast.success('PDF uploaded successfully')
    } else {
      toast.error('Please upload a PDF file')
    }
  }

  const extractData = async () => {
    if (!uploadedFile) return
    
    setIsExtracting(true)
    
    // Simulate AI extraction with mock data
    await new Promise(resolve => setTimeout(resolve, 2500))
    
    const mockExtractedData: ExtractedData = {
      studentName: { value: 'John Mwale', confidence: 'High' },
      degreeTitle: { value: 'Bachelor of Science in Computer Science', confidence: 'High' },
      institution: { value: currentIssuer.institutionName, confidence: 'High' },
      fieldOfStudy: { value: 'Computer Science', confidence: 'High' },
      grade: { value: 'Merit', confidence: 'Medium' },
      dateOfAward: { value: 'June 2024', confidence: 'High' },
    }
    
    setExtractedData(mockExtractedData)
    setStep('extract')
    setIsExtracting(false)
    toast.success('Data extracted successfully!')
  }

  const mintCredential = async () => {
    if (!extractedData || !studentWallet) {
      toast.error('Please fill in the student wallet address')
      return
    }
    
    setIsMinting(true)
    
    // Generate credential hash
    const credentialData = {
      studentName: extractedData.studentName.value,
      degreeTitle: extractedData.degreeTitle.value,
      institution: extractedData.institution.value,
      fieldOfStudy: extractedData.fieldOfStudy.value,
      grade: extractedData.grade.value,
      dateOfAward: extractedData.dateOfAward.value,
      studentWallet,
    }
    
    const hash = await generateCredentialHash(credentialData)
    const txSignature = generateMockTxSignature()
    
    // Simulate blockchain transaction
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    const newCredential = addCredential({
      issuerId: currentIssuer.id,
      studentName: extractedData.studentName.value,
      degreeTitle: extractedData.degreeTitle.value,
      institution: extractedData.institution.value,
      fieldOfStudy: extractedData.fieldOfStudy.value,
      grade: extractedData.grade.value,
      dateOfAward: extractedData.dateOfAward.value,
      studentWallet,
      credentialHash: hash,
      solanaTxSignature: txSignature,
      solanaNetwork: 'devnet',
      isRevoked: false,
    })
    
    setMintedCredential({ id: newCredential.id, txSignature })
    setStep('success')
    setIsMinting(false)
    toast.success('Credential minted on Solana!')
  }

  const resetForm = () => {
    setStep('upload')
    setUploadedFile(null)
    setExtractedData(null)
    setStudentWallet('')
    setMintedCredential(null)
  }

  const handleLogout = () => {
    setCurrentIssuer(null)
    router.push('/')
  }

  const verifyUrl = mintedCredential 
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${mintedCredential.id}`
    : ''

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0F1623] border-r border-[#1E293B] flex flex-col">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white">ProofPass</span>
          </Link>
        </div>
        
        <nav className="flex-1 px-4">
          <button
            onClick={() => setActiveTab('issue')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
              activeTab === 'issue' 
                ? 'bg-[#9945FF]/20 text-[#9945FF]' 
                : 'text-[#CBD5E1] hover:bg-[#151E2E]'
            }`}
          >
            <Plus className="w-5 h-5" />
            Issue Credential
          </button>
          <button
            onClick={() => setActiveTab('credentials')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
              activeTab === 'credentials' 
                ? 'bg-[#9945FF]/20 text-[#9945FF]' 
                : 'text-[#CBD5E1] hover:bg-[#151E2E]'
            }`}
          >
            <Award className="w-5 h-5" />
            My Credentials
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
              activeTab === 'settings' 
                ? 'bg-[#9945FF]/20 text-[#9945FF]' 
                : 'text-[#CBD5E1] hover:bg-[#151E2E]'
            }`}
          >
            <Settings className="w-5 h-5" />
            Settings
          </button>
        </nav>
        
        <div className="p-4 border-t border-[#1E293B]">
          <div className="px-4 py-3 mb-4">
            <p className="text-white font-medium truncate">{currentIssuer.institutionName}</p>
            <p className="text-[#64748B] text-sm truncate">{currentIssuer.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        {activeTab === 'issue' && (
          <div className="max-w-3xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-8">Issue New Credential</h1>
            
            {/* Step 1: Upload */}
            {step === 'upload' && (
              <div className="bg-[#0F1623] rounded-xl p-8 border border-[#1E293B]">
                <h2 className="text-xl font-semibold text-white mb-6">Step 1: Upload Certificate</h2>
                
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
                    uploadedFile 
                      ? 'border-[#14F195] bg-[#14F195]/5' 
                      : 'border-[#1E293B] hover:border-[#9945FF]'
                  }`}
                >
                  {uploadedFile ? (
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-full bg-[#14F195]/20 flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-[#14F195]" />
                      </div>
                      <p className="text-white font-medium mb-2">{uploadedFile.name}</p>
                      <p className="text-[#64748B] text-sm mb-4">
                        {(uploadedFile.size / 1024).toFixed(1)} KB
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => setUploadedFile(null)}
                        className="border-[#1E293B] text-[#CBD5E1] hover:bg-[#151E2E]"
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-12 h-12 text-[#64748B] mx-auto mb-4" />
                      <p className="text-white font-medium mb-2">
                        Drop certificate PDF here or click to browse
                      </p>
                      <p className="text-[#64748B] text-sm mb-6">
                        Supports PDF files up to 10MB
                      </p>
                      <label>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <span className="inline-block px-6 py-3 bg-[#151E2E] text-white rounded-lg cursor-pointer hover:bg-[#1E293B] transition-colors">
                          Browse Files
                        </span>
                      </label>
                    </>
                  )}
                </div>
                
                {uploadedFile && (
                  <Button
                    onClick={extractData}
                    disabled={isExtracting}
                    className="w-full mt-6 bg-[#9945FF] hover:bg-[#9945FF]/90 text-white py-6 rounded-lg transition-all duration-200 hover:scale-105"
                  >
                    {isExtracting ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Reading certificate...
                      </div>
                    ) : (
                      'Extract Data with AI'
                    )}
                  </Button>
                )}
              </div>
            )}

            {/* Step 2: Extract & Edit */}
            {step === 'extract' && extractedData && (
              <div className="bg-[#0F1623] rounded-xl p-8 border border-[#1E293B]">
                <h2 className="text-xl font-semibold text-white mb-6">Step 2: Verify Extracted Data</h2>
                
                <div className="space-y-4">
                  <ExtractedField
                    label="Student Full Name"
                    value={extractedData.studentName.value}
                    confidence={extractedData.studentName.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      studentName: { ...extractedData.studentName, value }
                    })}
                  />
                  <ExtractedField
                    label="Degree / Qualification Title"
                    value={extractedData.degreeTitle.value}
                    confidence={extractedData.degreeTitle.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      degreeTitle: { ...extractedData.degreeTitle, value }
                    })}
                  />
                  <ExtractedField
                    label="Institution Name"
                    value={extractedData.institution.value}
                    confidence={extractedData.institution.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      institution: { ...extractedData.institution, value }
                    })}
                  />
                  <ExtractedField
                    label="Field of Study"
                    value={extractedData.fieldOfStudy.value}
                    confidence={extractedData.fieldOfStudy.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      fieldOfStudy: { ...extractedData.fieldOfStudy, value }
                    })}
                  />
                  <ExtractedField
                    label="Final Grade / Classification"
                    value={extractedData.grade.value}
                    confidence={extractedData.grade.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      grade: { ...extractedData.grade, value }
                    })}
                  />
                  <ExtractedField
                    label="Date of Award"
                    value={extractedData.dateOfAward.value}
                    confidence={extractedData.dateOfAward.confidence}
                    onChange={(value) => setExtractedData({
                      ...extractedData,
                      dateOfAward: { ...extractedData.dateOfAward, value }
                    })}
                  />
                  
                  <div className="pt-4 border-t border-[#1E293B]">
                    <Label className="text-white mb-2 block">Student Solana Wallet Address</Label>
                    <Input
                      placeholder="Enter student wallet address"
                      value={studentWallet}
                      onChange={(e) => setStudentWallet(e.target.value)}
                      className="bg-[#151E2E] border-[#1E293B] text-white placeholder:text-[#64748B] focus:border-[#9945FF] focus:ring-[#9945FF]"
                    />
                    <p className="text-[#64748B] text-sm mt-2">
                      This is where the credential NFT will be sent
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-4 mt-8">
                  <Button
                    variant="outline"
                    onClick={() => setStep('upload')}
                    className="flex-1 border-[#1E293B] text-[#CBD5E1] hover:bg-[#151E2E]"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={mintCredential}
                    disabled={isMinting || !studentWallet}
                    className="flex-1 bg-[#14F195] hover:bg-[#14F195]/90 text-[#07090F] font-semibold py-6 rounded-lg transition-all duration-200 hover:scale-105"
                  >
                    {isMinting ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Minting on Solana...
                      </div>
                    ) : (
                      'Mint Credential NFT on Solana'
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Success */}
            {step === 'success' && mintedCredential && (
              <div className="bg-[#0F1623] rounded-xl p-8 border border-[#1E293B] text-center">
                <div className="w-20 h-20 rounded-full bg-[#14F195]/20 flex items-center justify-center mx-auto mb-6">
                  <Check className="w-10 h-10 text-[#14F195]" />
                </div>
                
                <h2 className="text-2xl font-bold text-white mb-2">Credential Minted!</h2>
                <p className="text-[#CBD5E1] mb-8">
                  The credential has been successfully minted on Solana Devnet
                </p>
                
                <div className="bg-[#151E2E] rounded-lg p-4 mb-6">
                  <p className="text-[#64748B] text-sm mb-1">Transaction Signature</p>
                  <div className="flex items-center gap-2">
                    <code className="text-white font-mono text-sm truncate flex-1">
                      {mintedCredential.txSignature}
                    </code>
                    <a
                      href={`https://explorer.solana.com/tx/${mintedCredential.txSignature}?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9945FF] hover:text-[#9945FF]/80"
                    >
                      <ExternalLink className="w-5 h-5" />
                    </a>
                  </div>
                </div>
                
                <div className="mb-6">
                  <p className="text-[#64748B] text-sm mb-2">Shareable Verification Link</p>
                  <div className="flex items-center gap-2 bg-[#151E2E] rounded-lg p-3">
                    <code className="text-[#14F195] font-mono text-sm truncate flex-1">
                      {verifyUrl}
                    </code>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(verifyUrl)
                        toast.success('Link copied!')
                      }}
                      className="text-[#CBD5E1] hover:text-white"
                    >
                      Copy
                    </Button>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-4 inline-block mb-8">
                  <QRCodeSVG value={verifyUrl} size={150} />
                </div>
                
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    onClick={resetForm}
                    className="flex-1 border-[#1E293B] text-[#CBD5E1] hover:bg-[#151E2E]"
                  >
                    Issue Another Credential
                  </Button>
                  <Link href={`/verify/${mintedCredential.id}`} className="flex-1">
                    <Button className="w-full bg-[#9945FF] hover:bg-[#9945FF]/90 text-white">
                      View Verification Page
                      <ExternalLink className="ml-2 w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'credentials' && (
          <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-8">Issued Credentials</h1>
            
            {issuedCredentials.length === 0 ? (
              <div className="bg-[#0F1623] rounded-xl p-12 border border-[#1E293B] text-center">
                <Award className="w-12 h-12 text-[#64748B] mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No credentials issued yet</h3>
                <p className="text-[#CBD5E1] mb-6">Start by issuing your first credential</p>
                <Button
                  onClick={() => setActiveTab('issue')}
                  className="bg-[#9945FF] hover:bg-[#9945FF]/90 text-white"
                >
                  <Plus className="mr-2 w-4 h-4" />
                  Issue Credential
                </Button>
              </div>
            ) : (
              <div className="bg-[#0F1623] rounded-xl border border-[#1E293B] overflow-hidden">
                <table className="w-full">
                  <thead className="bg-[#151E2E]">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-medium text-[#CBD5E1]">Student Name</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-[#CBD5E1]">Degree</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-[#CBD5E1]">Date Issued</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-[#CBD5E1]">Tx Signature</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-[#CBD5E1]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issuedCredentials.map((cred) => (
                      <tr key={cred.id} className="border-t border-[#1E293B]">
                        <td className="px-6 py-4 text-white">{cred.studentName}</td>
                        <td className="px-6 py-4 text-[#CBD5E1]">{cred.degreeTitle}</td>
                        <td className="px-6 py-4 text-[#CBD5E1]">
                          {new Date(cred.issuedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <code className="text-[#9945FF] font-mono text-xs">
                            {cred.solanaTxSignature.slice(0, 16)}...
                          </code>
                        </td>
                        <td className="px-6 py-4">
                          <Link href={`/verify/${cred.id}`}>
                            <Button size="sm" variant="ghost" className="text-[#14F195] hover:text-[#14F195]/80">
                              View
                              <ExternalLink className="ml-1 w-3 h-3" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-8">Settings</h1>
            
            <div className="bg-[#0F1623] rounded-xl p-8 border border-[#1E293B]">
              <h2 className="text-xl font-semibold text-white mb-6">Institution Details</h2>
              
              <div className="space-y-4">
                <div>
                  <Label className="text-[#64748B] text-sm">Institution Name</Label>
                  <p className="text-white font-medium">{currentIssuer.institutionName}</p>
                </div>
                <div>
                  <Label className="text-[#64748B] text-sm">Institution Type</Label>
                  <p className="text-white font-medium">{currentIssuer.institutionType}</p>
                </div>
                <div>
                  <Label className="text-[#64748B] text-sm">Country</Label>
                  <p className="text-white font-medium">{currentIssuer.country}</p>
                </div>
                <div>
                  <Label className="text-[#64748B] text-sm">Email</Label>
                  <p className="text-white font-medium">{currentIssuer.email}</p>
                </div>
                <div>
                  <Label className="text-[#64748B] text-sm">Account Created</Label>
                  <p className="text-white font-medium">
                    {new Date(currentIssuer.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function ExtractedField({ 
  label, 
  value, 
  confidence, 
  onChange 
}: { 
  label: string
  value: string
  confidence: 'High' | 'Medium' | 'Low'
  onChange: (value: string) => void
}) {
  const confidenceColors = {
    High: 'bg-[#14F195]/20 text-[#14F195]',
    Medium: 'bg-[#F59E0B]/20 text-[#F59E0B]',
    Low: 'bg-[#EF4444]/20 text-[#EF4444]',
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Label className="text-white">{label}</Label>
        <span className={`text-xs px-2 py-0.5 rounded-full ${confidenceColors[confidence]}`}>
          {confidence}
        </span>
      </div>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-[#151E2E] border-[#1E293B] text-white focus:border-[#9945FF] focus:ring-[#9945FF]"
      />
    </div>
  )
}
