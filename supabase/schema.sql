-- ConsultantApprovals Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Projects table (container for approval steps)
create table if not exists projects (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  client_name text not null,
  client_email text not null,
  consultant_id uuid references auth.users(id) on delete cascade,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Approval Steps table (stages within a project)
create table if not exists approval_steps (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references projects(id) on delete cascade,
  title text not null,
  description text,
  step_order integer not null,
  status text default 'pending' check (status in ('pending', 'approved', 'changes_requested')),
  public_token uuid default uuid_generate_v4() unique not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Step Submissions table (versioned snapshots of what was submitted)
create table if not exists step_submissions (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  description text,
  submitted_at timestamp with time zone default now(),
  version integer not null default 1
);

-- Step Responses table (client responses linked to submissions)
create table if not exists step_responses (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  submission_id uuid references step_submissions(id),
  status text not null check (status in ('approved', 'changes_requested')),
  feedback text,
  responder_name text not null,
  responded_at timestamp with time zone default now()
);

-- Files attached to steps (current files)
create table if not exists step_files (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_type text,
  file_size integer,
  uploaded_at timestamp with time zone default now()
);

-- Files linked to specific submissions (for history)
create table if not exists submission_files (
  id uuid default uuid_generate_v4() primary key,
  submission_id uuid references step_submissions(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_type text,
  file_size integer
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

alter table projects enable row level security;
alter table approval_steps enable row level security;
alter table step_submissions enable row level security;
alter table step_responses enable row level security;
alter table step_files enable row level security;
alter table submission_files enable row level security;

-- Projects policies
drop policy if exists "Consultants can view own projects" on projects;
drop policy if exists "Consultants can create projects" on projects;
drop policy if exists "Consultants can update own projects" on projects;
drop policy if exists "Consultants can delete own projects" on projects;

create policy "Consultants can view own projects"
  on projects for select
  using (auth.uid() = consultant_id);

create policy "Consultants can create projects"
  on projects for insert
  with check (auth.uid() = consultant_id);

create policy "Consultants can update own projects"
  on projects for update
  using (auth.uid() = consultant_id);

create policy "Consultants can delete own projects"
  on projects for delete
  using (auth.uid() = consultant_id);

-- Steps policies
drop policy if exists "Consultants can manage steps" on approval_steps;
drop policy if exists "Public can view steps by token" on approval_steps;
drop policy if exists "Public can update steps by token" on approval_steps;

create policy "Consultants can manage steps"
  on approval_steps for all
  using (
    exists (
      select 1 from projects
      where projects.id = approval_steps.project_id
      and projects.consultant_id = auth.uid()
    )
  );

create policy "Public can view steps by token"
  on approval_steps for select
  using (true);

create policy "Public can update steps by token"
  on approval_steps for update
  using (true);

-- Submissions policies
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

-- Responses policies
drop policy if exists "Anyone can create responses" on step_responses;
drop policy if exists "Anyone can view responses" on step_responses;

create policy "Anyone can create responses"
  on step_responses for insert
  with check (true);

create policy "Anyone can view responses"
  on step_responses for select
  using (true);

-- Step Files policies
drop policy if exists "Consultants can manage files" on step_files;
drop policy if exists "Public can view files" on step_files;

create policy "Consultants can manage files"
  on step_files for all
  using (
    exists (
      select 1 from approval_steps
      join projects on projects.id = approval_steps.project_id
      where approval_steps.id = step_files.step_id
      and projects.consultant_id = auth.uid()
    )
  );

create policy "Public can view files"
  on step_files for select
  using (true);

-- Submission Files policies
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

-- ============================================
-- STORAGE
-- ============================================

-- Storage bucket for files (only create if not exists)
insert into storage.buckets (id, name, public)
values ('step-files', 'step-files', true)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "Anyone can view step files" on storage.objects;
drop policy if exists "Authenticated users can upload step files" on storage.objects;
drop policy if exists "Authenticated users can delete step files" on storage.objects;

create policy "Anyone can view step files"
  on storage.objects for select
  using (bucket_id = 'step-files');

create policy "Authenticated users can upload step files"
  on storage.objects for insert
  with check (bucket_id = 'step-files' and auth.role() = 'authenticated');

create policy "Authenticated users can delete step files"
  on storage.objects for delete
  using (bucket_id = 'step-files' and auth.role() = 'authenticated');

-- ============================================
-- TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers (drop first to avoid duplicates)
drop trigger if exists update_projects_updated_at on projects;
drop trigger if exists update_approval_steps_updated_at on approval_steps;

create trigger update_projects_updated_at
  before update on projects
  for each row execute function update_updated_at();

create trigger update_approval_steps_updated_at
  before update on approval_steps
  for each row execute function update_updated_at();
