export type ApprovalStatus = 'pending' | 'approved' | 'changes_requested'

export interface Project {
  id: string
  name: string
  client_name: string
  client_email: string
  consultant_id: string
  created_at: string
  updated_at: string
}

export interface ApprovalStep {
  id: string
  project_id: string
  title: string
  description: string | null
  step_order: number
  status: ApprovalStatus
  public_token: string
  created_at: string
  updated_at: string
}

export interface StepSubmission {
  id: string
  step_id: string
  description: string | null
  submitted_at: string
  version: number
}

export interface SubmissionFile {
  id: string
  submission_id: string
  file_name: string
  file_path: string
  file_type: string | null
  file_size: number | null
}

export interface StepResponse {
  id: string
  step_id: string
  submission_id: string | null
  status: 'approved' | 'changes_requested'
  feedback: string | null
  responder_name: string
  responded_at: string
}

export interface StepFile {
  id: string
  step_id: string
  file_name: string
  file_path: string
  file_type: string | null
  file_size: number | null
  uploaded_at: string
}

// Extended types with relations
export interface ProjectWithSteps extends Project {
  approval_steps: ApprovalStep[]
}

export interface StepWithFiles extends ApprovalStep {
  step_files: StepFile[]
  step_responses: StepResponse[]
}

export interface SubmissionWithFiles extends StepSubmission {
  submission_files: SubmissionFile[]
}

export interface StepResponseWithSubmission extends StepResponse {
  step_submissions: SubmissionWithFiles | null
}
