-- Teach2Reach AI PostgreSQL / Supabase Migration
-- Mirrors src/db/schema.ts (Drizzle ORM)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'Student',
  role TEXT NOT NULL DEFAULT 'student',
  preferred_lang TEXT NOT NULL DEFAULT 'fr',
  student_age INTEGER NOT NULL DEFAULT 12,
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  streak_days INTEGER NOT NULL DEFAULT 1,
  parent_email TEXT,
  linked_student_email TEXT,
  last_active_date TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'Parent',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'Student',
  age INTEGER NOT NULL DEFAULT 12,
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  streak_days INTEGER NOT NULL DEFAULT 1,
  preferred_lang TEXT NOT NULL DEFAULT 'fr',
  last_active_date TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parent_student_link (
  id SERIAL PRIMARY KEY,
  parent_id INTEGER NOT NULL REFERENCES parents(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  relationship_label TEXT NOT NULL DEFAULT 'child',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT parent_student_unique_idx UNIQUE (parent_id, student_id)
);

CREATE TABLE IF NOT EXISTS exercises (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'math',
  language TEXT NOT NULL DEFAULT 'fr',
  grade_level TEXT NOT NULL DEFAULT '11-13',
  prompt_text TEXT NOT NULL,
  image_base64 TEXT,
  rule_text TEXT NOT NULL,
  hint1_text TEXT NOT NULL,
  hint2_text TEXT NOT NULL,
  partial_solution_text TEXT NOT NULL,
  final_solution_text TEXT NOT NULL,
  checkpoint_question TEXT NOT NULL,
  current_step INTEGER NOT NULL DEFAULT 0,
  skipped_steps INTEGER NOT NULL DEFAULT 0,
  waited_step_count INTEGER NOT NULL DEFAULT 0,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  is_practice_mode BOOLEAN NOT NULL DEFAULT FALSE,
  parent_exercise_id INTEGER,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress',
  completed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_badges (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  badge_key TEXT NOT NULL,
  earned_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT user_badge_unique_idx UNIQUE (user_id, badge_key)
);
