import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { and, eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import {
  requireAuth,
  requireRole,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  awardBadgesIfEligible,
  computeLevelFromXp,
  createExercise,
  deleteAiCourse,
  ensureStudentRecord,
  getAiCourseById,
  getExerciseById,
  getLinkedParentEmailsForStudent,
  getStudentFullSummaryByStudentId,
  linkParentToStudentByEmail,
  listLinkedChildrenForParent,
  listUserAiCourses,
  listUserBadges,
  listUserExercises,
  saveAiCourse,
  unlinkParentFromStudent,
  updateUserProfile,
} from './src/db/users.ts';
import { db } from './src/db/index.ts';
import { exercises, users } from './src/db/schema.ts';
import {
  sendExerciseCompletedNotification,
  sendParentSummaryReport,
} from './src/services/notifications.ts';
import {
  answerLessonFollowUp,
  extractExerciseTextFromImage,
  generateExerciseLesson,
  toWesternDigits,
  type LessonFollowUpTurn,
} from './src/services/exerciseLesson.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VALID_SUBJECTS = new Set([
  'math',
  'science',
  'french',
  'arabic',
  'history',
  'other',
]);

async function generateGuidedExercisePayload(params: {
  language: 'fr' | 'ar';
  subject: string;
  gradeLevel: string;
  promptText: string;
  imageBase64?: string | null;
  imageMimeType?: string;
  practiceAttempt?: number;
}) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const targetLanguageLabel =
    params.language === 'ar'
      ? 'Modern Standard Arabic (clear, encouraging, age-appropriate for 9-15 years old in Tunisia — ALWAYS write numbers using Western digits 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, NEVER Eastern Arabic-Indic digits ٠-٩)'
      : 'French (clear, encouraging, age-appropriate for 9-15 years old)';

  const practiceNote =
    params.practiceAttempt && params.practiceAttempt > 1
      ? `This is Practice Attempt #${params.practiceAttempt}. Vary the phrasing of the hints and guiding question slightly to help the student reinforce mastery without repeating identical sentences.`
      : '';

  const systemInstruction = `You are Teach2Reach AI, a patient Socratic tutor for students aged 9 to 15 (inspired by Khan Academy and Duolingo).
Your mission is to guide the student through solving their homework step by step WITHOUT revealing the final answer prematurely.
Write ALL output fields strictly in ${targetLanguageLabel}.
${practiceNote}
Follow this exact 6-step pedagogical progression:
1. ruleText: Explain ONLY the general concept, formula, theorem, or grammar rule needed. Do NOT solve the specific numbers/question yet.
2. hint1Text: Give a gentle first clue identifying what information is given in the exercise and what the first small action should be. Do NOT reveal the answer.
3. hint2Text: Give a deeper structural hint showing how to set up the equation, reasoning steps, or sentence analysis. Still DO NOT reveal the final answer.
4. checkpointQuestion: (Guiding Question) Ask one clear, interactive Socratic question that pushes the student to figure out the next step before seeing any worked solution.
5. partialSolutionText: Walk through the first 50-70% of the calculation or reasoning clearly, and stop right before the final step so the student finishes it.
6. finalSolutionText: Provide the full, clear, celebratory final solution and verify why it works.
Keep each step concise (2-5 clear sentences), friendly, and formatted neatly with plain text or clean line breaks.`;

  const userPrompt = `Student age/grade context: ${params.gradeLevel}
Selected subject: ${params.subject}
Student exercise prompt: ${params.promptText || 'See attached homework image and extract the exercise accurately.'}`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.imageBase64) {
    const cleanBase64 = params.imageBase64.includes(',')
      ? params.imageBase64.split(',')[1]
      : params.imageBase64;
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType || 'image/jpeg',
        data: cleanBase64,
      },
    });
  }
  parts.push({ text: userPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description:
              'Short, clear title summarizing the exercise (max 70 chars)',
          },
          extractedQuestion: {
            type: Type.STRING,
            description: 'Clean restatement of the homework exercise problem',
          },
          detectedSubject: {
            type: Type.STRING,
            description:
              'One of: math, science, french, arabic, history, other',
          },
          ruleText: { type: Type.STRING },
          hint1Text: { type: Type.STRING },
          hint2Text: { type: Type.STRING },
          checkpointQuestion: { type: Type.STRING },
          partialSolutionText: { type: Type.STRING },
          finalSolutionText: { type: Type.STRING },
        },
        required: [
          'title',
          'extractedQuestion',
          'detectedSubject',
          'ruleText',
          'hint1Text',
          'hint2Text',
          'checkpointQuestion',
          'partialSolutionText',
          'finalSolutionText',
        ],
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as {
    title: string;
    extractedQuestion: string;
    detectedSubject: string;
    ruleText: string;
    hint1Text: string;
    hint2Text: string;
    checkpointQuestion: string;
    partialSolutionText: string;
    finalSolutionText: string;
  };
  return {
    ...parsed,
    title: toWesternDigits(parsed.title),
    extractedQuestion: toWesternDigits(parsed.extractedQuestion),
    ruleText: toWesternDigits(parsed.ruleText),
    hint1Text: toWesternDigits(parsed.hint1Text),
    hint2Text: toWesternDigits(parsed.hint2Text),
    checkpointQuestion: toWesternDigits(parsed.checkpointQuestion),
    partialSolutionText: toWesternDigits(parsed.partialSolutionText),
    finalSolutionText: toWesternDigits(parsed.finalSolutionText),
  };
}

function buildParentAnalytics(
  studentExercises: Array<typeof exercises.$inferSelect>,
  currentXp: number
) {
  const completed = studentExercises.filter((e) => e.status === 'completed');
  const practiceAttempts = studentExercises.filter(
    (e) => e.isPracticeMode || e.attemptCount > 1
  ).length;
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const weeklyLearningSeconds = studentExercises
    .filter((e) => new Date(e.createdAt) >= sevenDaysAgo)
    .reduce((acc, e) => acc + e.timeSpentSeconds, 0);

  const totalTimeSeconds = studentExercises.reduce(
    (acc, e) => acc + e.timeSpentSeconds,
    0
  );
  const totalSkips = completed.reduce((acc, e) => acc + e.skippedSteps, 0);

  const subjectCounts: Record<string, number> = {};
  for (const ex of completed) {
    subjectCounts[ex.subject] = (subjectCounts[ex.subject] ?? 0) + 1;
  }

  // Last 7 days XP series
  const dailyMap = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dailyMap.set(d.toISOString().slice(0, 10), 0);
  }
  for (const ex of completed) {
    const dayKey = new Date(ex.completedAt ?? ex.createdAt)
      .toISOString()
      .slice(0, 10);
    if (dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + ex.xpEarned);
    }
  }
  const sevenDayEarnedTotal = Array.from(dailyMap.values()).reduce(
    (a, b) => a + b,
    0
  );
  let runningXp = Math.max(0, currentXp - sevenDayEarnedTotal);
  const xpSeries = Array.from(dailyMap.entries()).map(([iso, earned]) => {
    runningXp += earned;
    return {
      date: iso,
      label: iso.slice(5),
      xpEarned: earned,
      cumulativeXp: runningXp,
    };
  });

  // Last 5 weeks completed count
  const weeklySeries: Array<{ weekLabel: string; completed: number }> = [];
  for (let w = 4; w >= 0; w--) {
    const weekEnd = new Date(now.getTime() - w * 7 * 24 * 60 * 60 * 1000);
    const weekStart = new Date(weekEnd.getTime() - 7 * 24 * 60 * 60 * 1000);
    const count = completed.filter((ex) => {
      const dt = new Date(ex.completedAt ?? ex.createdAt);
      return dt > weekStart && dt <= weekEnd;
    }).length;
    weeklySeries.push({
      weekLabel: w === 0 ? 'This wk' : `W-${w}`,
      completed: count,
    });
  }

  const completionRate =
    studentExercises.length > 0
      ? Math.round((completed.length / studentExercises.length) * 100)
      : 0;

  return {
    metrics: {
      totalExercises: studentExercises.length,
      completedExercises: completed.length,
      inProgressExercises: studentExercises.length - completed.length,
      practiceAttempts,
      completionRate,
      weeklyLearningSeconds,
      totalTimeSeconds,
      averageTimeSeconds:
        completed.length > 0
          ? Math.round(totalTimeSeconds / completed.length)
          : 0,
      averageSkipsPerExercise:
        completed.length > 0
          ? Number((totalSkips / completed.length).toFixed(1))
          : 0,
      subjectCounts,
    },
    xpSeries,
    weeklySeries,
    completedList: completed.slice(0, 20),
    recentActivity: studentExercises.slice(0, 8),
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      if (dbUser.role === 'parent') {
        return res.json({
          user: dbUser,
          exercises: [],
          badges: [],
          aiCourses: [],
        });
      }
      const [userExercises, badges, aiCourses] = await Promise.all([
        listUserExercises(dbUser.id),
        listUserBadges(dbUser.id),
        listUserAiCourses(dbUser.id),
      ]);
      res.json({
        user: dbUser,
        exercises: userExercises,
        badges,
        aiCourses,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to load user state';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const body = req.body ?? {};
      const patch: {
        displayName?: string;
        role?: 'student' | 'parent';
        preferredLang?: 'fr' | 'ar';
        studentAge?: number;
        parentEmail?: string | null;
        linkedStudentEmail?: string | null;
      } = {};

      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        patch.displayName = body.displayName.trim().slice(0, 60);
      }
      if (body.role === 'student' || body.role === 'parent') {
        patch.role = body.role;
      }
      if (body.preferredLang === 'fr' || body.preferredLang === 'ar') {
        patch.preferredLang = body.preferredLang;
      }
      if (
        typeof body.studentAge === 'number' &&
        Number.isInteger(body.studentAge) &&
        body.studentAge >= 9 &&
        body.studentAge <= 15
      ) {
        patch.studentAge = body.studentAge;
      }
      if (body.parentEmail === null || typeof body.parentEmail === 'string') {
        const trimmed =
          typeof body.parentEmail === 'string' ? body.parentEmail.trim() : '';
        patch.parentEmail = trimmed.length > 0 ? trimmed.slice(0, 120) : null;
      }
      if (
        body.linkedStudentEmail === null ||
        typeof body.linkedStudentEmail === 'string'
      ) {
        const trimmed =
          typeof body.linkedStudentEmail === 'string'
            ? body.linkedStudentEmail.trim().toLowerCase()
            : '';
        patch.linkedStudentEmail =
          trimmed.length > 0 ? trimmed.slice(0, 120) : null;
      }

      const updated = await updateUserProfile(dbUser.id, patch);
      res.json({ user: updated });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to update profile';
      res.status(500).json({ error: message });
    }
  });

  app.post(
    '/api/exercises/analyze',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const body = req.body ?? {};
        const language: 'fr' | 'ar' = body.language === 'ar' ? 'ar' : 'fr';
        const subjectInput =
          typeof body.subject === 'string' && VALID_SUBJECTS.has(body.subject)
            ? body.subject
            : 'math';
        const gradeLevel =
          typeof body.gradeLevel === 'string' && body.gradeLevel.trim()
            ? body.gradeLevel.trim().slice(0, 32)
            : `${dbUser.studentAge} ans`;
        const promptText =
          typeof body.promptText === 'string' ? body.promptText.trim() : '';
        const imageBase64 =
          typeof body.imageBase64 === 'string' && body.imageBase64.length > 0
            ? body.imageBase64
            : null;
        const imageMimeType =
          typeof body.imageMimeType === 'string' &&
          ['image/png', 'image/jpeg', 'image/webp'].includes(body.imageMimeType)
            ? body.imageMimeType
            : 'image/jpeg';

        if (!promptText && !imageBase64) {
          return res.status(400).json({
            error:
              language === 'ar'
                ? 'يرجى كتابة نص التمرين أو رفع صورة واضحة له.'
                : "Veuillez saisir l'énoncé de l'exercice ou importer une photo.",
          });
        }

        const parsed = await generateGuidedExercisePayload({
          language,
          subject: subjectInput,
          gradeLevel,
          promptText,
          imageBase64,
          imageMimeType,
        });

        const normalizedSubject = VALID_SUBJECTS.has(parsed.detectedSubject)
          ? parsed.detectedSubject
          : subjectInput;

        const saved = await createExercise({
          userId: dbUser.id,
          title: (parsed.title || 'Guided Exercise').slice(0, 120),
          subject: normalizedSubject,
          language,
          gradeLevel,
          promptText: promptText || parsed.extractedQuestion,
          imageBase64: imageBase64 ? imageBase64.slice(0, 600000) : null,
          ruleText: parsed.ruleText,
          hint1Text: parsed.hint1Text,
          hint2Text: parsed.hint2Text,
          checkpointQuestion: parsed.checkpointQuestion,
          partialSolutionText: parsed.partialSolutionText,
          finalSolutionText: parsed.finalSolutionText,
          attemptCount: 1,
          isPracticeMode: false,
        });

        res.status(201).json({ exercise: saved });
      } catch (error: unknown) {
        console.error('Gemini exercise analysis error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to analyze exercise right now.';
        res.status(502).json({ error: message });
      }
    }
  );

  app.post(
    '/api/exercises/:id/retry',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const exerciseId = Number(req.params.id);
        if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
          return res.status(400).json({ error: 'Invalid exercise ID' });
        }

        const existing = await getExerciseById(exerciseId, dbUser.id);
        if (!existing) {
          return res.status(404).json({ error: 'Exercise not found' });
        }

        const nextAttempt = existing.attemptCount + 1;
        const lang: 'fr' | 'ar' = existing.language === 'ar' ? 'ar' : 'fr';

        const parsed = await generateGuidedExercisePayload({
          language: lang,
          subject: existing.subject,
          gradeLevel: existing.gradeLevel,
          promptText: existing.promptText,
          imageBase64: existing.imageBase64,
          practiceAttempt: nextAttempt,
        });

        const saved = await createExercise({
          userId: dbUser.id,
          title: existing.title,
          subject: existing.subject,
          language: lang,
          gradeLevel: existing.gradeLevel,
          promptText: existing.promptText,
          imageBase64: existing.imageBase64,
          ruleText: parsed.ruleText,
          hint1Text: parsed.hint1Text,
          hint2Text: parsed.hint2Text,
          checkpointQuestion: parsed.checkpointQuestion,
          partialSolutionText: parsed.partialSolutionText,
          finalSolutionText: parsed.finalSolutionText,
          attemptCount: nextAttempt,
          isPracticeMode: true,
          parentExerciseId: existing.parentExerciseId ?? existing.id,
        });

        res.status(201).json({ exercise: saved });
      } catch (error: unknown) {
        console.error('Retry exercise error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to regenerate practice exercise.';
        res.status(502).json({ error: message });
      }
    }
  );

  app.post(
    '/api/exercises/:id/advance',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const exerciseId = Number(req.params.id);
        if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
          return res.status(400).json({ error: 'Invalid exercise ID' });
        }

        const existing = await getExerciseById(exerciseId, dbUser.id);
        if (!existing) {
          return res.status(404).json({ error: 'Exercise not found' });
        }

        const body = req.body ?? {};
        const action =
          body.action === 'skip' || body.action === 'complete'
            ? body.action
            : 'next';
        const elapsedDelta =
          typeof body.elapsedDelta === 'number' &&
          Number.isFinite(body.elapsedDelta) &&
          body.elapsedDelta >= 0
            ? Math.min(3600, Math.round(body.elapsedDelta))
            : 0;

        // 6-step flow: 0=Rule, 1=Hint1, 2=Hint2, 3=Guiding Question, 4=Partial Solution, 5=Final Solution
        const wasAlreadyCompleted = existing.status === 'completed';
        const nextStep =
          action === 'complete'
            ? 5
            : Math.min(
                5,
                Math.max(existing.currentStep, existing.currentStep + 1)
              );

        const didAdvance = !wasAlreadyCompleted && nextStep > existing.currentStep;
        const isSkipped = didAdvance && action === 'skip';
        const isWaited = didAdvance && !isSkipped;

        const nextSkipped = isSkipped
          ? existing.skippedSteps + 1
          : existing.skippedSteps;
        const nextWaited = isWaited
          ? existing.waitedStepCount + 1
          : existing.waitedStepCount;

        const nextTimeSpent = existing.timeSpentSeconds + elapsedDelta;
        const shouldComplete =
          !wasAlreadyCompleted && (action === 'complete' || nextStep >= 5);

        let xpAwardedNow = 0;
        if (didAdvance) {
          if (existing.isPracticeMode || existing.attemptCount > 1) {
            // Practice Mode scoring on completion: 2nd attempt = +10 XP, 3rd+ = +5 XP
            if (shouldComplete) {
              xpAwardedNow = existing.attemptCount === 2 ? 10 : 5;
            }
          } else {
            // First attempt: +20 XP for waiting out the 30s timer, +10 XP if skipped
            xpAwardedNow = isSkipped ? 10 : 20;
          }
        }

        const [updatedExercise] = await db
          .update(exercises)
          .set({
            currentStep: nextStep,
            skippedSteps: nextSkipped,
            waitedStepCount: nextWaited,
            timeSpentSeconds: nextTimeSpent,
            xpEarned: wasAlreadyCompleted
              ? existing.xpEarned
              : existing.xpEarned + xpAwardedNow,
            status:
              shouldComplete || wasAlreadyCompleted
                ? 'completed'
                : 'in_progress',
            completedAt:
              shouldComplete && !existing.completedAt
                ? new Date()
                : existing.completedAt,
          })
          .where(
            and(eq(exercises.id, exerciseId), eq(exercises.userId, dbUser.id))
          )
          .returning();

        const beforeBadges = await listUserBadges(dbUser.id);
        const beforeKeys = new Set(beforeBadges.map((b) => b.badgeKey));

        let updatedUser = dbUser;
        if (xpAwardedNow > 0) {
          const nextXp = dbUser.xp + xpAwardedNow;
          const nextLevel = computeLevelFromXp(nextXp);
          const [u] = await db
            .update(users)
            .set({ xp: nextXp, level: nextLevel })
            .where(eq(users.id, dbUser.id))
            .returning();
          updatedUser = u;
          await ensureStudentRecord(updatedUser);
        }

        const afterBadges = await awardBadgesIfEligible(dbUser.id);
        const newlyEarnedBadges = afterBadges.filter(
          (b) => !beforeKeys.has(b.badgeKey)
        );

        let parentNotificationStatus: { sent: boolean; reason?: string } | null =
          null;
        if (shouldComplete) {
          const parentEmails = await getLinkedParentEmailsForStudent(dbUser.id);
          if (parentEmails.length > 0) {
            parentNotificationStatus = await sendExerciseCompletedNotification({
              parentEmails,
              studentName: updatedUser.displayName,
              exerciseTopic: updatedExercise.title,
              xpEarned: updatedExercise.xpEarned,
              currentLevel: updatedUser.level,
              language: updatedExercise.language === 'ar' ? 'ar' : 'fr',
            });
          }
        }

        res.json({
          exercise: updatedExercise,
          user: updatedUser,
          badges: afterBadges,
          newlyEarnedBadges,
          xpAwardedNow,
          parentNotificationStatus,
        });
      } catch (error: unknown) {
        console.error('Advance exercise error:', error);
        const message =
          error instanceof Error ? error.message : 'Failed to update step';
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    '/api/exercises/:id',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const exerciseId = Number(req.params.id);
        if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
          return res.status(400).json({ error: 'Invalid exercise ID' });
        }

        const existing = await getExerciseById(exerciseId, dbUser.id);
        if (!existing) {
          return res.status(404).json({ error: 'Exercise not found' });
        }

        await db
          .delete(exercises)
          .where(
            and(eq(exercises.id, exerciseId), eq(exercises.userId, dbUser.id))
          );

        res.json({ deleted: true, id: exerciseId });
      } catch (error: unknown) {
        console.error('Delete exercise error:', error);
        res.status(500).json({ error: 'Failed to delete exercise' });
      }
    }
  );

  app.post(
    '/api/lessons/extract',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        if (!process.env.GEMINI_API_KEY) {
          return res.status(500).json({
            error: 'GEMINI_API_KEY is not configured on the server.',
          });
        }
        const body = req.body ?? {};
        const language = body.language === 'ar' ? 'ar' : 'fr';
        const imageBase64 =
          typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
        const imageMimeType =
          typeof body.imageMimeType === 'string'
            ? body.imageMimeType
            : 'image/jpeg';

        if (!imageBase64.trim()) {
          return res.status(400).json({
            error:
              language === 'ar'
                ? 'يرجى رفع صورة التمرين أولاً.'
                : 'Veuillez importer une photo de votre exercice.',
          });
        }

        const result = await extractExerciseTextFromImage({
          ai,
          imageBase64,
          imageMimeType,
          language,
        });

        res.json(result);
      } catch (error: unknown) {
        console.error('Lesson image extraction error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to extract exercise text from image.';
        res.status(502).json({ error: message });
      }
    }
  );

  app.post(
    '/api/lessons/generate',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        if (!process.env.GEMINI_API_KEY) {
          return res.status(500).json({
            error: 'GEMINI_API_KEY is not configured on the server.',
          });
        }
        const dbUser = req.dbUser!;
        const body = req.body ?? {};
        const language = body.language === 'ar' ? 'ar' : 'fr';
        const exerciseText =
          typeof body.exerciseText === 'string' ? body.exerciseText.trim() : '';
        const gradeLevel =
          typeof body.gradeLevel === 'string' && body.gradeLevel.trim()
            ? body.gradeLevel.trim().slice(0, 32)
            : `${dbUser.studentAge} ans`;

        if (!exerciseText) {
          return res.status(400).json({
            error:
              language === 'ar'
                ? 'يرجى كتابة نص التمرين أو مراجعة النص المستخرج أولاً.'
                : "Veuillez saisir ou vérifier l'énoncé de l'exercice.",
          });
        }

        const lesson = await generateExerciseLesson({
          ai,
          exerciseText,
          language,
          gradeLevel,
          fetchImpl: globalThis.fetch,
        });

        const savedCourse = await saveAiCourse({
          userId: dbUser.id,
          language,
          gradeLevel,
          exerciseText,
          lesson,
        });

        res.status(201).json({ lesson, savedCourse });
      } catch (error: unknown) {
        console.error('Generate exercise lesson error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to generate lesson right now.';
        res.status(502).json({ error: message });
      }
    }
  );

  app.get(
    '/api/courses',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const aiCourses = await listUserAiCourses(dbUser.id);
        res.json({ aiCourses });
      } catch (error: unknown) {
        console.error('List saved AI courses error:', error);
        res.status(500).json({ error: 'Failed to load saved AI courses' });
      }
    }
  );

  app.get(
    '/api/courses/:id',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const courseId = Number(req.params.id);
        if (!Number.isInteger(courseId) || courseId <= 0) {
          return res.status(400).json({ error: 'Invalid course ID' });
        }
        const course = await getAiCourseById(courseId, dbUser.id);
        if (!course) {
          return res.status(404).json({ error: 'Saved course not found' });
        }
        res.json({ course });
      } catch (error: unknown) {
        console.error('Get saved AI course error:', error);
        res.status(500).json({ error: 'Failed to load saved course' });
      }
    }
  );

  app.delete(
    '/api/courses/:id',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const courseId = Number(req.params.id);
        if (!Number.isInteger(courseId) || courseId <= 0) {
          return res.status(400).json({ error: 'Invalid course ID' });
        }
        const deleted = await deleteAiCourse(courseId, dbUser.id);
        if (!deleted) {
          return res.status(404).json({ error: 'Saved course not found' });
        }
        res.json({ deleted: true, id: courseId });
      } catch (error: unknown) {
        console.error('Delete saved AI course error:', error);
        res.status(500).json({ error: 'Failed to delete saved course' });
      }
    }
  );

  app.post(
    '/api/lessons/follow-up',
    requireAuth,
    requireRole('student'),
    async (req: AuthRequest, res) => {
      try {
        if (!process.env.GEMINI_API_KEY) {
          return res.status(500).json({
            error: 'GEMINI_API_KEY is not configured on the server.',
          });
        }
        const body = req.body ?? {};
        const language = body.language === 'ar' ? 'ar' : 'fr';
        const exerciseText =
          typeof body.exerciseText === 'string' ? body.exerciseText.trim() : '';
        const question =
          typeof body.question === 'string' ? body.question.trim() : '';
        const lesson = body.lesson ?? {};

        if (!exerciseText || !question) {
          return res.status(400).json({
            error:
              language === 'ar'
                ? 'يرجى إدخال نص التمرين والسؤال معاً.'
                : "L'énoncé de l'exercice et la question sont requis.",
          });
        }

        const history: LessonFollowUpTurn[] = Array.isArray(body.history)
          ? body.history
              .filter(
                (item: unknown): item is LessonFollowUpTurn =>
                  Boolean(item) &&
                  typeof item === 'object' &&
                  ((item as LessonFollowUpTurn).role === 'user' ||
                    (item as LessonFollowUpTurn).role === 'assistant') &&
                  typeof (item as LessonFollowUpTurn).content === 'string'
              )
              .slice(-8)
          : [];

        const result = await answerLessonFollowUp({
          ai,
          exerciseText,
          lessonSummary: {
            topic: typeof lesson.topic === 'string' ? lesson.topic : '',
            lessonOverview:
              typeof lesson.lessonCourse?.overview === 'string'
                ? lesson.lessonCourse.overview
                : '',
            concepts: Array.isArray(lesson.concepts)
              ? lesson.concepts.slice(0, 8)
              : [],
          },
          history,
          question,
          language,
        });

        res.json(result);
      } catch (error: unknown) {
        console.error('Lesson follow-up error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to answer follow-up question right now.';
        res.status(502).json({ error: message });
      }
    }
  );

  app.get(
    '/api/parent/children',
    requireAuth,
    requireRole('parent'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const children = await listLinkedChildrenForParent(dbUser);
        res.json({ children });
      } catch (error: unknown) {
        console.error('List children error:', error);
        res.status(500).json({ error: 'Failed to load linked children' });
      }
    }
  );

  app.post(
    '/api/parent/children',
    requireAuth,
    requireRole('parent'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const studentEmail =
          typeof req.body?.studentEmail === 'string'
            ? req.body.studentEmail.trim().toLowerCase()
            : '';
        if (!studentEmail || !studentEmail.includes('@')) {
          return res.status(400).json({ error: 'Valid student email required' });
        }

        const result = await linkParentToStudentByEmail(dbUser, studentEmail);
        if (!result.linked) {
          return res.status(404).json({
            error: 'No student account found with that email yet.',
            reason: result.reason,
          });
        }

        const children = await listLinkedChildrenForParent(dbUser);
        res.status(201).json({ children, linkedStudent: result.student });
      } catch (error: unknown) {
        console.error('Link child error:', error);
        res.status(500).json({ error: 'Failed to link child account' });
      }
    }
  );

  app.delete(
    '/api/parent/children/:studentId',
    requireAuth,
    requireRole('parent'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const studentId = Number(req.params.studentId);
        if (!Number.isInteger(studentId) || studentId <= 0) {
          return res.status(400).json({ error: 'Invalid student ID' });
        }
        await unlinkParentFromStudent(dbUser.id, studentId);
        const children = await listLinkedChildrenForParent(dbUser);
        res.json({ children });
      } catch (error: unknown) {
        console.error('Unlink child error:', error);
        res.status(500).json({ error: 'Failed to unlink child' });
      }
    }
  );

  app.get(
    '/api/parent/summary',
    requireAuth,
    requireRole('parent'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const linkedChildren = await listLinkedChildrenForParent(dbUser);

        if (linkedChildren.length === 0) {
          return res.json({
            children: [],
            student: null,
            metrics: null,
            xpSeries: [],
            weeklySeries: [],
            completedList: [],
            recentActivity: [],
            badges: [],
          });
        }

        const requestedStudentId = req.query.studentId
          ? Number(req.query.studentId)
          : null;

        let selectedChild = linkedChildren[0];
        if (requestedStudentId && Number.isInteger(requestedStudentId)) {
          const match = linkedChildren.find((c) => c.id === requestedStudentId);
          if (!match) {
            return res
              .status(403)
              .json({ error: 'Child is not linked to this parent account' });
          }
          selectedChild = match;
        }

        const full = await getStudentFullSummaryByStudentId(selectedChild.id);
        if (!full) {
          return res.status(404).json({ error: 'Student summary not found' });
        }

        const analytics = buildParentAnalytics(full.exercises, full.student.xp);

        res.json({
          children: linkedChildren,
          student: {
            id: full.student.id,
            displayName: full.student.displayName,
            email: full.student.email,
            studentAge: full.student.age,
            xp: full.student.xp,
            level: full.student.level,
            streakDays: full.student.streakDays,
            preferredLang: full.student.preferredLang,
          },
          ...analytics,
          badges: full.badges,
        });
      } catch (error: unknown) {
        console.error('Parent summary error:', error);
        res.status(500).json({ error: 'Failed to load parent summary' });
      }
    }
  );

  app.post(
    '/api/parent/send-report',
    requireAuth,
    requireRole('parent'),
    async (req: AuthRequest, res) => {
      try {
        const dbUser = req.dbUser!;
        const body = req.body ?? {};
        const recipient =
          typeof body.recipientEmail === 'string' &&
          body.recipientEmail.includes('@')
            ? body.recipientEmail.trim()
            : dbUser.parentEmail || dbUser.email;
        const lang: 'fr' | 'ar' = body.language === 'ar' ? 'ar' : 'fr';

        const linkedChildren = await listLinkedChildrenForParent(dbUser);
        if (linkedChildren.length === 0) {
          return res.status(400).json({
            error: 'Link at least one child before sending a progress report.',
          });
        }
        const requestedId =
          typeof body.studentId === 'number' ? body.studentId : null;
        const child =
          (requestedId && linkedChildren.find((c) => c.id === requestedId)) ||
          linkedChildren[0];

        const full = child
          ? await getStudentFullSummaryByStudentId(child.id)
          : null;
        const completed = (full?.exercises ?? []).filter(
          (e) => e.status === 'completed'
        );

        const result = await sendParentSummaryReport({
          recipientEmail: recipient,
          studentName: full?.student.displayName ?? dbUser.displayName,
          studentLevel: full?.student.level ?? dbUser.level,
          studentXp: full?.student.xp ?? dbUser.xp,
          streakDays: full?.student.streakDays ?? dbUser.streakDays,
          completedExercises: completed.map((ex) => ({
            title: ex.title,
            subject: ex.subject,
            xpEarned: ex.xpEarned,
          })),
          language: lang,
        });

        if (!result.sent && result.reason === 'RESEND_NOT_CONFIGURED') {
          return res.status(200).json({
            sent: false,
            reason: 'RESEND_NOT_CONFIGURED',
            recipient,
          });
        }

        if (!result.sent) {
          return res.status(502).json({
            sent: false,
            reason: result.reason,
          });
        }

        res.json({ sent: true, id: result.id ?? null, recipient });
      } catch (error: unknown) {
        console.error('Resend parent report error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Failed to send parent email report';
        res.status(500).json({ error: message });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Teach2Reach AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
