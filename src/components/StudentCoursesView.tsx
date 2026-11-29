import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useAuth } from '../contexts/AuthContext';
import { COURSE_CATALOG, SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import type { CourseModule, SavedAiCourse, SubjectId } from '../types/app';

interface StudentCoursesViewProps {
  onPracticeCourse: (course: CourseModule) => void;
  onOpenSavedCourse: (courseId: number) => void;
  onCreateAiCourse: () => void;
}

const FILTER_SUBJECTS: Array<'all' | SubjectId> = [
  'all',
  'math',
  'science',
  'french',
  'arabic',
];

export function StudentCoursesView({
  onPracticeCourse,
  onOpenSavedCourse,
  onCreateAiCourse,
}: StudentCoursesViewProps) {
  const { language, aiCourses, setAiCourses, apiFetch } = useAuth();
  const copy = UI_COPY[language];
  const isRtl = language === 'ar';
  const [filter, setFilter] = useState<'all' | SubjectId>('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const visibleReferenceCourses =
    filter === 'all'
      ? COURSE_CATALOG
      : COURSE_CATALOG.filter((c) => c.subject === filter);

  const visibleAiCourses =
    filter === 'all'
      ? aiCourses
      : aiCourses.filter((c) => c.subject === filter);

  const handlePracticeSavedCourse = (saved: SavedAiCourse) => {
    const subject: SubjectId = (
      ['math', 'science', 'french', 'arabic', 'history', 'other'].includes(
        saved.subject
      )
        ? saved.subject
        : 'other'
    ) as SubjectId;

    onPracticeCourse({
      id: `ai-course-${saved.id}`,
      subject,
      ageRange: saved.gradeLevel,
      title: {
        fr: saved.title,
        ar: saved.title,
      },
      summary: {
        fr: saved.lessonCourse.overview,
        ar: saved.lessonCourse.overview,
      },
      keyFormula: {
        fr: saved.lessonCourse.workedFormulaOrRule,
        ar: saved.lessonCourse.workedFormulaOrRule,
      },
      starterPrompt: {
        fr: saved.exerciseText,
        ar: saved.exerciseText,
      },
    });
  };

  const handleDeleteSavedCourse = async (courseId: number) => {
    setDeletingId(courseId);
    try {
      await apiFetch(`/api/courses/${courseId}`, { method: 'DELETE' });
      setAiCourses((prev) => prev.filter((item) => item.id !== courseId));
      toast.success(
        language === 'ar' ? 'تم حذف الدرس المحفوظ' : 'Cours IA supprimé'
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to delete saved course'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {copy.coursesTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {copy.coursesSubtitle}
          </p>
        </div>

        {/* Interactive subject filter tabs */}
        <div
          className="flex w-full sm:w-auto sm:inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1"
          role="group"
          aria-label="Course subject filter"
        >
          {FILTER_SUBJECTS.map((subj) => {
            const active = filter === subj;
            const label =
              subj === 'all'
                ? language === 'ar'
                  ? 'الكل'
                  : 'Tout'
                : SUBJECT_LABELS[subj][language];
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setFilter(subj)}
                className={`min-h-[36px] flex-1 sm:flex-initial rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved AI Courses Database Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{copy.savedAiCoursesTitle}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                ({visibleAiCourses.length})
              </span>
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {copy.savedAiCoursesSubtitle}
            </p>
          </div>

          <Button
            type="button"
            variant="cobalt"
            size="sm"
            onClick={onCreateAiCourse}
            className="w-full sm:w-auto"
          >
            <Sparkles className="h-4 w-4" />
            <span>{copy.createAiCourseBtn}</span>
          </Button>
        </div>

        {visibleAiCourses.length === 0 ? (
          <Card>
            <CardContent className="p-5 pt-5 sm:p-6 sm:pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {copy.savedAiCoursesEmpty}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCreateAiCourse}
                className="w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                <span>{copy.createAiCourseBtn}</span>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleAiCourses.map((saved) => {
              const subjectLabel =
                SUBJECT_LABELS[saved.subject as SubjectId]?.[language] ??
                saved.subject;
              const dateLabel = new Date(saved.createdAt).toLocaleDateString(
                language === 'ar' ? 'ar-TN-u-nu-latn' : 'fr-FR',
                { month: 'short', day: 'numeric' }
              );

              return (
                <Card key={saved.id} className="flex flex-col justify-between">
                  <CardContent className="p-6 pt-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {subjectLabel}
                        </span>
                        <span className="tabular-nums">
                          {saved.gradeLevel} · {dateLabel}
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-start gap-2">
                        <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{saved.title}</span>
                      </h3>

                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {saved.topic}
                      </p>

                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {saved.lessonCourse.overview}
                      </p>

                      {saved.lessonCourse.workedFormulaOrRule && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="line-clamp-2">
                            {saved.lessonCourse.workedFormulaOrRule}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="default"
                        className="flex-1"
                        onClick={() => onOpenSavedCourse(saved.id)}
                      >
                        <span>{copy.openSavedCourseBtn}</span>
                        <ArrowRight
                          className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                        />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        title={copy.practiceCourseBtn}
                        aria-label={copy.practiceCourseBtn}
                        onClick={() => handlePracticeSavedCourse(saved)}
                      >
                        <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === saved.id}
                        aria-label={copy.deleteBtn}
                        onClick={() => void handleDeleteSavedCourse(saved.id)}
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
      </section>

      {/* Reference Course Catalog */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          {copy.referenceCoursesTitle}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleReferenceCourses.map((course) => (
            <Card key={course.id} className="flex flex-col justify-between">
              <CardContent className="p-6 pt-6 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {SUBJECT_LABELS[course.subject][language]}
                    </span>
                    <span className="tabular-nums">{course.ageRange}</span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-start gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{course.title[language]}</span>
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {course.summary[language]}
                  </p>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-mono-tabular">
                      {course.keyFormula[language]}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="default"
                  className="w-full"
                  onClick={() => onPracticeCourse(course)}
                >
                  <span>{copy.practiceCourseBtn}</span>
                  <ArrowRight
                    className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                  />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
