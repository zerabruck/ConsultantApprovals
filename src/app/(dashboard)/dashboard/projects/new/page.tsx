'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export default function NewProjectPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in')
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('projects')
      .insert({
        name: formData.get('name'),
        client_name: formData.get('client_name'),
        client_email: formData.get('client_email'),
        consultant_id: user.id,
      })
      .select()
      .single()

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push(`/dashboard/projects/${data.id}`)
      router.refresh()
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-slate-900">New Project</h1>
          <p className="text-slate-600">Create a project to organize approval steps</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input id="name" name="name" label="Project Name" placeholder="e.g., Smith Residence Design" required />
            <div className="border-t border-slate-200 pt-4 mt-4">
              <h3 className="font-medium text-slate-900 mb-3">Client Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <Input id="client_name" name="client_name" label="Client Name" placeholder="John Smith" required />
                <Input
                  id="client_email"
                  name="client_email"
                  type="email"
                  label="Client Email"
                  placeholder="john@example.com"
                  required
                />
              </div>
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Project'}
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
