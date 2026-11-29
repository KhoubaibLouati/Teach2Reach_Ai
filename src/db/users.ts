import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiCourses,
  exercises,
  parents,
  parentStudentLink,
  students,
  userBadges,
  users,
} from './schema.ts';
import type { ExerciseLessonPayload } from '../services/exerciseLesson.ts';

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 150) + 1);
}

export async function ensureStudentRecord(user: {
  id: number;
  email: string;
  displayName: string;
  studentAge: number;
  xp: number;
  level: number;
  streakDays: number;
  preferredLang: string;
  lastActiveDate: string | null;
}) {
  try {
    const [student] = await db
      .insert(students)
      .values({
        userId: user.id,
        email: user.email.toLowerCase(),
        displayName: user.displayName,
        age: user.studentAge,
        xp: user.xp,
        level: user.level,
        streakDays: user.streakDays,
        preferredLang: user.preferredLang,
        lastActiveDate: user.lastActiveDate,
      })
      .onConflictDoUpdate({
        target: students.userId,
        set: {
          email: user.email.toLowerCase(),
          displayName: user.displayName,
          age: user.studentAge,
          xp: user.xp,
          level: user.level,
          streakDays: user.streakDays,
          preferredLang: user.preferredLang,
          lastActiveDate: user.lastActiveDate,
        },
      })
      .returning();
    return student;
  } catch (error) {
    console.error('Database ensureStudentRecord failed:', error);
    throw new Error('Failed to sync student record.', { cause: error });
  }
}

export async function ensureParentRecord(user: {
  id: number;
  email: string;
  displayName: string;
}) {
  try {
    const [parent] = await db
      .insert(parents)
      .values({
        userId: user.id,
        email: user.email.toLowerCase(),
        displayName: user.displayName,
      })
      .onConflictDoUpdate({
        target: parents.userId,
        set: {
          email: user.email.toLowerCase(),
          displayName: user.displayName,
        },
      })
      .returning();
    return parent;
  } catch (error) {
    console.error('Database ensureParentRecord failed:', error);
    throw new Error('Failed to sync parent record.', { cause: error });
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const normalizedEmail = email.toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    let savedUser;
    if (existing.length > 0) {
      const current = existing[0];
      let nextStreak = current.streakDays;
      if (current.lastActiveDate && current.lastActiveDate !== today) {
        const last = new Date(current.lastActiveDate);
        const now = new Date(today);
        const diffDays = Math.round(
          (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays === 1) {
          nextStreak = current.streakDays + 1;
        } else if (diffDays > 1) {
          nextStreak = 1;
        }
      }

      const [updated] = await db
        .update(users)
        .set({
          email: normalizedEmail,
          lastActiveDate: today,
          streakDays: nextStreak,
        })
        .where(eq(users.uid, uid))
        .returning();
      savedUser = updated;
    } else {
      const fallbackName =
        displayName && displayName.trim().length > 0
          ? displayName.trim()
          : normalizedEmail.split('@')[0] || 'Student';

      const [inserted] = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          displayName: fallbackName,
          lastActiveDate: today,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
            lastActiveDate: today,
          },
        })
        .returning();
      savedUser = inserted;
    }

    await ensureStudentRecord(savedUser);
    return savedUser;
  } catch (error) {
    console.error('Database getOrCreateUser failed:', error);
    throw new Error('Failed to load student profile.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  patch: {
    displayName?: string;
    role?: 'student' | 'parent';
    preferredLang?: 'fr' | 'ar';
    studentAge?: number;
    parentEmail?: string | null;
    linkedStudentEmail?: string | null;
  }
) {
  try {
    const [updated] = await db
      .update(users)
      .set(patch)
      .where(eq(users.id, userId))
      .returning();
    await ensureStudentRecord(updated);
    if (updated.role === 'parent') {
      await ensureParentRecord(updated);
    }
    return updated;
  } catch (error) {
    console.error('Database updateUserProfile failed:', error);
    throw new Error('Failed to update profile settings.', { cause: error });
  }
}

export async function listUserExercises(userId: number) {
  try {
    return await db
      .select()
      .from(exercises)
      .where(eq(exercises.userId, userId))
      .orderBy(desc(exercises.createdAt));
  } catch (error) {
    console.error('Database listUserExercises failed:', error);
    throw new Error('Failed to load exercises.', { cause: error });
  }
}

export async function getExerciseById(exerciseId: number, userId: number) {
  try {
    const rows = await db
      .select()
      .from(exercises)
      .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getExerciseById failed:', error);
    throw new Error('Failed to load exercise.', { cause: error });
  }
}

export async function createExercise(data: {
  userId: number;
  title: string;
  subject: string;
  language: 'fr' | 'ar';
  gradeLevel: string;
  promptText: string;
  imageBase64?: string | null;
  ruleText: string;
  hint1Text: string;
  hint2Text: string;
  partialSolutionText: string;
  finalSolutionText: string;
  checkpointQuestion: string;
  attemptCount?: number;
  isPracticeMode?: boolean;
  parentExerciseId?: number | null;
}) {
  try {
    const [created] = await db
      .insert(exercises)
      .values({
        userId: data.userId,
        title: data.title,
        subject: data.subject,
        language: data.language,
        gradeLevel: data.gradeLevel,
        promptText: data.promptText,
        imageBase64: data.imageBase64 ?? null,
        ruleText: data.ruleText,
        hint1Text: data.hint1Text,
        hint2Text: data.hint2Text,
        partialSolutionText: data.partialSolutionText,
        finalSolutionText: data.finalSolutionText,
        checkpointQuestion: data.checkpointQuestion,
        attemptCount: data.attemptCount ?? 1,
        isPracticeMode: data.isPracticeMode ?? false,
        parentExerciseId: data.parentExerciseId ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createExercise failed:', error);
    throw new Error('Failed to save exercise.', { cause: error });
  }
}

export async function listUserBadges(userId: number) {
  try {
    return await db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userId))
      .orderBy(desc(userBadges.earnedAt));
  } catch (error) {
    console.error('Database listUserBadges failed:', error);
    throw new Error('Failed to load badges.', { cause: error });
  }
}

export async function awardBadgesIfEligible(userId: number) {
  try {
    const allExercises = await db
      .select()
      .from(exercises)
      .where(eq(exercises.userId, userId));

    const completed = allExercises.filter((e) => e.status === 'completed');
    const earnedKeys: string[] = [];

    if (completed.length >= 1) earnedKeys.push('first_step');
    if (completed.some((e) => e.skippedSteps === 0)) {
      earnedKeys.push('patient_thinker');
    }
    if (
      completed.some((e) => e.subject === 'math' || e.subject === 'science')
    ) {
      earnedKeys.push('stem_explorer');
    }
    const langs = new Set(completed.map((e) => e.language));
    if (langs.has('fr') && langs.has('ar')) {
      earnedKeys.push('bilingual_scholar');
    }
    if (completed.length >= 5) {
      earnedKeys.push('five_mastered');
    }

    for (const badgeKey of earnedKeys) {
      await db
        .insert(userBadges)
        .values({ userId, badgeKey })
        .onConflictDoNothing();
    }

    return await listUserBadges(userId);
  } catch (error) {
    console.error('Database awardBadgesIfEligible failed:', error);
    throw new Error('Failed to update achievement badges.', { cause: error });
  }
}

export async function linkParentToStudentByEmail(
  parentUser: { id: number; email: string; displayName: string },
  studentEmail: string,
  relationshipLabel = 'child'
) {
  try {
    const normalized = studentEmail.trim().toLowerCase();
    const parentRow = await ensureParentRecord(parentUser);

    const matchingStudents = await db
      .select()
      .from(students)
      .where(eq(students.email, normalized))
      .limit(1);

    if (matchingStudents.length === 0) {
      return { linked: false as const, reason: 'STUDENT_NOT_FOUND' as const };
    }

    const studentRow = matchingStudents[0];
    await db
      .insert(parentStudentLink)
      .values({
        parentId: parentRow.id,
        studentId: studentRow.id,
        relationshipLabel: relationshipLabel.slice(0, 32),
      })
      .onConflictDoNothing();

    return { linked: true as const, student: studentRow, parent: parentRow };
  } catch (error) {
    console.error('Database linkParentToStudentByEmail failed:', error);
    throw new Error('Failed to link child account.', { cause: error });
  }
}

export async function unlinkParentFromStudent(
  parentUserId: number,
  studentId: number
) {
  try {
    const parentRows = await db
      .select()
      .from(parents)
      .where(eq(parents.userId, parentUserId))
      .limit(1);
    if (parentRows.length === 0) return false;
    await db
      .delete(parentStudentLink)
      .where(
        and(
          eq(parentStudentLink.parentId, parentRows[0].id),
          eq(parentStudentLink.studentId, studentId)
        )
      );
    return true;
  } catch (error) {
    console.error('Database unlinkParentFromStudent failed:', error);
    throw new Error('Failed to unlink child account.', { cause: error });
  }
}

export async function listLinkedChildrenForParent(parentUser: {
  id: number;
  email: string;
  displayName: string;
}) {
  try {
    const parentRow = await ensureParentRecord(parentUser);

    // Sync legacy linkedStudentEmail if present
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.id, parentUser.id))
      .limit(1);
    const legacyLinkedEmail = userRows[0]?.linkedStudentEmail;
    if (legacyLinkedEmail) {
      const matched = await db
        .select()
        .from(students)
        .where(eq(students.email, legacyLinkedEmail.toLowerCase()))
        .limit(1);
      if (matched.length > 0) {
        await db
          .insert(parentStudentLink)
          .values({
            parentId: parentRow.id,
            studentId: matched[0].id,
            relationshipLabel: 'child',
          })
          .onConflictDoNothing();
      }
    }

    const links = await db
      .select()
      .from(parentStudentLink)
      .where(eq(parentStudentLink.parentId, parentRow.id));

    if (links.length === 0) {
      return [];
    }

    const studentIds = links.map((l) => l.studentId);
    return await db
      .select()
      .from(students)
      .where(inArray(students.id, studentIds));
  } catch (error) {
    console.error('Database listLinkedChildrenForParent failed:', error);
    throw new Error('Failed to load linked children.', { cause: error });
  }
}

export async function getLinkedParentEmailsForStudent(studentUserId: number) {
  try {
    const studentRows = await db
      .select()
      .from(students)
      .where(eq(students.userId, studentUserId))
      .limit(1);

    const emails = new Set<string>();
    const [u] = await db
      .select()
      .from(users)
      .where(eq(users.id, studentUserId))
      .limit(1);
    if (u?.parentEmail) {
      emails.add(u.parentEmail.trim());
    }

    if (studentRows.length > 0) {
      const links = await db
        .select()
        .from(parentStudentLink)
        .where(eq(parentStudentLink.studentId, studentRows[0].id));
      if (links.length > 0) {
        const parentIds = links.map((l) => l.parentId);
        const parentRows = await db
          .select()
          .from(parents)
          .where(inArray(parents.id, parentIds));
        for (const p of parentRows) {
          if (p.email && p.userId !== studentUserId) {
            emails.add(p.email);
          }
        }
      }
    }

    return Array.from(emails);
  } catch (error) {
    console.error('Database getLinkedParentEmailsForStudent failed:', error);
    return [];
  }
}

export async function getStudentFullSummaryByStudentId(studentId: number) {
  try {
    const rows = await db
      .select()
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);
    if (rows.length === 0) return null;
    const student = rows[0];
    const [studentExercises, studentBadges] = await Promise.all([
      listUserExercises(student.userId),
      listUserBadges(student.userId),
    ]);
    return { student, exercises: studentExercises, badges: studentBadges };
  } catch (error) {
    console.error('Database getStudentFullSummaryByStudentId failed:', error);
    throw new Error('Failed to load child progress summary.', { cause: error });
  }
}

export function serializeAiCourse(row: typeof aiCourses.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    subject: row.subject,
    topic: row.topic,
    language: (row.language === 'ar' ? 'ar' : 'fr') as 'fr' | 'ar',
    gradeLevel: row.gradeLevel,
    exerciseText: row.exerciseText,
    concepts: row.conceptsJson,
    lessonCourse: row.lessonCourseJson,
    stepByStepExplanation: row.stepsJson,
    resources: row.resourcesJson,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function saveAiCourse(data: {
  userId: number;
  language: 'fr' | 'ar';
  gradeLevel: string;
  exerciseText: string;
  lesson: ExerciseLessonPayload;
}) {
  try {
    const [created] = await db
      .insert(aiCourses)
      .values({
        userId: data.userId,
        title: data.lesson.title.slice(0, 140),
        subject: data.lesson.subject,
        topic: data.lesson.topic.slice(0, 200),
        language: data.language,
        gradeLevel: data.gradeLevel.slice(0, 32),
        exerciseText: data.exerciseText,
        conceptsJson: data.lesson.concepts,
        lessonCourseJson: data.lesson.lessonCourse,
        stepsJson: data.lesson.stepByStepExplanation,
        resourcesJson: data.lesson.resources,
      })
      .returning();
    return serializeAiCourse(created);
  } catch (error) {
    console.error('Database saveAiCourse failed:', error);
    throw new Error('Failed to save AI course.', { cause: error });
  }
}

export async function listUserAiCourses(userId: number) {
  try {
    const rows = await db
      .select()
      .from(aiCourses)
      .where(eq(aiCourses.userId, userId))
      .orderBy(desc(aiCourses.createdAt));
    return rows.map(serializeAiCourse);
  } catch (error) {
    console.error('Database listUserAiCourses failed:', error);
    throw new Error('Failed to load saved AI courses.', { cause: error });
  }
}

export async function getAiCourseById(courseId: number, userId: number) {
  try {
    const rows = await db
      .select()
      .from(aiCourses)
      .where(and(eq(aiCourses.id, courseId), eq(aiCourses.userId, userId)))
      .limit(1);
    return rows[0] ? serializeAiCourse(rows[0]) : null;
  } catch (error) {
    console.error('Database getAiCourseById failed:', error);
    throw new Error('Failed to load saved AI course.', { cause: error });
  }
}

export async function deleteAiCourse(courseId: number, userId: number) {
  try {
    const deleted = await db
      .delete(aiCourses)
      .where(and(eq(aiCourses.id, courseId), eq(aiCourses.userId, userId)))
      .returning({ id: aiCourses.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database deleteAiCourse failed:', error);
    throw new Error('Failed to delete saved AI course.', { cause: error });
  }
}
