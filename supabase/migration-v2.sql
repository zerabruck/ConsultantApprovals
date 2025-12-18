-- Migration v2: Add submission tracking
-- Run this after the initial migration

-- Add submission history table to track what was sent for approval
create table if not exists step_submissions (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  description text,
  submitted_at timestamp with time zone default now(),
  version integer not null default 1
);

-- Table to link files to specific submissions
create table if not exists submission_files (
  id uuid default uuid_generate_v4() primary key,
  submission_id uuid references step_submissions(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_type text,
  file_size integer
);

-- Add submission_id to step_responses to link response to what was submitted
alter table step_responses 
add column if not exists submission_id uuid references step_submissions(id);

-- Enable RLS
alter table step_submissions enable row level security;
alter table submission_files enable row level security;

-- Policies for submissions
drop policy if exists "Consultants can manage submissions" on step_submissions;
drop policy if exists "Public can view submissions" on step_submissions;

create policy "Consultants can manage submissions"
  on step_submissions for all
  using (
    exists (
      select 1 from approval_steps
      join projects on projects.id = approval_steps.project_id
      where approval_steps.id = step_submissions.step_id
      and projects.consultant_id = auth.uid()
    )
  );

create policy "Public can view submissions"
  on step_submissions for select
  using (true);

-- Policies for submission files
drop policy if exists "Consultants can manage submission files" on submission_files;
drop policy if exists "Public can view submission files" on submission_files;

create policy "Consultants can manage submission files"
  on submission_files for all
  using (
    exists (
      select 1 from step_submissions
      join approval_steps on approval_steps.id = step_submissions.step_id
      join projects on projects.id = approval_steps.project_id
      where step_submissions.id = submission_files.submission_id
      and projects.consultant_id = auth.uid()
    )
  );

create policy "Public can view submission files"
  on submission_files for select
  using (true);
