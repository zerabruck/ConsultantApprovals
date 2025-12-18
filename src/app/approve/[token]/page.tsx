import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { StatusBadge } from '@/components/ui/badge'
import { ApprovalForm } from '@/components/approval-form'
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

export default async function ApprovalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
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
    .eq('public_token', token)
    .single()

  if (!step) {
    notFound()
  }

  const stepData = step as StepWithRelations

  // Get submissions sorted by version
  const submissions = stepData.step_submissions.sort((a, b) => a.version - b.version)
  const latestSubmission = submissions[submissions.length - 1]

  // Get responses
  const responses = stepData.step_responses

  // Get files for the latest submission (what client needs to review now)
  const latestSubmissionFiles = latestSubmission?.submission_files || []
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''

  // Build file URLs for latest submission
  const latestFilesWithUrls = latestSubmissionFiles.map((file) => ({
    ...file,
    url: `${supabaseUrl}/storage/v1/object/public/step-files/${file.file_path}`,
  }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-sm font-medium text-indigo-600 uppercase tracking-wide">Approval Request</h1>
          <p className="text-slate-600 text-sm mt-1">{stepData.projects.name}</p>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2 mb-2">
              <StatusBadge status={stepData.status} />
              {latestSubmission && (
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  v{latestSubmission.version}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-slate-900">{stepData.title}</h2>
            <p className="text-slate-500 text-sm">Step {stepData.step_order}</p>
          </CardHeader>
          <CardContent>
            {/* Show latest submission content */}
            {latestSubmission?.description && (
              <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-100">
                <p className="text-slate-700 whitespace-pre-wrap">{latestSubmission.description}</p>
              </div>
            )}

            {/* Show files from latest submission */}
            {latestFilesWithUrls.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-slate-700 mb-2">Attachments</h3>
                <div className="space-y-2">
                  {latestFilesWithUrls.map((file) => (
                    <a
                      key={file.id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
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
                      <svg
                        className="w-4 h-4 text-slate-400 ml-auto"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {stepData.status === 'pending' ? (
              <ApprovalForm stepId={stepData.id} submissionId={latestSubmission?.id || null} />
            ) : (
              <div className="text-center py-6">
                <div
                  className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 ${
                    stepData.status === 'approved'
                      ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20'
                      : 'bg-gradient-to-br from-amber-500 to-amber-600 shadow-lg shadow-amber-500/20'
                  }`}
                >
                  {stepData.status === 'approved' ? (
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {stepData.status === 'approved' ? 'This step has been approved' : 'Changes have been requested'}
                </h3>
                <p className="text-slate-600 text-sm mt-1">
                  {stepData.status === 'changes_requested'
                    ? 'The consultant will update and re-submit for approval'
                    : `Approved on ${new Date(stepData.updated_at).toLocaleDateString()}`}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Only show history if there's more than just the current submission */}
        {(submissions.length > 1 || responses.length > 0) && (
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-slate-900">Activity History</h3>
              <p className="text-sm text-slate-600">Previous submissions and responses</p>
            </CardHeader>
            <CardContent>
              <SubmissionTimeline submissions={submissions} responses={responses} supabaseUrl={supabaseUrl} />
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-slate-400">
          Powered by{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent font-medium">
            ConsultantApprovals
          </span>
        </p>
      </div>
    </div>
  )
}
