'use client'

import { useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export default function NewStepPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string
  const supabase = createClient()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files))
    }
  }

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const description = (formData.get('description') as string) || null

    // Get current step count for ordering
    const { count } = await supabase
      .from('approval_steps')
      .select('*', { count: 'exact', head: true })
      .eq('project_id', projectId)

    const stepOrder = (count || 0) + 1

    // Create the step
    const { data: step, error: stepError } = await supabase
      .from('approval_steps')
      .insert({
        project_id: projectId,
        title: formData.get('title'),
        description,
        step_order: stepOrder,
      })
      .select()
      .single()

    if (stepError) {
      setError(stepError.message)
      setLoading(false)
      return
    }

    // Create initial submission record
    const { data: submission, error: submissionError } = await supabase
      .from('step_submissions')
      .insert({
        step_id: step.id,
        description,
        version: 1,
      })
      .select()
      .single()

    if (submissionError) {
      console.error('Submission error:', submissionError)
    }

    // Upload files and link to submission
    for (const file of files) {
      const filePath = `${projectId}/${step.id}/${Date.now()}-${file.name}`

      const { error: uploadError } = await supabase.storage.from('step-files').upload(filePath, file)

      if (uploadError) {
        console.error('File upload error:', uploadError)
        continue
      }

      // Save to step_files (current files)
      await supabase.from('step_files').insert({
        step_id: step.id,
        file_name: file.name,
        file_path: filePath,
        file_type: file.type,
        file_size: file.size,
      })

      // Also save to submission_files (for history)
      if (submission) {
        await supabase.from('submission_files').insert({
          submission_id: submission.id,
          file_name: file.name,
          file_path: filePath,
          file_type: file.type,
          file_size: file.size,
        })
      }
    }

    router.push(`/dashboard/projects/${projectId}`)
    router.refresh()
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-slate-900">Add Approval Step</h1>
          <p className="text-slate-600">Create a new step for client approval</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input id="title" name="title" label="Step Title" placeholder="e.g., Floor Plan v2 Approval" required />
            <Textarea
              id="description"
              name="description"
              label="Description"
              placeholder="Describe what you need approved and any relevant context..."
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Attachments</label>
              <div
                className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />
                <svg
                  className="w-8 h-8 text-slate-400 mx-auto mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-sm text-slate-600">Click to upload files</p>
                <p className="text-xs text-slate-400 mt-1">PDFs, images, documents</p>
              </div>

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        <span className="text-sm text-slate-700">{file.name}</span>
                        <span className="text-xs text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Step'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
