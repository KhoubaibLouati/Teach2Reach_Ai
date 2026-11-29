import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { EducationalBackground } from './components/EducationalBackground';
import { LandingView } from './components/LandingView';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentCoursesView } from './components/StudentCoursesView';
import { ExerciseUploadView } from './components/ExerciseUploadView';
import { ExerciseLessonView } from './components/ExerciseLessonView';
import { GuidedLearningView } from './components/GuidedLearningView';
import { ParentDashboard } from './components/ParentDashboard';
import { Button } from './components/ui/button';
import { UI_COPY } from './lib/i18n';
import type { CourseModule, GuidedExercise, SubjectId } from './types/app';

function usePathRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, replace = false) => {
    if (window.location.pathname === to) return;
    if (replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
  }, []);

  return { pathname, navigate };
}

function StudentExperience({
  pathname,
  navigate,
}: {
  pathname: string;
  navigate: (to: string, replace?: boolean) => void;
}) {
  const {
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    logout,
    exercises,
    setExercises,
    aiCourses,
    apiFetch,
  } = useAuth();

  const copy = UI_COPY[language];
  const [coursePrefill, setCoursePrefill] = useState<{
    subject: SubjectId;
    promptText: string;
  } | null>(null);

  // Enforce student route boundaries
  useEffect(() => {
    if (!pathname.startsWith('/student/')) {
      navigate('/student/dashboard', true);
    }
  }, [pathname, navigate]);

  const exerciseMatch = pathname.match(/^\/student\/exercise\/(\d+)$/);
  const activeExerciseId = exerciseMatch ? Number(exerciseMatch[1]) : null;
  const activeExercise =
    exercises.find((e) => e.id === activeExerciseId) ?? null;

  const lessonMatch = pathname.match(/^\/student\/lesson\/(\d+)$/);
  const activeSavedCourseId = lessonMatch ? Number(lessonMatch[1]) : null;
  const activeSavedCourse =
    aiCourses.find((c) => c.id === activeSavedCourseId) ?? null;

  const isDashboard = pathname === '/student/dashboard';
  const isCourses = pathname === '/student/courses';
  const isLesson = pathname === '/student/lesson' || Boolean(lessonMatch);
  const isUpload = pathname === '/student/upload';
  const isGuided = Boolean(exerciseMatch);

  const handleOpenExercise = (exercise: GuidedExercise) => {
    navigate(`/student/exercise/${exercise.id}`);
  };

  const handleExerciseCreated = (exercise: GuidedExercise) => {
    setCoursePrefill(null);
    setExercises((prev) => [exercise, ...prev]);
    navigate(`/student/exercise/${exercise.id}`);
  };

  const handleExerciseUpdated = (updated: GuidedExercise) => {
    setExercises((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleRetryExercise = async (exerciseId: number) => {
    try {
      const data = await apiFetch<{ exercise: GuidedExercise }>(
        `/api/exercises/${exerciseId}/retry`,
        { method: 'POST' }
      );
      handleExerciseCreated(data.exercise);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to start practice mode'
      );
    }
  };

  const handleDeleteExercise = async (exerciseId: number) => {
    try {
      await apiFetch(`/api/exercises/${exerciseId}`, { method: 'DELETE' });
      setExercises((prev) => prev.filter((item) => item.id !== exerciseId));
      if (activeExerciseId === exerciseId) {
        navigate('/student/dashboard');
      }
      toast.success(
        language === 'ar' ? 'تم حذف التمرين' : 'Exercice supprimé'
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to delete exercise'
      );
    }
  };

  const handlePracticeCourse = (course: CourseModule) => {
    setCoursePrefill({
      subject: course.subject,
      promptText: course.starterPrompt[language],
    });
    navigate('/student/upload');
  };

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-10">
      <EducationalBackground />

      {/* Student Top Bar: 3 zones */}
      <header className="sticky top-0 z-30 border-b border-emerald-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl xl:max-w-7xl items-center justify-between gap-3 sm:gap-6 lg:gap-8 px-3.5 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/student/dashboard')}
            className="min-w-0 truncate text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white cursor-pointer"
          >
            {copy.brand}
          </button>

          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-xs md:text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => navigate('/student/dashboard')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${
                isDashboard
                  ? 'text-slate-900 dark:text-white font-bold underline underline-offset-8 decoration-emerald-600 decoration-2'
                  : ''
              }`}
            >
              {copy.navDashboard}
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/courses')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${
                isCourses
                  ? 'text-slate-900 dark:text-white font-bold underline underline-offset-8 decoration-emerald-600 decoration-2'
                  : ''
              }`}
            >
              {copy.navCourses}
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/lesson')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${
                isLesson
                  ? 'text-slate-900 dark:text-white font-bold underline underline-offset-8 decoration-emerald-600 decoration-2'
                  : ''
              }`}
            >
              {copy.navLessonAI}
            </button>
            <button
              type="button"
              onClick={() => {
                setCoursePrefill(null);
                navigate('/student/upload');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${
                isUpload
                  ? 'text-slate-900 dark:text-white font-bold underline underline-offset-8 decoration-emerald-600 decoration-2'
                  : ''
              }`}
            >
              {copy.navUpload}
            </button>
          </nav>

          <div className="shrink-0">
            <Button variant="outline" size="sm" onClick={logout}>
              {copy.navSignOut}
            </Button>
          </div>
        </div>
      </header>

      {/* Student Sub-Toolbar */}
      <div className="mx-auto flex max-w-6xl xl:max-w-7xl flex-wrap items-center justify-between gap-3 px-3.5 pt-4 sm:pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <GraduationCap className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {language === 'ar'
              ? 'مساحة الطالب · التعلّم الموجّه'
              : 'Espace Élève · Apprentissage guidé'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? copy.lightModeLabel : copy.darkModeLabel}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <div
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1"
            role="group"
            aria-label="Language toggle"
          >
            <button
              type="button"
              onClick={() => setLanguage('fr')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'fr'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Français
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'ar'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </div>

      {/* Student Content */}
      <main className="mx-auto max-w-6xl xl:max-w-7xl px-3.5 py-5 sm:px-6 sm:py-6">
        {isCourses && (
          <StudentCoursesView
            onPracticeCourse={handlePracticeCourse}
            onOpenSavedCourse={(courseId) =>
              navigate(`/student/lesson/${courseId}`)
            }
            onCreateAiCourse={() => navigate('/student/lesson')}
          />
        )}

        {isLesson && (
          <ExerciseLessonView
            selectedCourse={activeSavedCourse}
            onSelectCourse={(courseId) =>
              navigate(`/student/lesson/${courseId}`)
            }
            onOpenCourses={() => navigate('/student/courses')}
            onBack={() => navigate('/student/dashboard')}
          />
        )}

        {isUpload && (
          <ExerciseUploadView
            initialPrefill={coursePrefill}
            onCreated={handleExerciseCreated}
            onCancel={() => navigate('/student/dashboard')}
          />
        )}

        {isGuided && activeExercise && (
          <GuidedLearningView
            exercise={activeExercise}
            onExerciseUpdated={handleExerciseUpdated}
            onRetryCreated={handleExerciseCreated}
            onBack={() => navigate('/student/dashboard')}
          />
        )}

        {(isDashboard || (isGuided && !activeExercise)) && (
          <StudentDashboard
            onStartNew={() => {
              setCoursePrefill(null);
              navigate('/student/upload');
            }}
            onOpenLessonAI={() => navigate('/student/lesson')}
            onOpenExercise={handleOpenExercise}
            onRetryExercise={handleRetryExercise}
            onDeleteExercise={handleDeleteExercise}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (Student Only) */}
      <nav
        aria-label="Student mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid min-h-16 grid-cols-4 items-center border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => navigate('/student/dashboard')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            isDashboard || isGuided
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="truncate max-w-[82px]">{copy.navDashboard}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/student/courses')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            isCourses
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span className="truncate max-w-[82px]">{copy.navCourses}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/student/lesson')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            isLesson
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Sparkles className="h-5 w-5" />
          <span className="truncate max-w-[82px]">{copy.navLessonAI}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCoursePrefill(null);
            navigate('/student/upload');
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            isUpload
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <PlusCircle className="h-5 w-5" />
          <span className="truncate max-w-[82px]">{copy.navUpload}</span>
        </button>
      </nav>
    </div>
  );
}

function ParentExperience({
  pathname,
  navigate,
}: {
  pathname: string;
  navigate: (to: string, replace?: boolean) => void;
}) {
  const { language, setLanguage, darkMode, toggleDarkMode, logout } = useAuth();
  const copy = UI_COPY[language];

  // Enforce strict Parent-only route (/parent/dashboard)
  useEffect(() => {
    if (pathname !== '/parent/dashboard') {
      navigate('/parent/dashboard', true);
    }
  }, [pathname, navigate]);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-12 transition-colors duration-200">
      {/* Executive Parent Top Bar: 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl xl:max-w-7xl items-center justify-between gap-3 sm:gap-6 lg:gap-8 px-3.5 py-2.5 sm:py-3 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/parent/dashboard')}
            className="min-w-0 truncate text-base sm:text-lg font-extrabold tracking-tight text-indigo-950 dark:text-white cursor-pointer"
          >
            {copy.parentBrand}
          </button>

          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-xs md:text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#overview"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.parentNavOverview}
            </a>
            <a
              href="#children"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.parentNavChildren}
            </a>
            <a
              href="#notifications"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.parentNavNotifications}
            </a>
          </nav>

          <div className="shrink-0">
            <Button variant="outline" size="sm" onClick={logout}>
              {copy.navSignOut}
            </Button>
          </div>
        </div>
      </header>

      {/* Parent Sub-Toolbar */}
      <div className="mx-auto flex max-w-6xl xl:max-w-7xl flex-wrap items-center justify-between gap-3 px-3.5 pt-4 sm:pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {language === 'ar'
              ? 'حساب ولي الأمر · المتابعة فقط'
              : 'Compte Parent · Suivi uniquement'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? copy.lightModeLabel : copy.darkModeLabel}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <div
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1"
            role="group"
            aria-label="Language toggle"
          >
            <button
              type="button"
              onClick={() => setLanguage('fr')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'fr'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Français
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'ar'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Section Jump Bar (Parent Only) */}
      <nav
        aria-label="Parent quick sections"
        className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-3.5 pt-3 pb-1 md:hidden"
      >
        <a
          href="#overview"
          className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
        >
          {copy.parentNavOverview}
        </a>
        <a
          href="#children"
          className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
        >
          {copy.parentNavChildren}
        </a>
        <a
          href="#notifications"
          className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
        >
          {copy.parentNavNotifications}
        </a>
      </nav>

      <main className="mx-auto max-w-6xl xl:max-w-7xl px-3.5 py-5 sm:px-6 sm:py-6">
        <ParentDashboard />
      </main>
    </div>
  );
}

function AppShell() {
  const { firebaseUser, profile, loading } = useAuth();
  const { pathname, navigate } = usePathRouter();

  useEffect(() => {
    if (!loading && !firebaseUser && pathname !== '/') {
      navigate('/', true);
    }
  }, [loading, firebaseUser, pathname, navigate]);

  if (loading || (firebaseUser && !profile)) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <EducationalBackground />
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <LandingView />;
  }

  if (profile.role === 'parent') {
    return <ParentExperience pathname={pathname} navigate={navigate} />;
  }

  return <StudentExperience pathname={pathname} navigate={navigate} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-center" richColors />
      <AppShell />
    </AuthProvider>
  );
}
