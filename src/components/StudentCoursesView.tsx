import { useState } from 'react';
import { ArrowRight, BookOpen, Calculator } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useAuth } from '../contexts/AuthContext';
import { COURSE_CATALOG, SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import type { CourseModule, SubjectId } from '../types/app';

interface StudentCoursesViewProps {
  onPracticeCourse: (course: CourseModule) => void;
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
}: StudentCoursesViewProps) {
  const { language } = useAuth();
  const copy = UI_COPY[language];
  const isRtl = language === 'ar';
  const [filter, setFilter] = useState<'all' | SubjectId>('all');

  const visibleCourses =
    filter === 'all'
      ? COURSE_CATALOG
      : COURSE_CATALOG.filter((c) => c.subject === filter);

  return (
    <div className="space-y-6">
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
          className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1"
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
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleCourses.map((course) => (
          <Card key={course.id} className="flex flex-col justify-between">
            <CardContent className="p-6 pt-6 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {SUBJECT_LABELS[course.subject][language]}
                  </span>
                  <span className="tabular-nums">{course.ageRange}</span>
                </div>

                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-start gap-2">
                  <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>{course.title[language]}</span>
                </h2>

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
    </div>
  );
}
