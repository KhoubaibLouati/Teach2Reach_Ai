# Teach2Reach AI

Bilingual (**French** & **Arabic RTL**) guided homework coach for students aged **9–15**, designed to build genuine understanding step by step without giving away the answer immediately.

## Guided Learning Flow (6 Steps)

Every uploaded homework question or photo is transformed by Gemini (`gemini-4-hydrogen`) into six separate stages:

1. **Rule** (`Règle clé` / `القاعدة الأساسية`) — Core theorem, formula, or grammar rule without numbers solved.
2. **Hint 1** (`Indice 1` / `تلميح ١`) — First gentle nudge on known values and initial setup.
3. **Hint 2** (`Indice 2` / `تلميح ٢`) — Structural clue on how to proceed.
4. **Guiding Question** (`Question guide` / `سؤال توجيهي`) — Socratic check-in question to prompt independent reasoning.
5. **Partial Solution** (`Solution partielle` / `حل جزئي`) — First half worked through clearly, leaving the final step for the student.
6. **Final Solution** (`Solution finale` / `الحل النهائي`) — Complete answer and verification.

### 30-Second Countdown Timer & XP Rules

- Between every step, a **30-second reflection timer** counts down visibly.
- The **Next Step** button unlocks once the 30s timer finishes, rewarding patient reflection with **+20 XP** per step.
- A **Skip Timer** button is available for testing or early advance, awarding **+10 XP** normal XP.

### Repeat Question & Practice Mode

- After completing any exercise, students can click **Try Again** (`Réessayer` / `حاول مرة أخرى`).
- Teach2Reach AI regenerates a fresh guided flow for the same exercise in **Practice Mode** (`Mode entraînement` / `وضع التدريب`) and tracks `attempt_count` in PostgreSQL:
  - **1st completion:** `+20 XP` (plus step timer XP)
  - **2nd attempt:** `+10 XP`
  - **3rd+ attempt:** `+5 XP`

## Parent Portal & Notifications

- Dedicated **Parent Portal** (`Portail parent` / `بوابة الوالدين`) supporting **multiple linked children** via `parents`, `students`, and `parent_student_link` tables.
- Displays 4 KPI cards (**Child Progress**, **Weekly Learning Time**, **Completed Exercises**, **Current Level**), **XP Progress** & **Exercises Completed Per Week** charts, and recent activity.
- Automatically emails linked parents via **Resend** (`src/services/notifications.ts`) with subject `"Homework Completed Successfully"` whenever a child finishes an exercise.

## Database & Environment

- **Runtime database:** Cloud SQL for PostgreSQL managed via Drizzle ORM (`src/db/schema.ts`).
- **Supabase SQL reference migration:** `supabase/migrations/001_teach2reach_schema.sql`.
- **Required secrets:** `GEMINI_API_KEY` (server-side).
- **Optional secrets:** `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for live parent email notifications.
