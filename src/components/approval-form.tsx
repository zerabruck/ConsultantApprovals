'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface ApprovalFormProps {
  stepId: string
  submissionId: string | null
}

export function ApprovalForm({ stepId, submissionId }: ApprovalFormProps) {
  const [name, setName] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleResponse = async (status: 'approved' | 'changes_requested') => {
    if (!name.trim()) {
      setError('Please enter your name')
      return
    }

    if (status === 'changes_requested' && !feedback.trim()) {
      setError('Please describe the changes you need')
      return
    }

    setLoading(true)
    setError('')

    // Create response record linked to the submission
    const { error: responseError } = await supabase.from('step_responses').insert({
      step_id: stepId,
      submission_id: submissionId,
      status,
      feedback: feedback.trim() || null,
      responder_name: name.trim(),
    })

    if (responseError) {
      setError(responseError.message)
      setLoading(false)
      return
    }

    // Update step status
    const { error: updateError } = await supabase.from('approval_steps').update({ status }).eq('id', stepId)

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    router.refresh()
  }

  return (
    <div className="space-y-4">
      <Input
        id="name"
        label="Your Name"
        placeholder="Enter your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <Textarea
        id="feedback"
        label="Feedback (optional for approval, required for changes)"
        placeholder="Add any comments or describe the changes you need..."
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
      />

      {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}

      <div className="flex gap-3 pt-4">
        <Button onClick={() => handleResponse('approved')} variant="success" className="flex-1" disabled={loading}>
          {loading ? 'Processing...' : '✓ Approve'}
        </Button>
        <Button onClick={() => handleResponse('changes_requested')} variant="secondary" className="flex-1" disabled={loading}>
          Request Changes
        </Button>
      </div>
    </div>
  )
}
