import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Project, ApprovalStep } from '@/lib/types'

interface ProjectWithSteps extends Project {
  approval_steps: ApprovalStep[]
}

function getProjectStatus(steps: ApprovalStep[]) {
  if (steps.length === 0) return { label: 'No steps', color: 'bg-slate-100 text-slate-600' }
  const approved = steps.filter((s) => s.status === 'approved').length
  const changesRequested = steps.some((s) => s.status === 'changes_requested')
  if (changesRequested) return { label: 'Changes Requested', color: 'bg-rose-100 text-rose-700' }
  if (approved === steps.length) return { label: 'Completed', color: 'bg-emerald-100 text-emerald-700' }
  return { label: `${approved}/${steps.length} approved`, color: 'bg-amber-100 text-amber-700' }
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: projects } = await supabase
    .from('projects')
    .select('*, approval_steps(*)')
    .order('created_at', { ascending: false })

  const projectList = (projects || []) as ProjectWithSteps[]

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="text-slate-600">Manage your client projects and approval steps</p>
        </div>
        <Link href="/dashboard/projects/new">
          <Button>New Project</Button>
        </Link>
      </div>

      {projectList.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/20">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <p className="text-slate-600 mb-4">No projects yet</p>
            <Link href="/dashboard/projects/new">
              <Button>Create your first project</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projectList.map((project) => {
            const status = getProjectStatus(project.approval_steps)
            return (
              <Link key={project.id} href={`/dashboard/projects/${project.id}`}>
                <Card className="hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer">
                  <CardContent className="py-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-slate-900">{project.name}</h3>
                        <p className="text-sm text-slate-500 mt-1">
                          Client: {project.client_name} ({project.client_email})
                        </p>
                        <p className="text-sm text-slate-400 mt-1">
                          {project.approval_steps.length} step{project.approval_steps.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                          {status.label}
                        </span>
                        <p className="text-xs text-slate-500 mt-2">
                          {new Date(project.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
