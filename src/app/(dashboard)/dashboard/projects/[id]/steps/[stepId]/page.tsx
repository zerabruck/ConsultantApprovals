import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { StatusBadge } from '@/components/ui/badge'
import { CopyLinkButton } from '@/components/copy-link-button'
import { EditStepForm } from '@/components/edit-step-form'
import { SubmissionTimeline } from '@/components/submission-timeline'
import { ApprovalStep, StepResponse, StepFile, Project, StepSubmission, SubmissionFile } from '@/lib/types'

interface SubmissionWithFiles extends StepSubmission {
  submission_files: SubmissionFile[]
}

interface ResponseWithSubmission extends StepResponse {
  step_submissions: SubmissionWithFiles | null
}

interface StepWithRelations extends ApprovalStep {
  step_files: StepFile[]
  step_responses: ResponseWithSubmission[]
  step_submissions: SubmissionWithFiles[]
  projects: Project
}

export default async function StepDetailPage({
  params,
}: {
  params: Promise<{ id: string; stepId: string }>
}) {
  const { id: projectId, stepId } = await params
  const supabase = await createClient()

  const { data: step } = await supabase
    .from('approval_steps')
    .select(
      `*, 
      step_files(*), 
      step_responses(*, step_submissions(*, submission_files(*))), 
      step_submissions(*, submission_files(*)),
      projects(*)`
    )
    .eq('id', stepId)
    .single()

  if (!step) {
    notFound()
  }

  const stepData = step as StepWithRelations

  // Get submissions sorted by version
  const submissions = stepData.step_submissions.sort((a, b) => a.version - b.version)
  const latestSubmission = submissions[submissions.length - 1]
  const currentVersion = latestSubmission?.version || 0

  // Get responses
  const responses = stepData.step_responses

  const files = stepData.step_files
  const approvalLink = `${process.env.NEXT_PUBLIC_APP_URL || ''}/approve/${stepData.public_token}`

  // Get public URL for files
  const filesWithUrls = await Promise.all(
    files.map(async (file) => {
      const {
        data: { publicUrl },
      } = supabase.storage.from('step-files').getPublicUrl(file.file_path)
      return { ...file, url: publicUrl }
    })
  )

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="text-sm text-indigo-600 hover:underline mb-2 inline-block"
        >
          ← Back to {stepData.projects.name}
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{stepData.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-slate-600">Step {stepData.step_order}</span>
              {currentVersion > 0 && (
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  v{currentVersion}
                </span>
              )}
            </div>
          </div>
          <StatusBadge status={stepData.status} />
        </CardHeader>
        <CardContent className="space-y-4">
          {stepData.description && (
            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-1">Current Description</h3>
              <p className="text-slate-600 whitespace-pre-wrap">{stepData.description}</p>
            </div>
          )}

          {filesWithUrls.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-2">Current Attachments</h3>
              <div className="space-y-2">
                {filesWithUrls.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span className="text-sm text-slate-700">{file.file_name}</span>
                    <span className="text-xs text-slate-400">({((file.file_size || 0) / 1024).toFixed(1)} KB)</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50/50 to-violet-50/50">
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900">Share with Client</h2>
          <p className="text-sm text-slate-600">Send this link to your client for approval</p>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={approvalLink}
              className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700"
            />
            <CopyLinkButton link={approvalLink} />
          </div>
        </CardContent>
      </Card>

      {stepData.status === 'changes_requested' && (
        <Card className="border-amber-200 bg-gradient-to-r from-amber-50/50 to-yellow-50/50">
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-900">Update & Re-request Approval</h2>
            <p className="text-sm text-slate-600">Make changes and request approval again</p>
          </CardHeader>
          <CardContent>
            <EditStepForm step={stepData} projectId={projectId} currentVersion={currentVersion} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900">Activity Timeline</h2>
          <p className="text-sm text-slate-600">Complete history of submissions and responses</p>
        </CardHeader>
        <CardContent>
          <SubmissionTimeline submissions={submissions} responses={responses} supabaseUrl={supabaseUrl} />
        </CardContent>
      </Card>
    </div>
  )
}
