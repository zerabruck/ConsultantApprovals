'use client'

import { StatusBadge } from '@/components/ui/badge'
import { StepSubmission, SubmissionFile, StepResponse } from '@/lib/types'

interface SubmissionWithFiles extends StepSubmission {
  submission_files: SubmissionFile[]
}

interface ResponseWithSubmission extends StepResponse {
  step_submissions: SubmissionWithFiles | null
}

interface TimelineEvent {
  type: 'submission' | 'response'
  date: Date
  submission?: SubmissionWithFiles
  response?: ResponseWithSubmission
}

interface SubmissionTimelineProps {
  submissions: SubmissionWithFiles[]
  responses: ResponseWithSubmission[]
  supabaseUrl: string
}

export function SubmissionTimeline({ submissions, responses, supabaseUrl }: SubmissionTimelineProps) {
  // Build file URL from path
  const getFileUrl = (filePath: string) => {
    return `${supabaseUrl}/storage/v1/object/public/step-files/${filePath}`
  }
  // Build timeline events
  const events: TimelineEvent[] = []

  // Add all submissions
  submissions.forEach((sub) => {
    events.push({
      type: 'submission',
      date: new Date(sub.submitted_at),
      submission: sub,
    })
  })

  // Add all responses
  responses.forEach((res) => {
    events.push({
      type: 'response',
      date: new Date(res.responded_at),
      response: res,
    })
  })

  // Sort by date (oldest first for chronological order)
  events.sort((a, b) => a.date.getTime() - b.date.getTime())

  if (events.length === 0) {
    return <p className="text-slate-500 text-center py-4">No activity yet</p>
  }

  return (
    <div className="space-y-4">
      {events.map((event, index) => (
        <div key={index} className="relative">
          {/* Timeline line */}
          {index < events.length - 1 && (
            <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-slate-200 -mb-4 h-full" />
          )}

          {event.type === 'submission' && event.submission && (
            <div className="flex gap-3">
              {/* Icon */}
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 z-10">
                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>

              {/* Content */}
              <div className="flex-1 bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-indigo-900">Submitted for approval</span>
                  <span className="text-xs text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">
                    v{event.submission.version}
                  </span>
                </div>
                <p className="text-xs text-indigo-600 mb-2">
                  {event.date.toLocaleString()}
                </p>

                {event.submission.description && (
                  <div className="bg-white rounded-lg p-3 border border-indigo-100 mb-2">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{event.submission.description}</p>
                  </div>
                )}

                {event.submission.submission_files?.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-indigo-600 font-medium">Attached files:</p>
                    {event.submission.submission_files.map((file) => (
                      <a
                        key={file.id}
                        href={getFileUrl(file.file_path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-xs text-slate-600 bg-white p-2 rounded border border-indigo-100 hover:bg-indigo-50 transition-colors"
                      >
                        <svg className="w-3 h-3 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        {file.file_name}
                        <svg className="w-3 h-3 text-slate-400 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                )}
              </div>
            </div>
          )}

          {event.type === 'response' && event.response && (
            <div className="flex gap-3">
              {/* Icon */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${
                  event.response.status === 'approved' ? 'bg-emerald-100' : 'bg-rose-100'
                }`}
              >
                {event.response.status === 'approved' ? (
                  <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                )}
              </div>

              {/* Content */}
              <div
                className={`flex-1 rounded-xl p-4 border ${
                  event.response.status === 'approved'
                    ? 'bg-emerald-50 border-emerald-100'
                    : 'bg-rose-50 border-rose-100'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`font-medium ${
                      event.response.status === 'approved' ? 'text-emerald-900' : 'text-rose-900'
                    }`}
                  >
                    {event.response.status === 'approved' ? 'Approved' : 'Changes Requested'}
                  </span>
                  <StatusBadge status={event.response.status} />
                </div>
                <p
                  className={`text-xs mb-2 ${
                    event.response.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  by {event.response.responder_name} • {event.date.toLocaleString()}
                </p>

                {event.response.feedback && (
                  <div
                    className={`rounded-lg p-3 border ${
                      event.response.status === 'approved'
                        ? 'bg-white border-emerald-100'
                        : 'bg-white border-rose-100'
                    }`}
                  >
                    <p className="text-sm text-slate-700">{event.response.feedback}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
