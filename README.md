# CineConnect — Film & Entertainment Talent Marketplace

**Your Talent. Your Opportunity. Your Cinema.**

CineConnect is a full-stack talent marketplace and professional hiring platform exclusively built for the film and entertainment industry. It connects actors, actresses, supporting artists, directors, writers, cinematographers, editors, music directors, choreographers, makeup artists, and technicians with verified film producers, casting directors, OTT production teams, advertising agencies, and independent filmmakers.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, React Router, Lucide Icons, Vite
- **Backend:** Node.js, Express, TypeScript, JWT Authentication, Scrypt Password Hashing, Multer File Uploads
- **Database:** Built-in SQLite (`node:sqlite` -> `backend/data/cineconnect.db`) for zero-config local execution, plus full PostgreSQL / Supabase schema in [`backend/db/postgres_supabase_schema.sql`](backend/db/postgres_supabase_schema.sql)
- **Notifications & Messaging:** Persistent direct messaging, in-app notifications, and role-matched Email (Resend-ready) & Mobile SMS (Twilio-ready) alerts

---

## Quick Start

### Development (API + Frontend)

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
npm run dev
```

- **Web App:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

### Production Build & Unified Server

```bash
npm run build
npm start
```

In production, `backend/dist/server.js` serves both the API (`/api/*`), uploaded media (`/uploads/*`), and the compiled React SPA (`frontend/dist`).

---

## Demo Accounts (Password: `Cinema@123`)

| Role | Email | Notes |
| --- | --- | --- |
| **Talent** | `ananya.sharma@cineconnect.in` | Verified Supporting Artist (Hyderabad, Telugu/Hindi/English) |
| **Recruiter** | `casting@hyderabadstudios.in` | Deccan Horizon Pictures (Verified Production House) |
| **Admin** | `admin@cineconnect.in` | Trust & Safety, Verification & Moderation Console |

---

## Key Features Implemented

### 1. Role-Specific Registration & Dual OTP Verification
- **Dedicated Flows:**
  - **Register as Talent (`/register?role=talent`):** Shows only Talent Registration (Free) across **22 professions**.
  - **Hire Talent (`/register?role=recruiter`):** Shows only Recruiter / Casting Registration across **8 organization types**.
  - **General Join (`/register`):** Lets visitors choose either account type.
- **Registration Fields & Media:**
  - Mandatory **Age** and **Gender** for talent, **Experience in Years & Months** (`0–11` months), **Payment Expected Per Day (₹)**, and mobile input formatted with `+91 `.
  - Optional **Artist Picture** and **Introduction / Showreel Video** upload columns on Talent Registration that immediately reflect on the artist's dashboard and public portfolio.
- **Email & Mobile OTP Verification:**
  - Independent **Send Email OTP** and **Send Mobile OTP** controls (`/api/auth/send-otp`, `/api/auth/verify-otp`) with phone normalization and optional Twilio SMS delivery.

### 2. Talent Portfolios, Privacy & Discovery Search
- **Rich Talent Portfolios (`/talent/:id`):** Profile headshot, multi-photo gallery, introduction video, showreel, acting audition videos, PDF/DOC resume, structured movie/project credits, availability status, expected remuneration, and dynamic profile completion percentage.
- **Contact Privacy Controls:** `public`, `verified_recruiters_only`, `shortlisted_only`, or `hidden`.
- **Recruiter Discovery Search (`/discover`):** Filter in real time by profession, keyword, location, language, gender, age range, total experience (years + months), skills, availability, expected budget, and verification status.

### 3. Registered Productions Directory & Artist-to-Production Contact
- **Productions Directory (`/productions` & `/productions/:id`):** Artists can browse and filter registered production houses, casting directors, OTT teams, and filmmakers, view studio profiles/credits/active castings, see business contact emails (when signed in), and click **Contact Production** to send direct inquiries or open chat threads.
- **Casting Board Integration (`/opportunities`):** Each casting call links to the production's studio profile and provides a **Contact Production** button alongside **Apply Now**.

### 4. Multi-Role Project Requirements & Role-Matched Email/SMS Alerts
- **Multi-Role Project Posting (`PostRequirementModal`):** Productions can post single or multi-role artist requirements per project from Recruiter Studio (`/dashboard`), Casting Calls (`/opportunities`), or Productions (`/productions`), specifying role/profession, **number of artists needed**, **preferred gender**, **age range**, **min experience**, **payment**, **required skills**, and **eligibility notes**.
- **Automatic Role-Matched Notifications:** When a requirement is published (or approved by Admin), CineConnect automatically matches registered artists by `profession`, `specialization`, `skills`, and `preferredGender`, and dispatches:
  1. In-app notification (`notifications`)
  2. Email alert to the artist's registered email (`notification_dispatches`)
  3. Mobile SMS alert to the artist's registered mobile number (`notification_dispatches`)
- **Role Alerts Dashboard Tab:** Artists can view all Email & Mobile SMS casting alerts in the **Role Alerts** tab of their Talent Dashboard (`/dashboard`).

### 5. Hiring Pipeline, Messaging & Admin Console
- **Hiring & Interviews:** Apply with cover notes and audition videos, shortlist candidates, send interview invitations (In-Person Screen Test, Video Audition, Studio Call, Self-Tape), confirm/reschedule attendance, confirm hires, and message directly (`/messages`).
- **Admin Trust & Safety Console (`/admin`):** Verify talent and recruiter profiles, approve/reject job postings, resolve scam/abuse reports, suspend or delete fraudulent accounts, and monitor platform metrics and subscriptions.

### 6. Subscriptions (1-Year Free Plan, Auto-Renew & Cancel Anytime)
- **Plans (`/plans`):**
  - **Basic Talent / Starter:** Free for **1 year** (auto-enrolled on registration, auto-renews yearly, cancel anytime).
  - **Talent Spotlight Pro (₹499/month)** & **Casting & Production Pro (₹1,999/month):** Auto-renew monthly, cancel anytime.
- **Lifecycle Controls:** Toggle **Auto-Renew ON/OFF** (`PATCH /api/subscriptions/auto-renew`), **Cancel Subscription** anytime (`POST /api/subscriptions/cancel`), or switch/upgrade via `POST /api/subscriptions/checkout`.

---

## Environment Variables (`backend/.env`)

```env
PORT=5000
JWT_SECRET=your-secret-key
CLIENT_URL=http://localhost:5173
DATA_DIR=
UPLOADS_DIR=
DATABASE_URL=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
RESEND_API_KEY=
EMAIL_FROM=alerts@cineconnect.in
```

---

## Project Structure

```text
├── backend/
│   ├── db/postgres_supabase_schema.sql   # PostgreSQL / Supabase DDL
│   └── src/
│       ├── constants/taxonomy.ts         # 22 talent roles, 8 recruiter types, categories, plans
│       ├── db/database.ts                # SQLite schema & auto-migrations
│       ├── db/seed.ts                    # Industry demo seed data
│       ├── middleware/upload.ts          # Multer media upload config
│       ├── routes/                       # auth, talent, productions, opportunities, hiring, messages, admin, upload
│       ├── utils/alerts.ts               # Role-matched email & SMS notification dispatcher
│       ├── utils/auth.ts                 # Scrypt hashing, JWT & RBAC middleware
│       ├── utils/profile.ts              # Contact privacy & profile completion helpers
│       └── server.ts                     # Express API + production SPA server
├── frontend/
│   ├── public/images/                    # Cinema photography assets
│   └── src/
│       ├── components/                   # Navbar, Footer, TalentCard, PostRequirementModal, ReportModal
│       ├── context/AuthContext.tsx       # Auth session & unread notification/message state
│       ├── lib/                          # API client & formatting helpers
│       └── pages/                        # Home, Auth, Discover, TalentProfile, Productions, ProductionDetail,
│                                         # Opportunities, Messages, Plans, Talent/Recruiter/Admin Dashboards
├── Dockerfile                            # Multi-stage Node 24 container build
├── railway.json                          # Railway deployment config
├── render.yaml                           # Render deployment + persistent disk config
├── index.html                            # Standalone HTML project summary
└── package.json                          # Root dev/build/start scripts
```
