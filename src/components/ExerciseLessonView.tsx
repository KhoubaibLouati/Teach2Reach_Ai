import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileText,
  ListChecks,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Type as TypeIcon,
  X,
  Youtube,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input, Textarea } from './ui/input';
import { useAuth } from '../contexts/AuthContext';
import { SAMPLE_EXERCISES, SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import type {
  AppLanguage,
  ExerciseLessonPayload,
  ExtractedExerciseResult,
  LessonFollowUpTurn,
  SavedAiCourse,
  SubjectId,
  VerifiedResourceItem,
} from '../types/app';

interface ExerciseLessonViewProps {
  selectedCourse?: SavedAiCourse | null;
  onSelectCourse?: (courseId: number) => void;
  onOpenCourses?: () => void;
  onBack: () => void;
}

type InputMode = 'text' | 'image';

function isSafeExternalHref(rawUrl: string | null): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getDisplayHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function ExerciseLessonView({
  selectedCourse,
  onSelectCourse,
  onOpenCourses,
  onBack,
}: ExerciseLessonViewProps) {
  const { language, profile, aiCourses, setAiCourses, apiFetch } = useAuth();
  const copy = UI_COPY[language];

  const [mode, setMode] = useState<InputMode>('text');
  const [targetLang, setTargetLang] = useState<AppLanguage>(
    selectedCourse?.language ?? language
  );
  const [gradeLevel, setGradeLevel] = useState<string>(
    selectedCourse?.gradeLevel ?? (profile ? `${profile.studentAge} ans` : '12 ans')
  );
  const [exerciseText, setExerciseText] = useState<string>(
    selectedCourse?.exerciseText ?? ''
  );

  // Image extraction state
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [extracting, setExtracting] = useState<boolean>(false);
  const [extractionSummary, setExtractionSummary] = useState<string | null>(
    null
  );
  const [hasExtractedFromImage, setHasExtractedFromImage] =
    useState<boolean>(false);

  // Lesson generation state
  const [generating, setGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lesson, setLesson] = useState<ExerciseLessonPayload | null>(
    selectedCourse
      ? {
          title: selectedCourse.title,
          subject: selectedCourse.subject,
          topic: selectedCourse.topic,
          concepts: selectedCourse.concepts,
          lessonCourse: selectedCourse.lessonCourse,
          stepByStepExplanation: selectedCourse.stepByStepExplanation,
          resources: selectedCourse.resources,
        }
      : null
  );
  const [savedCourseId, setSavedCourseId] = useState<number | null>(
    selectedCourse?.id ?? null
  );

  // Resource phrase copy state
  const [copiedKey, setCopiedKey] = useState<'document' | 'youtube' | null>(
    null
  );

  // Follow-up Q&A state
  const [followUpHistory, setFollowUpHistory] = useState<LessonFollowUpTurn[]>(
    []
  );
  const [followUpQuestion, setFollowUpQuestion] = useState<string>('');
  const [askingFollowUp, setAskingFollowUp] = useState<boolean>(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!selectedCourse) return;
    setMode('text');
    setTargetLang(selectedCourse.language === 'ar' ? 'ar' : 'fr');
    setGradeLevel(selectedCourse.gradeLevel ?? '12 ans');
    setExerciseText(selectedCourse.exerciseText ?? '');
    setHasExtractedFromImage(false);
    setExtractionSummary(null);
    setErrorMsg(null);
    setFollowUpHistory([]);
    setFollowUpError(null);
    setSavedCourseId(selectedCourse.id);
    setLesson({
      title: selectedCourse.title ?? '',
      subject: selectedCourse.subject ?? 'other',
      topic: selectedCourse.topic ?? '',
      concepts: Array.isArray(selectedCourse.concepts)
        ? selectedCourse.concepts
        : [],
      lessonCourse: selectedCourse.lessonCourse ?? {
        overview: '',
        corePrinciples: [],
        workedFormulaOrRule: '',
        commonPitfalls: [],
      },
      stepByStepExplanation: Array.isArray(selectedCourse.stepByStepExplanation)
        ? selectedCourse.stepByStepExplanation
        : [],
      resources: selectedCourse.resources,
    });
  }, [selectedCourse]);

  const safeExerciseText = typeof exerciseText === 'string' ? exerciseText : '';
  const safeFollowUpQuestion =
    typeof followUpQuestion === 'string' ? followUpQuestion : '';
  const samples = SAMPLE_EXERCISES[targetLang] ?? SAMPLE_EXERCISES.fr;

  const runImageExtraction = async (
    base64Data: string,
    mimeType: string,
    lang: AppLanguage
  ) => {
    setErrorMsg(null);
    setExtracting(true);
    try {
      const result = await apiFetch<ExtractedExerciseResult>(
        '/api/lessons/extract',
        {
          method: 'POST',
          body: JSON.stringify({
            imageBase64: base64Data,
            imageMimeType: mimeType,
            language: lang,
          }),
        }
      );
      setExerciseText(
        typeof result?.extractedText === 'string' ? result.extractedText : ''
      );
      setExtractionSummary(result?.interpretationSummary || null);
      setHasExtractedFromImage(Boolean(result?.extractedText));
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to extract exercise text from image.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg(
        language === 'ar'
          ? 'حجم الصورة يتجاوز 4 ميجابايت.'
          : 'La photo dépasse la limite de 4 Mo.'
      );
      return;
    }

    const mime = ['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
      ? file.type
      : 'image/jpeg';

    setErrorMsg(null);
    setImageMimeType(mime);
    setHasExtractedFromImage(false);
    setExtractionSummary(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setImagePreview(dataUrl);
        void runImageExtraction(dataUrl, mime, targetLang);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setExtractionSummary(null);
    setHasExtractedFromImage(false);
  };

  const handleGenerateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeExerciseText.trim()) {
      setErrorMsg(
        targetLang === 'ar'
          ? 'يرجى كتابة نص التمرين أو رفع صورة واضحة أولاً.'
          : "Veuillez saisir l'énoncé de l'exercice ou importer une photo d'abord."
      );
      return;
    }

    setErrorMsg(null);
    setGenerating(true);
    setFollowUpHistory([]);
    setFollowUpError(null);

    try {
      const data = await apiFetch<{
        lesson: ExerciseLessonPayload;
        savedCourse?: SavedAiCourse;
      }>('/api/lessons/generate', {
        method: 'POST',
        body: JSON.stringify({
          exerciseText: safeExerciseText.trim(),
          language: targetLang,
          gradeLevel,
        }),
      });
      setLesson(data.lesson ?? null);
      if (data.savedCourse) {
        const created = data.savedCourse;
        setSavedCourseId(created.id);
        setAiCourses((prev) => [
          created,
          ...prev.filter((item) => item.id !== created.id),
        ]);
        toast.success(copy.courseSavedNotice);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to generate lesson right now.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPhrase = async (
    kind: 'document' | 'youtube',
    phrase: string
  ) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(phrase);
      }
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lesson || !safeFollowUpQuestion.trim() || askingFollowUp) return;

    const cleanQuestion = safeFollowUpQuestion.trim();
    setFollowUpError(null);
    setAskingFollowUp(true);

    try {
      const data = await apiFetch<{ answer: string }>(
        '/api/lessons/follow-up',
        {
          method: 'POST',
          body: JSON.stringify({
            exerciseText: safeExerciseText,
            lesson,
            history: followUpHistory,
            question: cleanQuestion,
            language: targetLang,
          }),
        }
      );

      setFollowUpHistory((prev) => [
        ...prev,
        { role: 'user', content: cleanQuestion },
        { role: 'assistant', content: data.answer },
      ]);
      setFollowUpQuestion('');
    } catch (err: unknown) {
      setFollowUpError(
        err instanceof Error
          ? err.message
          : 'Unable to answer follow-up question.'
      );
    } finally {
      setAskingFollowUp(false);
    }
  };

  const renderResourceCard = (resource: VerifiedResourceItem) => {
    const isYoutube = resource.kind === 'youtube';
    const hasVerifiedLink =
      resource.verified && isSafeExternalHref(resource.url);
    const isCopied = copiedKey === resource.kind;

    return (
      <div
        key={resource.kind}
        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 p-4"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            {isYoutube ? (
              <Youtube className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : (
              <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
            <span>
              {isYoutube ? copy.lessonAIYoutubeTitle : copy.lessonAIDocTitle}
            </span>
          </div>

          {hasVerifiedLink && resource.url ? (
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                {resource.title || getDisplayHost(resource.url)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {getDisplayHost(resource.url)}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span>{copy.lessonAISearchPhraseLabel}</span>
              </p>
              <p className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 select-all">
                {resource.searchPhrase}
              </p>
            </div>
          )}
        </div>

        <div className="pt-1">
          {hasVerifiedLink && resource.url ? (
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span>{copy.lessonAIOpenResource}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                void handleCopyPhrase(resource.kind, resource.searchPhrase)
              }
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{copy.lessonAICopiedPhrase}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copy.lessonAICopyPhrase}</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {copy.lessonAITitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {copy.lessonAISubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCourses && (
            <Button variant="outline" size="sm" onClick={onOpenCourses}>
              <BookOpen className="h-4 w-4" />
              <span>{copy.backToCoursesBtn}</span>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onBack}>
            {copy.backToDashboard}
          </Button>
        </div>
      </div>

      {/* Saved AI courses quick library */}
      {aiCourses.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.savedAiCoursesTitle}
            </p>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {aiCourses.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {aiCourses.slice(0, 3).map((saved) => {
              const active = savedCourseId === saved.id;
              return (
                <button
                  key={saved.id}
                  type="button"
                  onClick={() => {
                    if (onSelectCourse) {
                      onSelectCourse(saved.id);
                    }
                  }}
                  className={`text-start rounded-2xl border p-4 transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 hover:border-emerald-400 dark:hover:border-emerald-600'
                  }`}
                >
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {SUBJECT_LABELS[saved.subject as SubjectId]?.[language] ??
                      saved.subject}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white truncate">
                    {saved.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {saved.topic}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick sample prompts */}
      <section className="space-y-2.5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {copy.samplesTitle}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {samples.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setMode('text');
                setTargetLang(sample.language);
                setGradeLevel(sample.gradeLevel);
                setExerciseText(sample.promptText);
                setErrorMsg(null);
              }}
              className="text-start rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-4 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {SUBJECT_LABELS[sample.subject][language]}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                {sample.promptText}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Input Card */}
      <Card>
        <CardContent className="p-4 pt-4 sm:p-7 sm:pt-7">
          <form onSubmit={handleGenerateLesson} className="space-y-5">
            {/* Input mode toggle + Language + Grade level */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {language === 'ar' ? 'طريقة الإدخال' : 'Mode d’entrée'}
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('text')}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'text'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <TypeIcon className="h-3.5 w-3.5" />
                    <span>{copy.lessonAIModeText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('image')}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'image'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{copy.lessonAIModeImage}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {copy.languageLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setTargetLang('fr')}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      targetLang === 'fr'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Français
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetLang('ar')}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      targetLang === 'ar'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    العربية
                  </button>
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="lesson-grade-level"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  {copy.ageLevelLabel}
                </label>
                <Input
                  id="lesson-grade-level"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="12 ans / 5ème"
                />
              </div>
            </div>

            {/* Image Upload Section (when image mode active or preview exists) */}
            {mode === 'image' && (
              <div className="space-y-3">
                {imagePreview ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                    <img
                      src={imagePreview}
                      alt="Uploaded exercise preview"
                      className="max-h-60 w-full rounded-xl object-contain"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={extracting}
                        onClick={() =>
                          void runImageExtraction(
                            imagePreview,
                            imageMimeType,
                            targetLang
                          )
                        }
                      >
                        {extracting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>{copy.lessonAIReextractBtn}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={extracting}
                        onClick={handleClearImage}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{copy.photoRemove}</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-5 text-center hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors">
                    <Camera className="h-6 w-6 text-slate-500 dark:text-slate-400" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {copy.lessonAIModeImage}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {copy.photoHelp}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}

                {extracting && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm font-medium text-blue-800 dark:text-blue-200"
                  >
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>{copy.lessonAIExtracting}</span>
                  </div>
                )}
              </div>
            )}

            {/* Exercise Text / Review & Edit Extracted Text */}
            {(mode === 'text' || hasExtractedFromImage || safeExerciseText.trim().length > 0) && (
              <div className="space-y-2">
                <div className="flex flex-col gap-0.5">
                  <label
                    htmlFor="lesson-exercise-text"
                    className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {hasExtractedFromImage
                      ? copy.lessonAIReviewTitle
                      : copy.promptLabel}
                  </label>
                  {hasExtractedFromImage && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {copy.lessonAIReviewHelp}
                    </p>
                  )}
                </div>

                {hasExtractedFromImage && extractionSummary && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                    {extractionSummary}
                  </div>
                )}

                <Textarea
                  id="lesson-exercise-text"
                  value={safeExerciseText}
                  onChange={(e) => setExerciseText(e.target.value)}
                  placeholder={copy.promptPlaceholder}
                  dir={targetLang === 'ar' ? 'rtl' : 'ltr'}
                  rows={4}
                />
              </div>
            )}

            {errorMsg && (
              <div
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300"
                role="alert"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto"
                disabled={generating || extracting || !safeExerciseText.trim()}
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{copy.lessonAIGenerating}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{copy.lessonAIGenerateBtn}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Generated Lesson Output */}
      {lesson && (
        <div
          className="space-y-6"
          dir={targetLang === 'ar' ? 'rtl' : 'ltr'}
        >
          {/* Topic & Identified Concepts */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span className="text-emerald-700 dark:text-emerald-400">
                  {SUBJECT_LABELS[lesson.subject as SubjectId]?.[language] ??
                    lesson.subject}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {copy.lessonAITopicLabel}: {lesson.topic}
                </span>
              </div>
              <CardTitle className="text-xl sm:text-2xl text-slate-900 dark:text-white">
                {lesson.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {copy.lessonAIConceptsTitle}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(lesson.concepts ?? []).map((concept, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-4 space-y-1"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {concept.name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {concept.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Structured Course */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <BookOpen className="h-5 w-5" />
                <CardTitle className="text-lg sm:text-xl">
                  {copy.lessonAICourseTitle}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {lesson.lessonCourse?.overview ?? ''}
              </p>

              <div className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-4 space-y-1.5">
                <p className="text-xs font-bold text-blue-800 dark:text-blue-300">
                  {copy.lessonAIFormulaLabel}
                </p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white whitespace-pre-line">
                  {lesson.lessonCourse?.workedFormulaOrRule ?? ''}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {copy.lessonAIPrinciplesLabel}
                  </p>
                  <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {(lesson.lessonCourse?.corePrinciples ?? []).map((item, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 leading-relaxed"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    {copy.lessonAIPitfallsLabel}
                  </p>
                  <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {(lesson.lessonCourse?.commonPitfalls ?? []).map((pitfall, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 px-3.5 py-2.5 leading-relaxed"
                      >
                        {pitfall}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step-by-Step Application */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <ListChecks className="h-5 w-5" />
                <CardTitle className="text-lg sm:text-xl">
                  {copy.lessonAIStepsTitle}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {(lesson.stepByStepExplanation ?? []).map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {step.stepNumber}. {step.heading}
                    </h4>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {copy.lessonAIConceptApplied}: {step.conceptApplied}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {step.explanation}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Verified Learning Resources */}
          {lesson.resources && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg sm:text-xl">
                  {copy.lessonAIResourcesTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {lesson.resources.document &&
                  renderResourceCard(lesson.resources.document)}
                {lesson.resources.youtube &&
                  renderResourceCard(lesson.resources.youtube)}
              </CardContent>
            </Card>
          )}

          {/* Follow-up Questions */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <MessageCircleQuestion className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <CardTitle className="text-lg sm:text-xl">
                  {copy.lessonAIFollowUpTitle}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {followUpHistory.length > 0 && (
                <div className="space-y-3">
                  {followUpHistory.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-4 text-sm leading-relaxed whitespace-pre-line ${
                        turn.role === 'user'
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <p className="mb-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                        {turn.role === 'user'
                          ? copy.lessonAIStudentLabel
                          : copy.lessonAITutorLabel}
                      </p>
                      <p>{turn.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {followUpError && (
                <div
                  className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{followUpError}</span>
                </div>
              )}

              <form
                onSubmit={handleFollowUpSubmit}
                className="flex flex-col gap-2 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <Input
                    value={safeFollowUpQuestion}
                    onChange={(e) => setFollowUpQuestion(e.target.value)}
                    placeholder={copy.lessonAIFollowUpPlaceholder}
                    disabled={askingFollowUp}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={askingFollowUp || !safeFollowUpQuestion.trim()}
                >
                  {askingFollowUp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{copy.lessonAIFollowUpSending}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>{copy.lessonAIFollowUpSend}</span>
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
