'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { FileUp, Download, RefreshCw, Trash2, Copy, Check } from 'lucide-react'

interface KeywordStat {
  count: number
  positions: number[]
}

interface OptimizationResult {
  optimized_letter: string
  keyword_statistics: Record<string, KeywordStat>
  all_keywords_met: boolean
  total_keywords: number
  keywords_meeting_threshold: number
  summary: string
  status: string
  confidence: number
  metadata: {
    processing_time: string
    minimum_repetitions_required: number
    optimization_strategy: string
    timestamp: string
  }
}

export default function HomePage() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [fileContent, setFileContent] = useState('')
  const [keywords, setKeywords] = useState('')
  const [minRepetitions, setMinRepetitions] = useState(16)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<OptimizationResult | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [showComparisonMode, setShowComparisonMode] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (file: File) => {
    setError('')
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']

    if (!validTypes.includes(file.type)) {
      setError('Invalid file format. Please upload PDF, DOCX, or TXT')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10MB limit')
      return
    }

    setUploadedFile(file)

    try {
      const text = await file.text()
      setFileContent(text)
    } catch (err) {
      setError('Failed to read file. Please ensure it is a valid document.')
      setUploadedFile(null)
    }
  }

  const handleDragDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files[0]
    if (file) handleFileUpload(file)
  }

  const handleOptimize = async () => {
    setError('')
    setLoading(true)

    const keywordArray = keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0)

    if (!fileContent) {
      setError('Please upload a document first')
      setLoading(false)
      return
    }

    if (keywordArray.length === 0) {
      setError('Please enter at least one keyword')
      setLoading(false)
      return
    }

    if (minRepetitions < 1 || minRepetitions > 50) {
      setError('Minimum repetitions must be between 1 and 50')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Please optimize the following FDA letter draft by incorporating the specified keywords. Here is the letter:\n\n${fileContent}\n\nTarget keywords: ${keywordArray.join(', ')}\nMinimum repetitions per keyword: ${minRepetitions}`,
          agent_id: '690cb68fd4c9c113bfb67f61',
          additional_context: {
            letter_draft: fileContent,
            target_keywords: keywordArray,
            minimum_repetitions: minRepetitions,
            file_name: uploadedFile?.name
          }
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        try {
          const parsed = typeof data.response === 'string' ? JSON.parse(data.response) : data.response
          setResult(parsed)
        } catch {
          setError('Failed to parse optimization response. Please try again.')
        }
      } else {
        setError('Optimization failed. Please try again.')
      }
    } catch (err) {
      setError('An error occurred during optimization. Please check your input and try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = (format: 'pdf' | 'docx') => {
    if (!result) return

    const content = result.optimized_letter
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `FDA_Letter_Optimized_${timestamp}`

    if (format === 'pdf') {
      const element = document.createElement('a')
      const file = new Blob([content], { type: 'text/plain' })
      element.href = URL.createObjectURL(file)
      element.download = `${filename}.txt`
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
    } else {
      const element = document.createElement('a')
      const file = new Blob([content], { type: 'text/plain' })
      element.href = URL.createObjectURL(file)
      element.download = `${filename}.docx`
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
    }
  }

  const handleCopyToClipboard = () => {
    if (!result) return
    navigator.clipboard.writeText(result.optimized_letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleReset = () => {
    setUploadedFile(null)
    setFileContent('')
    setKeywords('')
    setMinRepetitions(16)
    setResult(null)
    setError('')
    setShowComparisonMode(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">FDA Letter Optimization Tool</h1>
          <p className="text-gray-600">Upload your FDA letter draft and optimize it with strategic keyword integration</p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-2 gap-6">
          {/* Left Column - Input Section */}
          <div className="space-y-6">
            {/* Upload Card */}
            <Card className="border-2 border-dashed border-blue-200 hover:border-blue-400 transition">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-gray-900">
                  <FileUp className="w-5 h-5 text-blue-600" />
                  Upload FDA Letter Draft
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDragDrop}
                  className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center cursor-pointer hover:bg-blue-50 transition"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileUp className="w-12 h-12 text-blue-400 mx-auto mb-3" />
                  <p className="text-gray-700 font-medium">Drag and drop your file here</p>
                  <p className="text-gray-500 text-sm">or click to browse</p>
                  <p className="text-gray-400 text-xs mt-2">Supports PDF, DOCX, TXT (Max 10MB)</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    accept=".pdf,.docx,.txt"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                  />
                </div>

                {uploadedFile && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Check className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium text-gray-900">{uploadedFile.name}</p>
                        <p className="text-xs text-gray-500">{(uploadedFile.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setUploadedFile(null)
                        setFileContent('')
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Keywords Card */}
            <Card className="border border-gray-200">
              <CardHeader>
                <CardTitle className="text-lg text-gray-900">Target Keywords</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Keywords (comma-separated)
                  </label>
                  <Input
                    placeholder="e.g., clinical efficacy, patient safety, therapeutic benefit"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    className="text-gray-900 placeholder:text-gray-400"
                    maxLength={500}
                  />
                  <div className="mt-2 flex justify-between items-center">
                    {keywords && (
                      <div className="flex flex-wrap gap-2">
                        {keywords
                          .split(',')
                          .map((k) => k.trim())
                          .filter((k) => k.length > 0)
                          .map((k, i) => (
                            <Badge key={i} variant="secondary" className="bg-blue-100 text-blue-900">
                              {k}
                            </Badge>
                          ))}
                      </div>
                    )}
                    <span className="text-xs text-gray-500 ml-auto">
                      {keywords.split(',').filter(k => k.trim()).length} keywords
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Repetitions
                  </label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      min={1}
                      max={50}
                      value={minRepetitions}
                      onChange={(e) => setMinRepetitions(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))}
                      className="w-20 text-gray-900"
                    />
                    <span className="text-sm text-gray-600">times per keyword</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-2">
              <Button
                onClick={handleOptimize}
                disabled={loading || !uploadedFile || !keywords.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-base font-semibold rounded-lg"
              >
                {loading ? (
                  <>
                    <span className="inline-block animate-spin mr-2">⚙</span>
                    Analyzing Letter...
                  </>
                ) : (
                  'Optimize Letter'
                )}
              </Button>

              {result && (
                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="w-full"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Start New Letter
                </Button>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
          </div>

          {/* Right Column - Preview Section */}
          <div className="space-y-6">
            {!result ? (
              <Card className="border border-gray-200 h-96 flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <FileUp className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">Upload your draft and enter keywords to begin</p>
                  <p className="text-sm mt-2">Your optimized letter will appear here</p>
                </div>
              </Card>
            ) : (
              <>
                {/* Optimization Status */}
                <Card className="border border-green-200 bg-green-50">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-green-900 mb-2">Optimization Complete</p>
                        <p className="text-sm text-green-800 mb-3">{result.summary}</p>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white p-3 rounded border border-green-200">
                            <p className="text-xs text-gray-600">Keywords Meeting Threshold</p>
                            <p className="text-xl font-bold text-green-600">
                              {result.keywords_meeting_threshold}/{result.total_keywords}
                            </p>
                          </div>
                          <div className="bg-white p-3 rounded border border-green-200">
                            <p className="text-xs text-gray-600">Processing Time</p>
                            <p className="text-xl font-bold text-blue-600">{result.metadata.processing_time}</p>
                          </div>
                        </div>
                      </div>
                      <Check className="w-8 h-8 text-green-600 flex-shrink-0" />
                    </div>
                  </CardContent>
                </Card>

                {/* Keyword Statistics */}
                <Card className="border border-gray-200">
                  <CardHeader>
                    <CardTitle className="text-lg text-gray-900">Keyword Statistics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(result.keyword_statistics).map(([keyword, stat]) => (
                        <div key={keyword} className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{keyword}</p>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                              <div
                                className={`h-2 rounded-full transition-all ${
                                  stat.count >= minRepetitions ? 'bg-green-500' : 'bg-yellow-500'
                                }`}
                                style={{
                                  width: `${Math.min((stat.count / minRepetitions) * 100, 100)}%`
                                }}
                              />
                            </div>
                          </div>
                          <Badge
                            className={`ml-4 whitespace-nowrap ${
                              stat.count >= minRepetitions
                                ? 'bg-green-100 text-green-900'
                                : 'bg-yellow-100 text-yellow-900'
                            }`}
                          >
                            {stat.count}x
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Optimized Letter Preview */}
                <Card className="border border-gray-200">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg text-gray-900">Optimized Letter</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCopyToClipboard}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 mr-1 text-green-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-80 border border-gray-200 rounded-lg p-4 bg-white">
                      <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed font-mono">
                        {result.optimized_letter}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* Download Section */}
                <div className="grid grid-cols-2 gap-4">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="w-full bg-green-600 hover:bg-green-700 text-white py-6 text-base font-semibold rounded-lg flex items-center justify-center gap-2">
                        <Download className="w-4 h-4" />
                        Download Letter
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="border border-gray-200">
                      <AlertDialogTitle className="text-gray-900">Download Format</AlertDialogTitle>
                      <AlertDialogDescription className="text-gray-600">
                        Choose your preferred file format for download
                      </AlertDialogDescription>
                      <div className="space-y-2">
                        <button
                          onClick={() => handleDownload('pdf')}
                          className="w-full p-3 text-left border border-gray-200 rounded hover:bg-blue-50 transition text-gray-900 font-medium"
                        >
                          Download as PDF
                        </button>
                        <button
                          onClick={() => handleDownload('docx')}
                          className="w-full p-3 text-left border border-gray-200 rounded hover:bg-blue-50 transition text-gray-900 font-medium"
                        >
                          Download as DOCX
                        </button>
                      </div>
                      <AlertDialogCancel className="border border-gray-300 text-gray-900 hover:bg-gray-50">Cancel</AlertDialogCancel>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="w-full py-6 text-base font-semibold rounded-lg"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    New Letter
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-600 text-sm border-t border-gray-200 pt-6">
          <p>FDA Letter Optimization Tool v1.0</p>
          <p className="mt-1">Powered by Advanced AI Analysis</p>
        </div>
      </div>
    </div>
  )
}
