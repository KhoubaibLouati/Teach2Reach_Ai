import React, { useState } from 'react';
import { Camera, Loader2, Sparkles, X } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input, Textarea } from './ui/input';
import { useAuth } from '../contexts/AuthContext';
import { SAMPLE_EXERCISES, SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import type { AppLanguage, GuidedExercise, SubjectId } from '../types/app';

interface ExerciseUploadViewProps {
  initialPrefill?: { subject: SubjectId; promptText: string } | null;
  onCreated: (exercise: GuidedExercise) => void;
  onCancel: () => void;
}

const SUBJECT_KEYS: SubjectId[] = [
  'math',
  'science',
  'french',
  'arabic',
  'history',
  'other',
];

export function ExerciseUploadView({
  initialPrefill,
  onCreated,
  onCancel,
}: ExerciseUploadViewProps) {
  const { language, profile, apiFetch } = useAuth();
  const copy = UI_COPY[language];

  const [subject, setSubject] = useState<SubjectId>(
    initialPrefill?.subject ?? 'math'
  );
  const [targetLang, setTargetLang] = useState<AppLanguage>(language);
  const [gradeLevel, setGradeLevel] = useState<string>(
    profile ? `${profile.studentAge} ans` : '12 ans'
  );
  const [promptText, setPromptText] = useState(
    initialPrefill?.promptText ?? ''
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const samples = SAMPLE_EXERCISES[targetLang];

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
    setErrorMsg(null);
    setImageMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const data = await apiFetch<{ exercise: GuidedExercise }>(
        '/api/exercises/analyze',
        {
          method: 'POST',
          body: JSON.stringify({
            subject,
            language: targetLang,
            gradeLevel,
            promptText,
            imageBase64: imagePreview,
            imageMimeType,
          }),
        }
      );
      onCreated(data.exercise);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to analyze exercise right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {copy.uploadPageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {copy.uploadPageSubtitle}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {copy.backToDashboard}
        </Button>
      </div>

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
                setSubject(sample.subject);
                setTargetLang(sample.language);
                setGradeLevel(sample.gradeLevel);
                setPromptText(sample.promptText);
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

      <Card>
        <CardContent className="p-4 pt-4 sm:p-7 sm:pt-7">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Subject selector */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                {copy.subjectLabel}
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {SUBJECT_KEYS.map((key) => {
                  const active = subject === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSubject(key)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {SUBJECT_LABELS[key][language]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language + Age row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {copy.languageLabel}
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setTargetLang('fr')}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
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
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      targetLang === 'ar'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    العربية
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="grade-level-input"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  {copy.ageLevelLabel}
                </label>
                <Input
                  id="grade-level-input"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="12 ans / 5ème"
                />
              </div>
            </div>

            {/* Exercise Prompt */}
            <div className="space-y-2">
              <label
                htmlFor="exercise-prompt"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                {copy.promptLabel}
              </label>
              <Textarea
                id="exercise-prompt"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder={copy.promptPlaceholder}
                dir={targetLang === 'ar' ? 'rtl' : 'ltr'}
              />
            </div>

            {/* Optional Homework Photo Upload */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                {copy.photoLabel}
              </label>
              {imagePreview ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3">
                  <img
                    src={imagePreview}
                    alt="Uploaded homework preview"
                    className="max-h-64 w-full rounded-xl object-contain"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setImagePreview(null)}
                    className="mt-3"
                  >
                    <X className="h-4 w-4" />
                    <span>{copy.photoRemove}</span>
                  </Button>
                </div>
              ) : (
                <label className="flex min-h-[100px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-4 text-center hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors">
                  <Camera className="h-6 w-6 text-slate-500 dark:text-slate-400" />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {copy.photoLabel}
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
            </div>

            {errorMsg && (
              <div
                className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300"
                role="alert"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={submitting}
                className="w-full sm:w-auto"
              >
                {copy.backToDashboard}
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{copy.analyzingBtn}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{copy.analyzeSubmitBtn}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
