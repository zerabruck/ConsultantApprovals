import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/badge'
import { Project, ApprovalStep } from '@/lib/types'

interface ProjectWithSteps extends Project {
  approval_steps: ApprovalStep[]
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: project } = await supabase
    .from('projects')
    .select('*, approval_steps(*)')
    .eq('id', id)
    .single()

  if (!project) {
    notFound()
  }

  const projectData = project as ProjectWithSteps
  const steps = projectData.approval_steps.sort((a, b) => a.step_order - b.step_order)

  // Find current step (first non-approved step)
  const currentStepIndex = steps.findIndex((s) => s.status !== 'approved')
  const allApproved = currentStepIndex === -1 && steps.length > 0

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <Link href="/dashboard" className="text-sm text-indigo-600 hover:underline mb-2 inline-block">
            ← Back to Projects
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{projectData.name}</h1>
          <p className="text-slate-600">
            Client: {projectData.client_name} ({projectData.client_email})
          </p>
        </div>
        <Link href={`/dashboard/projects/${id}/steps/new`}>
          <Button>Add Step</Button>
        </Link>
      </div>

      {allApproved && (
        <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50/50 to-green-50/50">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-emerald-800">Project Complete!</p>
              <p className="text-sm text-emerald-600">All steps have been approved</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900">Approval Steps</h2>
          <p className="text-sm text-slate-600">Steps are completed in order. Each step must be approved before the next.</p>
        </CardHeader>
        <CardContent>
          {steps.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500 mb-4">No steps yet</p>
              <Link href={`/dashboard/projects/${id}/steps/new`}>
                <Button>Add your first step</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {steps.map((step, index) => {
                const isCurrentStep = index === currentStepIndex
                const isPastStep = currentStepIndex === -1 || index < currentStepIndex
                const isFutureStep = currentStepIndex !== -1 && index > currentStepIndex

                return (
                  <Link key={step.id} href={`/dashboard/projects/${id}/steps/${step.id}`}>
                    <div
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                        isCurrentStep
                          ? 'border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50'
                          : isPastStep
                            ? 'border-slate-200 bg-white hover:border-slate-300'
                            : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          step.status === 'approved'
                            ? 'bg-emerald-500 text-white'
                            : step.status === 'changes_requested'
                              ? 'bg-rose-500 text-white'
                              : isCurrentStep
                                ? 'bg-indigo-500 text-white'
                                : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {step.status === 'approved' ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          index + 1
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-medium ${isFutureStep ? 'text-slate-400' : 'text-slate-900'}`}>
                          {step.title}
                        </h3>
                        {step.description && (
                          <p className={`text-sm ${isFutureStep ? 'text-slate-300' : 'text-slate-500'} line-clamp-1`}>
                            {step.description}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={step.status} />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
