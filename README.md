# Kaliachak Abasik Mission — Smart School Portal

A premium, production-ready **School Management + Student Learning Management System** for **Kaliachak Abasik Mission, Kaliachak, West Bengal, India**.

Built with an Apple-inspired glassmorphism design system, the portal serves three roles (Admin, Teacher, Student) with full attendance, quiz, exam, result, syllabus, timetable, notice, notification, and reporting modules — plus a pluggable face-recognition attendance architecture.

> **Live demo (sandbox):** open the preview link in your browser.
> **Test credentials:** see [Demo Accounts](#demo-accounts) below.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York) + custom glassmorphism |
| Icons | lucide-react |
| Animations | framer-motion |
| Charts | recharts |
| Backend | Next.js API routes (server-side) |
| Database | Prisma ORM + SQLite (development) — schema is PostgreSQL-compatible for one-command migration to Supabase |
| Auth | bcryptjs + JWT (httpOnly cookies) — drop-in compatible with Supabase Auth |
| File storage | Local filesystem in dev (drop-in for Supabase Storage) |
| Face recognition | Pluggable `FaceRecognitionService` (mock / external / self-hosted) |

The sandbox preview only exposes the `/` route; the application runs as a single-page app with client-side view switching and role-based dashboards. All API routes live under `/api/*`.

---

## 2. Project Structure

```
src/
├── app/
│   ├── api/                  # Server-side API routes
│   │   ├── auth/             # login, logout, me, forgot, reset
│   │   ├── students/         # student CRUD
│   │   ├── teachers/         # teacher CRUD
│   │   ├── classes/          # class list
│   │   ├── subjects/         # subject list
│   │   ├── sessions/         # academic sessions
│   │   ├── attendance/       # manual + photo + camera (AI)
│   │   ├── face/             # face enrollment
│   │   ├── quizzes/          # quiz CRUD + attempt (with timer)
│   │   ├── exams/            # exam CRUD + publish
│   │   ├── marks/            # marks entry + bulk + auto-compute
│   │   ├── results/          # result engine + publish
│   │   ├── syllabus/         # syllabus + chapter progress
│   │   ├── timetable/        # class timetable
│   │   ├── notices/          # notices + audience targeting
│   │   ├── notifications/    # user notifications
│   │   ├── settings/         # admin school settings + grading rules
│   │   ├── reports/          # attendance / performance / syllabus / ranking / quiz analytics
│   │   ├── audit/            # audit log
│   │   ├── answer-sheets/    # upload + review + marks
│   │   ├── dashboard/        # role-specific dashboard aggregations
│   │   ├── profile/          # profile update
│   │   └── upload/           # file upload (Supabase-compatible)
│   ├── uploads/[bucket]/[file]/route.ts   # static file serving
│   ├── globals.css           # glassmorphism design system
│   ├── layout.tsx            # SEO metadata + theme provider
│   └── page.tsx              # SPA root (landing + login + role dashboards)
├── components/
│   ├── kam/                  # KAM-specific components
│   │   ├── landing.tsx       # public landing page
│   │   ├── login-dialog.tsx  # role-based login modal
│   │   ├── dashboard-shell.tsx
│   │   ├── primitives.tsx    # GlassCard, StatCard, EmptyState, etc.
│   │   ├── theme-toggle.tsx
│   │   ├── admin-app.tsx     # admin app router
│   │   ├── teacher-app.tsx   # teacher app router
│   │   ├── student-app.tsx   # student app router
│   │   └── modules/          # all dashboard modules (34 files)
│   ├── theme-provider.tsx
│   └── ui/                   # shadcn/ui (48 components)
├── hooks/
│   ├── use-api.ts            # fetch wrapper + useApi hook
│   └── use-auth.tsx          # auth context + provider
├── lib/
│   ├── auth.ts               # bcrypt + JWT + session cookies + requireRole
│   ├── branding.ts           # centralized school branding
│   ├── db.ts                 # Prisma client singleton
│   ├── settings.ts           # settings + audit + notifications helpers
│   └── utils.ts
├── services/
│   └── face-recognition.ts   # pluggable FaceRecognitionService
└── types/
    └── index.ts              # shared domain types + grade rules

prisma/
└── schema.prisma             # 30+ models with relations + indexes

scripts/
└── seed.ts                   # demo data seeding
```

---

## 3. Setup Instructions

### Prerequisites
- Node.js 18+ or Bun
- (Optional) Supabase project for production

### Install & Run

```bash
# Install dependencies
bun install   # or npm install

# Configure environment from the safe template
cp .env.example .env.local
# Edit .env.local with your real secrets

# Initialize database
bun run db:push
bun run db:generate

# Seed demo data (creates admin, teacher, student accounts + classes, quizzes, exams, etc.)
bun run db:seed

# Start dev server
bun run dev
# → http://localhost:3000
```

### Production Build

```bash
bun run build
bun run start
```

---

## 4. Environment Variables

Create `.env.local` from `.env.example` and set the values for your environment. Never commit `.env` or `.env.local` to Git.

```bash
# Database (SQLite for dev, switch to PostgreSQL/Supabase for prod)
DATABASE_URL=file:./db/custom.db
# Production Supabase example:
# DATABASE_URL=postgresql://postgres:password@db.xxxx.supabase.co:5432/postgres

# Session secret — CHANGE in production
SESSION_SECRET=your-random-256-bit-secret

# Face recognition provider (mock | external | self-hosted)
FACE_RECOGNITION_PROVIDER=mock
FACE_RECOGNITION_API_URL=
FACE_RECOGNITION_API_KEY=

# Supabase (optional — for production auth/storage)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# School branding (override at deploy time)
NEXT_PUBLIC_SCHOOL_NAME="Kaliachak Abasik Mission"
NEXT_PUBLIC_SCHOOL_TAGLINE="Knowledge • Discipline • Character"
NEXT_PUBLIC_SCHOOL_LOGO_URL=/kam-logo.svg
NEXT_PUBLIC_SCHOOL_FAVICON_URL=/kam-logo.svg
```

> **Security:** `SUPABASE_SERVICE_ROLE_KEY` and `FACE_RECOGNITION_API_KEY` are server-only — never expose them in client code. All API routes use httpOnly cookies for sessions; no credentials are stored in localStorage.

---

## 5. Database Migration Instructions

### Development (default)
The schema is auto-applied to SQLite with:
```bash
bun run db:push
```

### Production — Supabase / PostgreSQL
1. Create a Supabase project at https://supabase.com
2. Grab the connection string from `Settings → Database → Connection string → URI`
3. Update `DATABASE_URL` in `.env.local` or your deployment environment:
   ```
   DATABASE_URL=postgresql://postgres.xxxx:password@aws-0-region.pooler.supabase.com:6543/postgres
   ```
4. Run migrations:
   ```bash
   bun run db:migrate --name init
   bun run db:push
   ```
5. In Supabase, enable Row Level Security on every table and apply policies (see `prisma/schema.prisma` comments for the policy model). The schema already uses per-role access patterns — Supabase RLS policies should mirror the authorization rules enforced in `src/lib/auth.ts` (`requireRole`) and per-route checks.
6. (Optional) Create storage buckets: `avatars`, `student-documents`, `question-papers`, `answer-sheets`, `syllabus-files`, `notice-attachments`, `school-assets`. Update `src/app/api/upload/route.ts` to use Supabase Storage (the implementation hook is documented inline).
7. (Optional) Replace `src/lib/auth.ts` with Supabase Auth — the `Profile` model already maps to `auth.users` via `authUserId`.

---

## 6. Seed Instructions

The seed script (`scripts/seed.ts`) creates:

- **1 Academic session:** 2025-2026 (active)
- **6 Classes:** V, VI, VII, VIII, IX, X (with sections A & B)
- **6 Subjects:** Mathematics, Science, English, Bengali, Social Science, Computer
- **1 Admin, 5 Teachers, ~50 Students**
- **Full timetable** for Class VIII-A (5 days × 6 periods)
- **Syllabus** with 6–8 chapters per subject per class
- **30 days of attendance** records for Class VIII-A
- **2 Quizzes** (Algebra Basics + English Grammar) with questions
- **1 Exam** (Half-Yearly 2025) with marks + computed result
- **3 Notices** (Sports Day, Result Published, Winter Break)
- **Notifications** for the demo student
- **Default settings:** grading rules, attendance threshold, AI attendance disabled

Run:
```bash
bun run db:seed
```

---

## 7. Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@kaliachakmission.edu.in` | `admin123` |
| Teacher | `rina.k@kaliachakmission.edu.in` | `teacher123` |
| Teacher | `pradip.m@kaliachakmission.edu.in` | `teacher123` |
| Student | `student@kaliachakmission.edu.in` | `student123` |

The login dialog pre-fills demo credentials for each role — just click the role tab and Sign In.

---

## 8. Features Completed

### Authentication & Authorization
- ✅ Role-based login (Student / Teacher / Admin) with JWT httpOnly cookies
- ✅ Forgot-password + password reset flow
- ✅ Server-side `requireRole()` enforcement on every API route
- ✅ Session persistence + auto-refresh on reload
- ✅ Audit logging for all sensitive actions

### Admin Portal
- ✅ Overview dashboard with stats, attendance trend chart, class performance chart, recent activity
- ✅ Students management (create new with full enrollment flow)
- ✅ Teachers management
- ✅ Classes, Sections, Subjects, Academic Sessions
- ✅ Attendance reports with low-attendance alerts
- ✅ Exams (create + publish)
- ✅ Results (publish/unpublish with student notifications)
- ✅ Quizzes (publish/delete)
- ✅ Syllabus progress (school-wide)
- ✅ Notices (with audience targeting + pinning)
- ✅ Reports (attendance / performance / syllabus / ranking / quiz-analytics) with CSV export
- ✅ Audit log viewer (filter by action / entity / actor)
- ✅ Settings (school identity, attendance threshold, AI attendance toggle, grading rules editor, notification toggles)

### Teacher Portal
- ✅ Overview dashboard with assignments, today's timetable, recent quizzes
- ✅ Attendance — three modes:
  - **Manual:** select class → date → mark present/absent/late per student
  - **Photo:** upload classroom photo → AI detects faces → matches against enrolled students → teacher confirms before saving
  - **Camera:** live camera capture → AI processes frame → teacher confirms
  - Confidence scores shown; AI predictions are advisory only
- ✅ Students (filter by class / section / search)
- ✅ Quizzes (create with MCQ/True-False/Multi-select/Short answer + publish + delete)
- ✅ Question Bank / Quiz Analytics (per-question accuracy)
- ✅ Syllabus (update chapter status: not-started / in-progress / completed)
- ✅ Exams (create + publish)
- ✅ Answer Sheets (upload → review with zoom/page-nav → enter marks + remarks → save draft or submit final)
- ✅ Marks entry (bulk per subject/exam → auto-computes results + ranks)
- ✅ Reports (with CSV export)
- ✅ Notices (create + delete)

### Student Portal
- ✅ Overview dashboard (welcome, attendance %, average marks, quiz average, syllabus %, upcoming quizzes, recent results, today's schedule, notices)
- ✅ Attendance — monthly/weekly/all range with calendar view + subject-wise breakdown
- ✅ Academics (subject-wise + exam-wise marks)
- ✅ Results (with subject-wise breakdown + printable report card via popup)
- ✅ Quizzes (available / upcoming / completed + full quiz-taking UI with timer, question map, auto-submit on timeout)
- ✅ Syllabus (chapter-level progress per subject)
- ✅ Schedule (weekly timetable, today highlighted)
- ✅ Notices (pinned + categorized)
- ✅ Profile (edit name/phone/photo + view academic details)

### Cross-cutting
- ✅ Premium iOS-inspired glassmorphism design with deep navy dark mode
- ✅ Light / Dark / System theme toggle
- ✅ Mobile-first responsive (bottom nav + sidebar drawer + touch-optimized)
- ✅ Notifications dropdown with unread count + mark-read/mark-all-read
- ✅ Attendance threshold alerts (configurable, default 75%)
- ✅ Loading / empty / error states throughout
- ✅ Toast notifications (sonner) for all actions
- ✅ SEO metadata, OpenGraph, Twitter cards, robots, sitemap-ready
- ✅ Accessibility: semantic HTML, keyboard nav, ARIA labels, focus rings
- ✅ Face recognition service abstraction (mock provider default; external API and self-hosted hooks documented)

---

## 9. Integrations Requiring Credentials

| Integration | Required Env Vars | Notes |
|---|---|---|
| **Face Recognition (external API)** | `FACE_RECOGNITION_PROVIDER=external`<br>`FACE_RECOGNITION_API_URL`<br>`FACE_RECOGNITION_API_KEY` | When set, the `FaceRecognitionService` calls your provider's `/detect`, `/match`, and `/enroll` endpoints. Without it, the mock provider returns deterministic demo predictions so the UI flow is fully functional. |
| **Self-hosted face model** | `FACE_RECOGNITION_PROVIDER=self-hosted` | Hook in `src/services/face-recognition.ts` for your local inference server (face-api.js, FastAPI, etc.). |
| **Supabase (production)** | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY`<br>`SUPABASE_SERVICE_ROLE_KEY` | For real-time, RLS-enforced auth/storage. The current code runs without Supabase — see "Database Migration" above. |
| **Email service (password reset)** | (any transactional email provider) | The `/api/auth/forgot` route is structured for email delivery — wire in your provider (Resend, SendGrid, Postmark) inside the route handler. Currently responds with a generic success message to prevent account enumeration. |

---

## 10. Deployment

### Vercel (recommended for Next.js)
1. Push the repo to GitHub
2. Import the project at https://vercel.com/new
3. Add the required environment variables from `.env.example` plus your real secret values
4. Build command: `bun run build` (auto-detected)
5. Start command: `bun run start` (auto-detected)

### Self-hosted (Docker / VPS)
1. Build the standalone server: `bun run build`
2. Run: `bun .next/standalone/server.js`
3. Put behind a reverse proxy (Caddy / nginx) with TLS
4. Persist `/home/z/my-project/db/` and `/home/z/my-project/uploads/` as volumes

### Supabase deployment
1. Create a Supabase project
2. Apply the Prisma migration (see Section 5)
3. Create the storage buckets listed in Section 5
4. Enable RLS and apply policies matching the per-role rules in `src/lib/auth.ts`
5. Update environment variables and redeploy

---

## 11. Security Notes

- **No service-role keys in client code.** All privileged operations run in API routes.
- **httpOnly + SameSite cookies** for sessions — immune to XSS token theft.
- **bcrypt** password hashing with 10 rounds.
- **Production session secret is required.** The local development fallback only exists to keep the existing local development flow working; production will fail fast when `SESSION_SECRET` is missing.
- **Server-side authorization** on every API route via `requireRole()` — frontend route protection is convenience, not security.
- **File upload validation** — type whitelist + 10 MB size limit + sanitized paths.
- **Audit log** captures all sensitive actions with actor, action, entity, metadata, IP, and timestamp.
- **Privacy controls** — AI attendance can be disabled school-wide by admin; face profiles can be deleted by the student.

---

## 12. Testing the Application

### Manual smoke test
1. Visit `/` — landing page renders with all sections.
2. Click "Sign in as Admin" → pre-filled credentials → click Sign In → admin dashboard loads with stats + charts.
3. Navigate through admin modules (Students, Classes, Attendance, Settings, Audit Log).
4. Sign out → sign in as Teacher (rina.k@...) → take attendance, view quizzes, enter marks.
5. Sign out → sign in as Student (student@...) → view dashboard, take quiz, view results, print report card.

### Automated tests
The codebase is structured for easy testing. Recommended test plan:
- Login flow (per role)
- Role-based access control (student cannot reach `/api/students` POST, teacher cannot reach `/api/settings`)
- Attendance creation + retrieval + threshold alerts
- Quiz attempt + auto-submit on timeout + score calculation
- Marks bulk entry + result computation + rank assignment
- Syllabus chapter status update + progress recalculation
- Audit log creation on sensitive actions

---

## 13. Branding Configuration

All school branding is centralized in `src/lib/branding.ts` and overridable via environment variables:

```ts
export const branding = {
  name: "Kaliachak Abasik Mission",
  shortName: "KAM",
  tagline: "Knowledge • Discipline • Character",
  logoUrl: "/kam-logo.svg",
  faviconUrl: "/kam-logo.svg",
  address: "Kaliachak, Malda District, West Bengal 732201, India",
  phone: "+91 00000 00000",
  email: "info@kaliachakmission.edu.in",
  academicSession: "2025-2026",
  establishedYear: 2008,
  attendanceThreshold: 75,
};
```

To upload the real school logo at deploy time:
1. Replace `public/kam-logo.svg` with the real logo file, OR
2. Set `NEXT_PUBLIC_SCHOOL_LOGO_URL` to the URL of your hosted logo.

No code changes required.

---

## 14. License & Acknowledgements

© Kaliachak Abasik Mission. Built as a smart school portal for the Kaliachak community.
