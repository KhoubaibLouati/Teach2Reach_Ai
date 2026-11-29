# Teach2Reach AI

Bilingual (**French** & **Arabic RTL** with **Tunisian/Western numerals `0–9`**) educational platform for students aged **9–15**, pairing step-by-step guided homework coaching, AI-generated lessons saved to PostgreSQL, gamified progression, and a strictly separated Parent Portal.

---

## Key Features

### 1. Strict Role-Based Experiences & Routing
Students and parents have completely separate interfaces and API access enforced on both the frontend and backend (`requireAuth` + `requireRole`):

- **Student Experience** (`/student/*`):
  - `/student/dashboard` — XP progress bar, level, learning streak, achievement badges, and guided exercise history.
  - `/student/courses` — Reference method sheets plus the student's **Saved AI Courses** library (`ai_courses` table), filterable by subject.
  - `/student/lesson` & `/student/lesson/:id` — **AI Exercise-to-Lesson (`Cours IA` / `درس من تمرين`)** workspace and saved-course viewer.
  - `/student/upload` — Submit a new homework exercise (text or photo) to start a 6-step guided flow.
  - `/student/exercise/:id` — Interactive 6-step guided learning session.
- **Parent Experience** (`/parent/dashboard`):
  - Dedicated monitoring portal **without** access to student exercises or solutions.
  - Link and switch between multiple children (`parents`, `students`, `parent_student_link`).

---

### 2. AI Exercise-to-Lesson (`Cours IA` / `درس من تمرين`)
Available at `/student/lesson`, powered by the server-side `@google/genai` (`gemini-4-hydrogen`) integration:

1. **Text or Image Input**:
   - Submit an exercise directly as text (or test with quick bilingual samples), or upload a homework photo (`PNG`, `JPG`, `WebP`, up to `4 MB`).
   - For image uploads, `/api/lessons/extract` transcribes the exercise and provides a brief interpretation summary so the learner can **review and correct** the extracted text before generating the lesson.
2. **Structured Course & Step-by-Step Application**:
   - Identifies the **subject**, **topic**, and **key concepts**.
   - Builds a **structured mini-course** (overview, reference formula/rule, core principles, and common pitfalls).
   - Explains **every step of the solution** explicitly linked to the concept applied, without skipping reasoning.
3. **Verified Learning Resources (Zero Invented URLs)**:
   - Uses Gemini `googleSearch` grounding to find **1 learning document** and **1 YouTube video**.
   - Validates candidate URLs server-side (`http:`/`https:` public hosts only, SSRF private/loopback protection, and reachability check). If a link cannot be verified, returns a copyable **precise search phrase** instead of fabricating a URL.
4. **Follow-Up Questions**:
   - Interactive Q&A panel (`/api/lessons/follow-up`) grounded in the submitted exercise, lesson concepts, and conversation history.
5. **Automatic Course Persistence (`ai_courses`)**:
   - Every generated course is automatically saved to Cloud SQL PostgreSQL (`ai_courses` table) so students can reopen it anytime from **Courses** (`/student/courses`) or **Cours IA** (`/student/lesson/:id`), practice it in Guided Mode, or delete it.

---

### 3. Guided Learning Flow (6 Steps) & 30s Timer
Every homework submitted at `/student/upload` is broken into six sequential steps without revealing the answer prematurely:

1. **Rule** (`Règle clé` / `القاعدة الأساسية`) — General concept, theorem, or grammar rule.
2. **Hint 1** (`Indice 1` / `تلميح 1`) — Initial clue on known values and first step.
3. **Hint 2** (`Indice 2` / `تلميح 2`) — Structural setup guidance.
4. **Guiding Question** (`Question guide` / `سؤال توجيهي`) — Socratic check-in question.
5. **Partial Solution** (`Solution partielle` / `حل جزئي`) — Guided walkthrough stopping before the final step.
6. **Final Solution** (`Solution finale` / `الحل النهائي`) — Complete worked solution and verification.

- **30-Second Countdown Timer**: Locks progression between steps for 30 seconds (`+20 XP` bonus for waiting; `+10 XP` if skipped via **Skip Timer**).
- **Repeat Question / Practice Mode**: Completed exercises offer **Try Again** (`Réessayer` / `حاول مرة أخرى`), regenerating the flow with `attemptCount` tracked in PostgreSQL (`2nd attempt: +10 XP`, `3rd+ attempt: +5 XP`).
- **Gamification**: XP progression, levels, streaks, and unlockable achievement badges (`first_step`, `patient_thinker`, `stem_explorer`, `bilingual_scholar`, `five_mastered`).

---

### 4. Parent Portal & Email Notifications
- **KPI Cards**: Child Progress & Streak, Weekly Learning Time, Completed Exercises, Current Level & XP.
- **Analytics Charts**: XP Progress (last 7 days) and Exercises Completed Per Week.
- **Resend Email Service** (`src/services/notifications.ts`): Sends automated `"Homework Completed Successfully"` emails to linked parents upon exercise completion, plus on-demand summary reports.

---

### 5. Bilingual Support, Tunisian Numerals & Visual Design
- **Languages**: French (`fr`) and Arabic RTL (`ar-TN`).
- **Tunisian/Western Digits (`0–9`)**: All Arabic UI labels, locale date formatting (`ar-TN-u-nu-latn`), and Gemini AI outputs are normalized via `toWesternDigits` (`0–9`) rather than Eastern Arabic-Indic digits (`٠–٩`).
- **UX**: Responsive mobile-first layout (with 4-tab student bottom navigation), light/dark theme toggle, subtle global educational background (`EducationalBackground`), and animated progress/XP feedback.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide icons, Sonner toasts, custom Shadcn-style UI primitives (`src/components/ui/*`)
- **Backend**: Express (`server.ts`) + Vite middleware in development
- **AI**: `@google/genai` (`gemini-4-hydrogen`, structured JSON schemas, multimodal image OCR, and `googleSearch` grounding)
- **Database**: Cloud SQL for PostgreSQL + Drizzle ORM (`src/db/schema.ts`, `src/db/users.ts`)
- **Auth**: Firebase Authentication (`firebase` client + `firebase-admin` server token verification)
- **Email**: Resend (`RESEND_API_KEY`)

---

## Database Schema (`src/db/schema.ts`)

- `users` — Core accounts, roles (`student` / `parent`), XP, level, streak, and language preference.
- `parents` & `students` & `parent_student_link` — Multi-child parent-student relationships.
- `exercises` — Guided 6-step exercises, timer/skip tracking, and Practice Mode attempt counts.
- `ai_courses` — Saved **Cours IA** lessons (`title`, `subject`, `topic`, `exerciseText`, `conceptsJson`, `lessonCourseJson`, `stepsJson`, `resourcesJson`).
- `user_badges` — Earned achievement badges per student.

---

## Environment Variables

See `.env.example`:
- **Required**:
  - `GEMINI_API_KEY` — Server-side Gemini API key.
  - `SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Cloud SQL PostgreSQL connection settings.
- **Optional**:
  - `RESEND_API_KEY` & `RESEND_FROM_EMAIL` — Parent email notifications via Resend.
  - `APP_URL` — Hosted application URL.

---

## Scripts & Testing

```bash
# Start full-stack dev server (Express + Vite on port 3000)
npm run dev

# Run automated tests (Exercise-to-Lesson text/image/links/Q&A/DB serialization/Tunisian digits/role guards)
npm test

# Type-check & build production bundle
npm run lint
npm run build
```
