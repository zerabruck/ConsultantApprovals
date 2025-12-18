# ConsultantApprovals

A platform for consultants to request and record client approvals throughout a project, without requiring clients to create accounts.

## Live Demo

[Your Vercel URL here]

## What I Built

I focused on the **complete approval workflow** with projects and sequential steps:

1. **Consultant Authentication** - Sign up/login to manage projects
2. **Projects** - Container for organizing approval steps per client
3. **Sequential Steps** - Multiple approval stages within a project (e.g., concept → floor plan → materials → final)
4. **File Uploads** - Attach PDFs, images, documents to each step
5. **Public Approval Links** - Shareable links that clients can use without signing up
6. **Approve/Request Changes Flow** - Clients can approve or request revisions
7. **Re-request After Rejection** - Consultants can update and re-submit rejected steps
8. **Audit Trail** - Full history of all responses on each step

### Flow

1. Consultant creates a **Project** (e.g., "Smith Residence Design")
2. Adds **Steps** to the project (e.g., "Floor Plan v1", "Materials Selection")
3. Each step can have **files attached** (PDFs, images, etc.)
4. Consultant shares the **approval link** with the client
5. Client reviews and either **approves** or **requests changes**
6. If changes requested, consultant **updates the step** and re-requests approval
7. Once approved, move to the next step

## What I Left Out

- **Email notifications** - Would integrate with Resend/SendGrid
- **Step reordering** - Drag-and-drop to reorder steps
- **Project templates** - Pre-built step sequences for common project types
- **Comments/discussion** - Back-and-forth before final decision
- **File versioning** - Track file changes across re-submissions

## What I'd Do Next

1. **Email notifications** - Notify clients when steps are ready, consultants when responses come in
2. **Step dependencies** - Lock future steps until previous ones are approved
3. **Project templates** - Save common approval sequences
4. **Rich text descriptions** - Markdown support
5. **File preview** - In-app preview for PDFs and images

## Tech Stack

- **Frontend**: Next.js 15 (App Router)
- **Backend/DB**: Supabase (Auth + PostgreSQL + Storage)
- **Hosting**: Vercel
- **Styling**: Tailwind CSS

## Setup

### 1. Clone and install

```bash
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Run the schema in `supabase/schema.sql` in the SQL Editor
3. Copy your project URL and anon key

### 3. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run locally

```bash
npm run dev
```

### 5. Deploy to Vercel

```bash
vercel
```

Add the same environment variables in Vercel project settings.

## Database Schema

- `projects` - Client projects with name and contact info
- `approval_steps` - Sequential approval stages within a project
- `step_responses` - Audit trail of all approve/reject decisions
- `step_files` - File attachments for each step

Row Level Security ensures consultants only see their own projects, while public tokens allow client access to specific steps.
