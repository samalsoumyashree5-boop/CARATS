# CARATS — Personal AI Operations Manager

> **"One intelligent workspace. Your entire life, under control."**

CARATS is a full-stack SaaS personal AI operations platform built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Storage)**, **Google Gemini API**, **Recharts**, and **Framer Motion**.

---

## Core Capabilities

- **Intelligent Overview Dashboard**: Personalized greeting, live **AI Daily Briefing** grounded in real user data, today's tasks, overdue & upcoming deadlines, calendar events, active projects, weekly productivity score, and notifications.
- **AI Personal Operations Assistant**: Conversational Gemini command center equipped with structured function declarations (`create_task`, `update_task`, `delete_task`, `create_event`, `create_project`, `generate_daily_plan`, `summarize_document`, `create_note`, plus read tools). State-changing actions are **approval-gated** with **Confirm / Edit / Cancel** controls before touching the database.
- **Smart Task Management**: Kanban drag-and-drop (`@dnd-kit`), List view, and deadline Calendar view; priority/status filters, search, sorting, subtasks, and Gemini auto-categorization & subtask breakdown.
- **Smart Calendar**: Monthly, Weekly, and Daily time-blocking views, task deadlines overlay, automatic overlap conflict detection, reminders, and AI conflict-free time-slot recommendation.
- **Project Management**: Multi-project tracking, milestones, linked task counts, overdue risk flagging, and AI project breakdown & progress synthesis.
- **Smart Notes & Knowledge Base**: Folder organization, tags, pinning, AI note summarization, task extraction, semantic related-note linking, and Knowledge Base Q&A.
- **Document Intelligence**: Private PDF & TXT upload to Supabase Storage, server-side PDF text extraction (`unpdf`), AI executive summaries, key insights, deadline extraction, and grounded document Q&A.
- **Productivity Analytics**: Interactive Recharts dashboards backed by live PostgreSQL aggregations.
- **Smart Automations**: Morning briefings, deadline alerts, overdue escalations, weekly digests, and workload balance checks triggered via Vercel Cron (`/api/cron/automations`) or Supabase `pg_cron`.

---

## Folder Structure

```text
app/
  page.tsx                  # Public CARATS landing page
  privacy/ terms/           # Legal pages for Google OAuth consent screen
  login/ signup/            # Email & Google OAuth authentication
  forgot-password/ reset-password/
  auth/callback/            # Supabase PKCE auth callback
  dashboard/                # Protected App Router workspace
    page.tsx                # Overview + Quick Add + AI Daily Briefing
    tasks/                  # Board, List & Calendar Tasks (All / Today / Upcoming / Completed)
    assistant/              # Workspace-aware AI Assistant
    calendar/               # Smart Calendar & Conflict Detection
    projects/               # Projects & Milestones
    notes/                  # Smart Notes & Knowledge Base
    documents/              # PDF/TXT Document Intelligence
    analytics/              # Recharts Productivity Analytics
    automations/            # Automated Schedules & Cron
    profile/                # User profile & workspace identity
    settings/               # Profile, Appearance (Light Luxury / Black Cherry Dark) & Diagnostics
  api/                      # Server-side validated REST & AI API routes
components/                 # Modular UI & domain components
lib/
  ai/                       # Gemini client (3.8 Flash + 3.5 Flash-Lite fallback), tools, action parser
  supabase/                 # SSR, browser, admin clients & auth helpers
  validations/              # Zod v4 schemas
  automations/              # Shared automation execution engine
supabase/migrations/        # PostgreSQL schema, RLS, triggers, storage, OAuth & luxury theme SQL
```

---

## Local Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and supply your credentials:

```bash
cp .env.example .env.local
```

Required variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-google-gemini-api-key
```

Recommended for Gemini fallback & scheduled automations:

```env
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
CRON_SECRET=your-random-cron-secret
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Note:** `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET` are strictly server-side and never exposed to browser bundles.

### 3. Provision Supabase Database & Storage

Open your Supabase project's **SQL Editor** and execute the migration files in order:

1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — Creates all 11 tables (`profiles`, `projects`, `tasks`, `events`, `notes`, `documents`, `conversations`, `messages`, `automations`, `notifications`, `user_preferences`), indexes, `updated_at` triggers, Row Level Security (RLS) policies, and new-user provisioning trigger.
2. [`supabase/migrations/002_storage_and_cron.sql`](supabase/migrations/002_storage_and_cron.sql) — Creates the private `documents` Storage bucket with per-user folder RLS policies and includes an optional `pg_cron` snippet.
3. [`supabase/migrations/003_oauth_profile_and_idempotency.sql`](supabase/migrations/003_oauth_profile_and_idempotency.sql) — Ensures idempotent workspace/automation provisioning and Google OAuth avatar/name metadata support.
4. [`supabase/migrations/004_luxury_theme_and_urgent_priority.sql`](supabase/migrations/004_luxury_theme_and_urgent_priority.sql) — Expands `user_preferences.theme` (default `'light'`) and `tasks.priority` (`'urgent'`) constraints for Light Luxury / Black Cherry Dark mode and Urgent priority support.

In Supabase **Authentication -> URL Configuration**, add:
- Site URL: `https://your-domain.vercel.app` (and `http://localhost:3000` for local dev)
- Redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `https://your-domain.vercel.app/auth/callback`

To enable **Continue with Google** with clean **CARATS** branding:
1. In **Google Cloud Console -> Google Auth Platform -> Branding / OAuth Consent Screen**:
   - **App name**: `CARATS`
   - **Application home page**: `https://your-domain.vercel.app`
   - **Application privacy policy link**: `https://your-domain.vercel.app/privacy`
   - **Application terms of service link**: `https://your-domain.vercel.app/terms`
   - **App logo**: Upload [`public/carats-icon.svg`](public/carats-icon.svg) (or a square PNG export of the CARATS Deep Wine gemstone emblem).
2. Create a Web OAuth 2.0 Client ID and add `https://<your-project-ref>.supabase.co/auth/v1/callback` as an Authorized Redirect URI (note: showing `<project-ref>.supabase.co` on the Google prompt when Supabase brokers Google OAuth on the default Supabase URL is normal unless you configure a Supabase Custom Domain).
3. In Supabase **Authentication -> Providers -> Google**, enable Google and paste your Google Client ID and Client Secret.

### 4. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

---

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Deploying to Vercel via GitHub

1. Push this repository to a GitHub repository.
2. Import the repository in **Vercel** (`Add New -> Project`).
3. Add the environment variables from `.env.example` in **Vercel Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (`gemini-3.8-flash`)
   - `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`)
   - `CRON_SECRET`
   - `NEXT_PUBLIC_APP_URL` (your `https://...vercel.app` domain)
4. Deploy. Vercel automatically detects `vercel.json` and registers the hourly cron job hitting `/api/cron/automations`.
5. Add `https://<your-vercel-domain>/auth/callback` to Supabase Auth Redirect URLs.
