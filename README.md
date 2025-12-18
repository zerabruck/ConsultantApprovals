# ConsultantApprovals

A platform for consultants to request and record client approvals throughout a project, without requiring clients to create accounts.

## Live Demo

[https://consultant-approvals-iota.vercel.app/]

## What I Built

A complete approval workflow with projects, sequential steps, file uploads, and full audit trail:

1. **Consultant Authentication** - Sign up/login to manage projects
2. **Projects** - Container for organizing approval steps per client
3. **Sequential Steps** - Multiple approval stages within a project (e.g., concept → floor plan → materials → final)
4. **File Uploads** - Attach PDFs, images, documents to each step via Supabase Storage
5. **Public Approval Links** - Shareable links that clients can use without signing up
6. **Approve/Request Changes Flow** - Clients can approve or request revisions with feedback
7. **Re-submit After Rejection** - Consultants can update description, add files, and re-request approval
8. **Version Tracking** - Each submission is versioned (v1, v2, v3...)
9. **Activity Timeline** - Full chronological history showing:
   - What the consultant submitted (description + files)
   - Client responses (approved/rejected with feedback)
   - Which version was accepted/rejected

### Flow

1. Consultant creates a **Project** (e.g., "Smith Residence Design")
2. Adds **Steps** to the project with description and files
3. Each submission creates a **versioned snapshot** for audit trail
4. Consultant shares the **approval link** with the client
5. Client sees **only the latest submission** at the top, with history below
6. Client reviews and either **approves** or **requests changes** with feedback
7. If rejected, consultant **updates and re-submits** (creates new version)
8. Full timeline shows exactly what was submitted and how client responded

## What I Left Out

- **Email notifications** - Would integrate with Resend/SendGrid to notify clients of new requests and consultants of responses
- **Step reordering** - Drag-and-drop to reorder steps within a project
- **Step dependencies/locking** - Automatically lock future steps until previous ones are approved
- **Delete/archive projects** - Ability to remove or archive completed projects
- **Client comments before decision** - Allow back-and-forth discussion before final approve/reject
- **Bulk file operations** - Delete or replace existing files when re-submitting

## What I'd Do Next

1. **Email notifications** - Critical for real-world use; notify on new requests and responses
2. **File preview** - In-app preview for PDFs and images instead of opening in new tab
3. **Project templates** - Save common step sequences (e.g., "Architecture Review" template with predefined steps)
4. **Dashboard analytics** - Stats on approval rates, average time to approval, etc.
5. **Mobile optimization** - Better responsive design for reviewing on phones
6. **Expiring links** - Optional expiration dates on approval links for security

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
2. Run `supabase/schema.sql` in the SQL Editor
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

Add the same environment variables in Vercel project settings. Update `NEXT_PUBLIC_APP_URL` to your Vercel URL.

## Database Schema

- `projects` - Client projects with name and contact info
- `approval_steps` - Sequential approval stages within a project
- `step_submissions` - Versioned snapshots of what was submitted (description + files)
- `step_responses` - Client responses linked to specific submissions
- `step_files` - Current files attached to steps
- `submission_files` - Files linked to specific submission versions (for history)

Row Level Security ensures consultants only see their own projects, while public tokens allow client access to specific steps.
