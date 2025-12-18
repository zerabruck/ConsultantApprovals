'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ApprovalStep } from '@/lib/types'

interface EditStepFormProps {
  step: ApprovalStep
  projectId: string
  currentVersion: number
}

export function EditStepForm({ step, projectId, currentVersion }: EditStepFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [description, setDescription] = useState(step.description || '')
  const [files, setFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files))
    }
  }

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Update step description and reset status to pending
    const { error: updateError } = await supabase
      .from('approval_steps')
      .update({
        description,
        status: 'pending',
      })
      .eq('id', step.id)

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    // Create new submission record (new version)
    const { data: submission, error: submissionError } = await supabase
      .from('step_submissions')
      .insert({
        step_id: step.id,
        description,
        version: currentVersion + 1,
      })
      .select()
      .single()

    if (submissionError) {
      console.error('Submission error:', submissionError)
    }

    // Upload new files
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

    // If no new files, still copy existing files to the new submission for the snapshot
    if (files.length === 0 && submission) {
      const { data: existingFiles } = await supabase.from('step_files').select('*').eq('step_id', step.id)

      if (existingFiles) {
        for (const file of existingFiles) {
          await supabase.from('submission_files').insert({
            submission_id: submission.id,
            file_name: file.file_name,
            file_path: file.file_path,
            file_type: file.file_type,
            file_size: file.file_size,
          })
        }
      }
    }

    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        id="description"
        label="Updated Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Update the description with changes made..."
      />

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Add More Files</label>
        <div
          className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-indigo-400 transition-colors cursor-pointer bg-white"
          onClick={() => fileInputRef.current?.click()}
        >
          <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />
          <p className="text-sm text-slate-600">Click to upload additional files</p>
        </div>

        {files.length > 0 && (
          <div className="mt-3 space-y-2">
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-white rounded-lg border">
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
                </div>
                <button type="button" onClick={() => removeFile(index)} className="text-slate-400 hover:text-rose-500">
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

      <Button type="submit" disabled={loading}>
        {loading ? 'Updating...' : `Submit Version ${currentVersion + 1}`}
      </Button>
    </form>
  )
}
