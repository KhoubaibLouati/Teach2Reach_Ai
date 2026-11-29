import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { BADGE_CATALOG, SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import { formatDuration } from '../lib/utils';
import type { GuidedExercise, SubjectId } from '../types/app';

interface StudentDashboardProps {
  onStartNew: () => void;
  onOpenLessonAI: () => void;
  onOpenExercise: (exercise: GuidedExercise) => void;
  onRetryExercise: (exerciseId: number) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => void;
}

export function StudentDashboard({
  onStartNew,
  onOpenLessonAI,
  onOpenExercise,
  onRetryExercise,
  onDeleteExercise,
}: StudentDashboardProps) {
  const { profile, exercises, badges, language } = useAuth();
  const copy = UI_COPY[language];
  const [retryingId, setRetryingId] = useState<number | null>(null);

  if (!profile) return null;

  const xpIntoLevel = profile.xp % 150;
  const xpPercent = Math.min(100, Math.round((xpIntoLevel / 150) * 100));
  const xpRemaining = 150 - xpIntoLevel;
  const earnedSet = new Set(badges.map((b) => b.badgeKey));

  const handleRetryClick = async (exerciseId: number) => {
    setRetryingId(exerciseId);
    try {
      await onRetryExercise(exerciseId);
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Gamification Strip */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-4 sm:p-6 lg:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 min-w-0">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {copy.welcomeBack}, {profile.displayName}
            </p>
            <div className="flex flex-wrap items-baseline gap-3 sm:gap-4">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl tabular-nums">
                {copy.levelLabel} {profile.level}
              </h1>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {profile.xp} XP
              </span>
            </div>
            <div className="max-w-md space-y-1.5 pt-1">
              <Progress value={xpPercent} />
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {xpRemaining} {copy.nextLevelXp}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
              <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 sm:px-4 sm:py-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                  <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                    {copy.streakLabel}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums truncate">
                    {profile.streakDays} {copy.daysUnit}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 sm:px-4 sm:py-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400">
                  <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                    {copy.xpLabel}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums truncate">
                    {profile.xp}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <Button
                variant="cobalt"
                onClick={onOpenLessonAI}
                size="lg"
                className="w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                <span>{copy.lessonAICtaDashboard}</span>
              </Button>

              <Button onClick={onStartNew} size="lg" className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                <span>{copy.startExerciseBtn}</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-column content grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Exercises list */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {copy.recentExercisesTitle}
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {exercises.length}
            </span>
          </div>

          {exercises.length === 0 ? (
            <Card>
              <CardContent className="p-8 pt-8 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                  <Trophy className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {copy.emptyExercisesTitle}
                  </h3>
                  <p className="mx-auto max-w-sm text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    {copy.emptyExercisesBody}
                  </p>
                </div>
                <Button onClick={onStartNew}>
                  <Plus className="h-4 w-4" />
                  <span>{copy.startExerciseBtn}</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {exercises.map((ex) => {
                const subjectLabel =
                  SUBJECT_LABELS[ex.subject as SubjectId]?.[language] ??
                  ex.subject;
                const isDone = ex.status === 'completed';
                const isRetrying = retryingId === ex.id;

                return (
                  <Card
                    key={ex.id}
                    className="transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <CardContent className="p-4 pt-4 sm:p-5 sm:pt-5 flex flex-col gap-3.5 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {subjectLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {ex.language === 'ar' ? 'العربية' : 'Français'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              isDone
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {isDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {isDone
                              ? copy.statusCompleted
                              : `${copy.statusInProgress} (${ex.currentStep + 1}/6)`}
                          </span>
                          {ex.isPracticeMode && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-blue-600 dark:text-blue-400">
                                {copy.practiceModeBadge} #{ex.attemptCount}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                          {ex.title}
                        </h3>

                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDuration(ex.timeSpentSeconds)}
                          <span aria-hidden="true"> · </span>
                          +{ex.xpEarned} XP
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant={isDone ? 'outline' : 'default'}
                          size="sm"
                          onClick={() => onOpenExercise(ex)}
                        >
                          {isDone ? copy.reviewBtn : copy.continueBtn}
                        </Button>
                        {isDone && (
                          <Button
                            variant="cobalt"
                            size="sm"
                            disabled={isRetrying}
                            onClick={() => handleRetryClick(ex.id)}
                          >
                            {isRetrying ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isRetrying
                                ? copy.tryingAgainBtn
                                : copy.tryAgainBtn}
                            </span>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={copy.deleteBtn}
                          onClick={() => onDeleteExercise(ex.id)}
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Achievement Badges */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {copy.badgesTitle}
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {badges.length}/{BADGE_CATALOG.length}
            </span>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {language === 'ar'
                  ? 'اجمع الشارات بالتفكير الصبور'
                  : 'Collectionne les badges en réfléchissant'}
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
              {BADGE_CATALOG.map((badge) => {
                const unlocked = earnedSet.has(badge.key);
                return (
                  <div
                    key={badge.key}
                    className={`flex items-center gap-4 py-3.5 first:pt-1 last:pb-1 ${
                      unlocked ? 'opacity-100' : 'opacity-60'
                    }`}
                  >
                    <div className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                      {badge.imageUrl ? (
                        <img
                          src={badge.imageUrl}
                          alt={badge.title[language]}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover ${
                            unlocked ? '' : 'grayscale'
                          }`}
                        />
                      ) : (
                        <Award
                          className={`h-7 w-7 ${
                            unlocked
                              ? 'text-amber-500'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {badge.title[language]}
                        </p>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            unlocked
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {unlocked ? copy.badgeUnlocked : copy.badgeLocked}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {badge.description[language]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
