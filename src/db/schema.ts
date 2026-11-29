import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type {
  ExerciseLessonPayload,
  LessonConcept,
  LessonStep,
} from '../services/exerciseLesson.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Student'),
  role: text('role').notNull().default('student'),
  preferredLang: text('preferred_lang').notNull().default('fr'),
  studentAge: integer('student_age').notNull().default(12),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(1),
  parentEmail: text('parent_email'),
  linkedStudentEmail: text('linked_student_email'),
  lastActiveDate: text('last_active_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parents = pgTable('parents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Parent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Student'),
  age: integer('age').notNull().default(12),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(1),
  preferredLang: text('preferred_lang').notNull().default('fr'),
  lastActiveDate: text('last_active_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parentStudentLink = pgTable(
  'parent_student_link',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id')
      .references(() => parents.id)
      .notNull(),
    studentId: integer('student_id')
      .references(() => students.id)
      .notNull(),
    relationshipLabel: text('relationship_label').notNull().default('child'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('parent_student_unique_idx').on(table.parentId, table.studentId),
  ]
);

export const exercises = pgTable('exercises', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull().default('math'),
  language: text('language').notNull().default('fr'),
  gradeLevel: text('grade_level').notNull().default('11-13'),
  promptText: text('prompt_text').notNull(),
  imageBase64: text('image_base64'),
  ruleText: text('rule_text').notNull(),
  hint1Text: text('hint1_text').notNull(),
  hint2Text: text('hint2_text').notNull(),
  partialSolutionText: text('partial_solution_text').notNull(),
  finalSolutionText: text('final_solution_text').notNull(),
  checkpointQuestion: text('checkpoint_question').notNull(),
  currentStep: integer('current_step').notNull().default(0),
  skippedSteps: integer('skipped_steps').notNull().default(0),
  waitedStepCount: integer('waited_step_count').notNull().default(0),
  attemptCount: integer('attempt_count').notNull().default(1),
  isPracticeMode: boolean('is_practice_mode').notNull().default(false),
  parentExerciseId: integer('parent_exercise_id'),
  timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
  xpEarned: integer('xp_earned').notNull().default(0),
  status: text('status').notNull().default('in_progress'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userBadges = pgTable(
  'user_badges',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    badgeKey: text('badge_key').notNull(),
    earnedAt: timestamp('earned_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_badge_unique_idx').on(table.userId, table.badgeKey)]
);

export const aiCourses = pgTable('ai_courses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull().default('math'),
  topic: text('topic').notNull(),
  language: text('language').notNull().default('fr'),
  gradeLevel: text('grade_level').notNull().default('12 ans'),
  exerciseText: text('exercise_text').notNull(),
  conceptsJson: jsonb('concepts_json').$type<LessonConcept[]>().notNull(),
  lessonCourseJson: jsonb('lesson_course_json')
    .$type<ExerciseLessonPayload['lessonCourse']>()
    .notNull(),
  stepsJson: jsonb('steps_json').$type<LessonStep[]>().notNull(),
  resourcesJson: jsonb('resources_json')
    .$type<ExerciseLessonPayload['resources']>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  parentProfile: one(parents, {
    fields: [users.id],
    references: [parents.userId],
  }),
  studentProfile: one(students, {
    fields: [users.id],
    references: [students.userId],
  }),
  exercises: many(exercises),
  badges: many(userBadges),
  aiCourses: many(aiCourses),
}));

export const parentsRelations = relations(parents, ({ one, many }) => ({
  user: one(users, {
    fields: [parents.userId],
    references: [users.id],
  }),
  childrenLinks: many(parentStudentLink),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  user: one(users, {
    fields: [students.userId],
    references: [users.id],
  }),
  parentLinks: many(parentStudentLink),
}));

export const parentStudentLinkRelations = relations(
  parentStudentLink,
  ({ one }) => ({
    parent: one(parents, {
      fields: [parentStudentLink.parentId],
      references: [parents.id],
    }),
    student: one(students, {
      fields: [parentStudentLink.studentId],
      references: [students.id],
    }),
  })
);

export const exercisesRelations = relations(exercises, ({ one }) => ({
  student: one(users, {
    fields: [exercises.userId],
    references: [users.id],
  }),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  student: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
}));

export const aiCoursesRelations = relations(aiCourses, ({ one }) => ({
  student: one(users, {
    fields: [aiCourses.userId],
    references: [users.id],
  }),
}));
