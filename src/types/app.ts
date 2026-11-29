export type AppLanguage = 'fr' | 'ar';
export type UserRole = 'student' | 'parent';
export type SubjectId =
  | 'math'
  | 'science'
  | 'french'
  | 'arabic'
  | 'history'
  | 'other';

export interface StudentProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  preferredLang: AppLanguage;
  studentAge: number;
  xp: number;
  level: number;
  streakDays: number;
  parentEmail: string | null;
  linkedStudentEmail: string | null;
  lastActiveDate: string | null;
  createdAt: string;
}

export interface LinkedChildSummary {
  id: number;
  userId: number;
  email: string;
  displayName: string;
  age: number;
  xp: number;
  level: number;
  streakDays: number;
  preferredLang: string;
  lastActiveDate: string | null;
}

export interface GuidedExercise {
  id: number;
  userId: number;
  title: string;
  subject: SubjectId | string;
  language: AppLanguage;
  gradeLevel: string;
  promptText: string;
  imageBase64: string | null;
  ruleText: string;
  hint1Text: string;
  hint2Text: string;
  partialSolutionText: string;
  finalSolutionText: string;
  checkpointQuestion: string;
  currentStep: number;
  skippedSteps: number;
  waitedStepCount: number;
  attemptCount: number;
  isPracticeMode: boolean;
  parentExerciseId: number | null;
  timeSpentSeconds: number;
  xpEarned: number;
  status: 'in_progress' | 'completed';
  completedAt: string | null;
  createdAt: string;
}

export interface UserBadge {
  id: number;
  userId: number;
  badgeKey: string;
  earnedAt: string;
}

export interface XpSeriesPoint {
  date: string;
  label: string;
  xpEarned: number;
  cumulativeXp: number;
}

export interface WeeklySeriesPoint {
  weekLabel: string;
  completed: number;
}

export interface ParentSummaryResponse {
  children: LinkedChildSummary[];
  student: {
    id: number;
    displayName: string;
    email: string;
    studentAge: number;
    xp: number;
    level: number;
    streakDays: number;
    preferredLang: AppLanguage;
  } | null;
  metrics: {
    totalExercises: number;
    completedExercises: number;
    inProgressExercises: number;
    practiceAttempts: number;
    completionRate: number;
    weeklyLearningSeconds: number;
    totalTimeSeconds: number;
    averageTimeSeconds: number;
    averageSkipsPerExercise: number;
    subjectCounts: Record<string, number>;
  } | null;
  xpSeries: XpSeriesPoint[];
  weeklySeries: WeeklySeriesPoint[];
  completedList: GuidedExercise[];
  recentActivity: GuidedExercise[];
  badges: UserBadge[];
}

export interface CourseModule {
  id: string;
  subject: SubjectId;
  ageRange: string;
  title: Record<AppLanguage, string>;
  summary: Record<AppLanguage, string>;
  keyFormula: Record<AppLanguage, string>;
  starterPrompt: Record<AppLanguage, string>;
}

export interface ExtractedExerciseResult {
  extractedText: string;
  interpretationSummary: string;
  detectedSubject: string;
}

export interface LessonConcept {
  name: string;
  explanation: string;
}

export interface LessonStep {
  stepNumber: number;
  heading: string;
  conceptApplied: string;
  explanation: string;
}

export interface VerifiedResourceItem {
  kind: 'document' | 'youtube';
  verified: boolean;
  title: string | null;
  url: string | null;
  searchPhrase: string;
}

export interface ExerciseLessonPayload {
  title: string;
  subject: string;
  topic: string;
  concepts: LessonConcept[];
  lessonCourse: {
    overview: string;
    corePrinciples: string[];
    workedFormulaOrRule: string;
    commonPitfalls: string[];
  };
  stepByStepExplanation: LessonStep[];
  resources: {
    document: VerifiedResourceItem;
    youtube: VerifiedResourceItem;
  };
}

export interface LessonFollowUpTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface SavedAiCourse {
  id: number;
  userId: number;
  title: string;
  subject: SubjectId | string;
  topic: string;
  language: AppLanguage;
  gradeLevel: string;
  exerciseText: string;
  concepts: LessonConcept[];
  lessonCourse: ExerciseLessonPayload['lessonCourse'];
  stepByStepExplanation: LessonStep[];
  resources: ExerciseLessonPayload['resources'];
  createdAt: string;
}
