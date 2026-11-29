import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FastForward,
  HelpCircle,
  Lightbulb,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';
import { useAuth } from '../contexts/AuthContext';
import {
  BADGE_CATALOG,
  STEP_NAMES,
  SUBJECT_LABELS,
  UI_COPY,
} from '../lib/i18n';
import { formatDuration } from '../lib/utils';
import type {
  GuidedExercise,
  StudentProfile,
  SubjectId,
  UserBadge,
} from '../types/app';

interface GuidedLearningViewProps {
  exercise: GuidedExercise;
  onExerciseUpdated: (exercise: GuidedExercise) => void;
  onRetryCreated: (exercise: GuidedExercise) => void;
  onBack: () => void;
}

const STEP_TIMER_DURATION = 30;

export function GuidedLearningView({
  exercise,
  onExerciseUpdated,
  onRetryCreated,
  onBack,
}: GuidedLearningViewProps) {
  const { language, apiFetch, setProfile, setBadges } = useAuth();
  const copy = UI_COPY[language];
  const exerciseLang = exercise.language === 'ar' ? 'ar' : 'fr';
  const stepNames = STEP_NAMES[exerciseLang];
  const isRtl = language === 'ar';
  const isContentRtl = exerciseLang === 'ar';

  const [viewingStep, setViewingStep] = useState<number>(exercise.currentStep);
  const [countdown, setCountdown] = useState<number>(() =>
    exercise.status === 'completed' || exercise.currentStep >= 5
      ? 0
      : STEP_TIMER_DURATION
  );
  const [elapsedSinceSync, setElapsedSinceSync] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [xpBurst, setXpBurst] = useState<{ key: number; amount: number } | null>(
    null
  );
  const syncElapsedRef = useRef<number>(0);

  useEffect(() => {
    setViewingStep(exercise.currentStep);
    setCountdown(
      exercise.status === 'completed' || exercise.currentStep >= 5
        ? 0
        : STEP_TIMER_DURATION
    );
  }, [exercise.id, exercise.currentStep, exercise.status]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      syncElapsedRef.current += 1;
      setElapsedSinceSync((prev) => prev + 1);
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exercise.id, exercise.currentStep]);

  // 6 distinct steps: Rule -> Hint 1 -> Hint 2 -> Guiding Question -> Partial Solution -> Final Solution
  const stepContents = [
    exercise.ruleText,
    exercise.hint1Text,
    exercise.hint2Text,
    exercise.checkpointQuestion,
    exercise.partialSolutionText,
    exercise.finalSolutionText,
  ];

  const handleAdvance = async (action: 'next' | 'skip' | 'complete') => {
    if (saving) return;
    setSaving(true);
    const delta = syncElapsedRef.current;
    syncElapsedRef.current = 0;
    setElapsedSinceSync(0);

    try {
      const data = await apiFetch<{
        exercise: GuidedExercise;
        user: StudentProfile;
        badges: UserBadge[];
        newlyEarnedBadges: UserBadge[];
        xpAwardedNow: number;
      }>(`/api/exercises/${exercise.id}/advance`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          elapsedDelta: delta,
        }),
      });

      onExerciseUpdated(data.exercise);
      setProfile(data.user);
      setBadges(data.badges);
      setViewingStep(data.exercise.currentStep);

      if (data.xpAwardedNow > 0) {
        setXpBurst({ key: Date.now(), amount: data.xpAwardedNow });
        window.setTimeout(() => setXpBurst(null), 2200);
        if (data.exercise.status === 'completed') {
          toast.success(`${copy.xpEarnedToast} · +${data.xpAwardedNow} XP`);
        }
      }

      if (data.newlyEarnedBadges && data.newlyEarnedBadges.length > 0) {
        for (const b of data.newlyEarnedBadges) {
          const def = BADGE_CATALOG.find((item) => item.key === b.badgeKey);
          if (def) {
            toast.success(`${copy.badgeUnlocked}: ${def.title[language]}`);
          }
        }
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to save step progress'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const data = await apiFetch<{ exercise: GuidedExercise }>(
        `/api/exercises/${exercise.id}/retry`,
        { method: 'POST' }
      );
      onRetryCreated(data.exercise);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to restart practice mode'
      );
    } finally {
      setRetrying(false);
    }
  };

  const progressPercent = Math.round(((exercise.currentStep + 1) / 6) * 100);
  const subjectLabel =
    SUBJECT_LABELS[exercise.subject as SubjectId]?.[language] ??
    exercise.subject;
  const isCompleted = exercise.status === 'completed';
  const isFinalSolutionStep = viewingStep === 5;
  const isLastGuidanceStep = viewingStep === 4;
  const isViewingLatestUnlocked = viewingStep === exercise.currentStep;

  // Countdown ring geometry
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - countdown / STEP_TIMER_DURATION);

  return (
    <div className="relative mx-auto max-w-4xl space-y-6">
      {/* Floating XP Gain Animation */}
      <AnimatePresence>
        {xpBurst && (
          <motion.div
            key={xpBurst.key}
            initial={{ opacity: 0, y: 16, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.9 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-8 end-4 sm:end-6 z-50 flex items-center gap-2 rounded-2xl border border-emerald-400 bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg"
          >
            <Zap className="h-4 w-4 text-amber-300" />
            <span className="tabular-nums">+{xpBurst.amount} XP</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top navigation & live elapsed clock */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
          <span>{copy.backToDashboard}</span>
        </Button>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {exercise.isPracticeMode && (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:text-blue-300">
              {copy.practiceModeBadge} · {copy.attemptLabel} #
              {exercise.attemptCount}
            </span>
          )}
          <span>{subjectLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 font-mono-tabular">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatDuration(exercise.timeSpentSeconds + elapsedSinceSync)}
          </span>
        </div>
      </div>

      {/* Problem Prompt Header & 6-Step Progress Bar */}
      <Card>
        <CardContent className="p-4 pt-4 sm:p-6 sm:pt-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {copy.guidedTitle} · {exercise.gradeLevel}
              </p>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                {exercise.title}
              </h1>
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
              +{exercise.xpEarned} XP
            </span>
          </div>

          <div
            dir={isContentRtl ? 'rtl' : 'ltr'}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap"
          >
            {exercise.promptText}
          </div>

          {exercise.imageBase64 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2">
              <img
                src={exercise.imageBase64}
                alt={exercise.title}
                className="max-h-56 w-full rounded-lg object-contain"
              />
            </div>
          )}

          {/* 6-step progress indicator */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {copy.stepProgressLabel} {viewingStep + 1} / 6
              </span>
              <span>{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} />

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-6 sm:gap-2">
              {stepNames.map((label, idx) => {
                const unlocked = idx <= exercise.currentStep;
                const active = idx === viewingStep;
                return (
                  <button
                    key={label}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setViewingStep(idx)}
                    className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition-colors ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : unlocked
                          ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer'
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-[11px] font-bold tabular-nums flex items-center gap-1">
                      {!unlocked && <Lock className="h-3 w-3" />}
                      {unlocked && idx < exercise.currentStep && (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {idx + 1}
                    </span>
                    <span className="text-[11px] font-medium truncate max-w-full">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Single-Step Card */}
      <motion.div
        key={`${exercise.id}-${viewingStep}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Card>
          <CardContent className="p-4 pt-4 sm:p-6 sm:pt-6 lg:p-8 lg:pt-8 space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    isFinalSolutionStep
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                      : viewingStep === 3
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
                        : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400'
                  }`}
                >
                  {isFinalSolutionStep ? (
                    <Trophy className="h-5 w-5" />
                  ) : viewingStep === 3 ? (
                    <HelpCircle className="h-5 w-5" />
                  ) : (
                    <Lightbulb className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {copy.stepProgressLabel} {viewingStep + 1} / 6
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                    {stepNames[viewingStep]}
                  </h2>
                </div>
              </div>

              {/* Visible 30-second Countdown Component */}
              {!isCompleted &&
                isViewingLatestUnlocked &&
                !isFinalSolutionStep && (
                  <div className="flex w-full sm:w-auto items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2">
                    <div className="relative flex h-11 w-11 items-center justify-center shrink-0">
                      <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44">
                        <circle
                          cx="22"
                          cy="22"
                          r={ringRadius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          className="text-slate-200 dark:text-slate-800"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r={ringRadius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          strokeLinecap="round"
                          className={`transition-all duration-500 ${
                            countdown === 0
                              ? 'text-emerald-500'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        />
                      </svg>
                      <span className="absolute text-[11px] font-bold font-mono-tabular text-slate-900 dark:text-white">
                        {countdown}s
                      </span>
                    </div>
                    <div className="text-xs space-y-0.5">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        {countdown > 0 ? copy.recommendedWait : copy.readyForNext}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {exercise.isPracticeMode
                          ? copy.practiceScoringHint
                          : copy.timerBonusHint}
                      </p>
                    </div>
                  </div>
                )}
            </div>

            {/* Step Body */}
            <div
              dir={isContentRtl ? 'rtl' : 'ltr'}
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 p-5 text-base text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap"
            >
              {stepContents[viewingStep]}
            </div>

            {/* Success Animation & Practice Mode CTA on Final Solution */}
            {isFinalSolutionStep && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                      {copy.alreadyCompletedNotice}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      +{exercise.xpEarned} XP
                      {exercise.isPracticeMode
                        ? ` · ${copy.practiceModeBadge} #${exercise.attemptCount}`
                        : ''}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="cobalt"
                  disabled={retrying}
                  onClick={handleRetry}
                  className="shrink-0"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>
                    {retrying ? copy.tryingAgainBtn : copy.tryAgainBtn}
                  </span>
                </Button>
              </motion.div>
            )}

            {/* Step Controls */}
            {!isCompleted &&
              isViewingLatestUnlocked &&
              !isFinalSolutionStep && (
                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => handleAdvance('skip')}
                    className="w-full sm:w-auto"
                  >
                    <FastForward className="h-4 w-4" />
                    <span>{copy.skipTimerBtn}</span>
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    variant={isLastGuidanceStep ? 'cobalt' : 'default'}
                    disabled={saving || countdown > 0}
                    onClick={() =>
                      handleAdvance(isLastGuidanceStep ? 'complete' : 'next')
                    }
                    className="w-full sm:w-auto"
                  >
                    <span>
                      {isLastGuidanceStep ? copy.completeBtn : copy.nextStepBtn}
                    </span>
                    {countdown > 0 ? (
                      <span className="font-mono-tabular text-xs opacity-90">
                        ({formatDuration(countdown)})
                      </span>
                    ) : (
                      <ArrowRight
                        className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                      />
                    )}
                  </Button>
                </div>
              )}

            {/* Navigation when reviewing an earlier unlocked step */}
            {!isViewingLatestUnlocked && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setViewingStep(exercise.currentStep)}
                >
                  <span>
                    {copy.stepProgressLabel} {exercise.currentStep + 1}
                  </span>
                  <ArrowRight
                    className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                  />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
