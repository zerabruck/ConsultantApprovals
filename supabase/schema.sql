-- ConsultantApprovals Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Projects table (container for approval steps)
create table projects (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  client_name text not null,
  client_email text not null,
  consultant_id uuid references auth.users(id) on delete cascade,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Approval Steps table (stages within a project)
create table approval_steps (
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

-- Step Responses table (audit trail)
create table step_responses (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  status text not null check (status in ('approved', 'changes_requested')),
  feedback text,
  responder_name text not null,
  responded_at timestamp with time zone default now()
);

-- Files attached to steps
create table step_files (
  id uuid default uuid_generate_v4() primary key,
  step_id uuid references approval_steps(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_type text,
  file_size integer,
  uploaded_at timestamp with time zone default now()
);

-- Row Level Security
alter table projects enable row level security;
alter table approval_steps enable row level security;
alter table step_responses enable row level security;
alter table step_files enable row level security;

-- Projects policies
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

-- Responses policies
create policy "Anyone can create responses"
  on step_responses for insert
  with check (true);

create policy "Anyone can view responses"
  on step_responses for select
  using (true);

-- Files policies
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

-- Storage bucket for files
insert into storage.buckets (id, name, public) values ('step-files', 'step-files', true);

create policy "Anyone can view files"
  on storage.objects for select
  using (bucket_id = 'step-files');

create policy "Authenticated users can upload files"
  on storage.objects for insert
  with check (bucket_id = 'step-files' and auth.role() = 'authenticated');

create policy "Authenticated users can delete files"
  on storage.objects for delete
  using (bucket_id = 'step-files' and auth.role() = 'authenticated');

-- Function to update updated_at timestamp
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_projects_updated_at
  before update on projects
  for each row execute function update_updated_at();

create trigger update_approval_steps_updated_at
  before update on approval_steps
  for each row execute function update_updated_at();
