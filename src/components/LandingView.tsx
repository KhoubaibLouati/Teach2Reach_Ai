import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { EducationalBackground } from './EducationalBackground';
import { useAuth } from '../contexts/AuthContext';
import { HERO_ILLUSTRATION_URL, STEP_NAMES, UI_COPY } from '../lib/i18n';

export function LandingView() {
  const {
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    signInWithGoogle,
    authError,
  } = useAuth();
  const copy = UI_COPY[language];
  const steps = STEP_NAMES[language];
  const isRtl = language === 'ar';

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100">
      <EducationalBackground />

      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl xl:max-w-7xl items-center justify-between gap-3 sm:gap-6 lg:gap-8 px-3.5 py-2.5 sm:py-3 sm:px-6">
          <span className="min-w-0 truncate text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            {copy.brand}
          </span>

          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-xs md:text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#method"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.landingStepsPreviewTitle}
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.landingFeature2Title}
            </a>
            <a
              href="#parents"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navParent}
            </a>
          </nav>

          <div className="shrink-0">
            <Button
              onClick={() => signInWithGoogle('student')}
              size="sm"
              className="px-3 text-xs sm:px-4 sm:text-sm"
            >
              {copy.signInCta}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl xl:max-w-7xl px-3.5 py-6 sm:px-6 sm:py-10 lg:py-14 space-y-12 sm:space-y-16">
        {/* Hero Split */}
        <section className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              {/* Workspace toolbar language + theme switch */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {copy.landingKicker}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    aria-label={
                      darkMode ? copy.lightModeLabel : copy.darkModeLabel
                    }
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
                    aria-label="Language selector"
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

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl leading-[1.15] [text-wrap:balance]">
                {copy.landingTitle}
              </h1>

              <p className="max-w-xl text-base text-slate-600 dark:text-slate-300 leading-relaxed sm:text-lg">
                {copy.landingSubtitle}
              </p>
            </div>

            {/* Distinct Role Entry Cards */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white/95 dark:bg-slate-900/95 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{copy.studentRoleCardTitle}</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {copy.studentRoleCardDesc}
                    </p>
                  </div>
                  <Button
                    onClick={() => signInWithGoogle('student')}
                    size="sm"
                    className="w-full"
                  >
                    <span>{copy.signInCta}</span>
                    <ArrowRight
                      className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                    />
                  </Button>
                </div>

                <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-slate-50/95 dark:bg-slate-900/95 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      <span>{copy.parentRoleCardTitle}</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {copy.parentRoleCardDesc}
                    </p>
                  </div>
                  <Button
                    variant="cobalt"
                    onClick={() => signInWithGoogle('parent')}
                    size="sm"
                    className="w-full bg-indigo-600 hover:bg-indigo-500 shadow-[0_3px_0_0_#3730a3]"
                  >
                    <span>{copy.signInParentCta}</span>
                    <ArrowRight
                      className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                    />
                  </Button>
                </div>
              </div>

              {authError && (
                <p
                  className="text-sm font-medium text-rose-600 dark:text-rose-400"
                  role="alert"
                >
                  {authError}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 sm:p-3">
              <div className="relative h-full min-h-[210px] sm:min-h-[280px] lg:min-h-[340px] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-blue-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800">
                <img
                  src={HERO_ILLUSTRATION_URL}
                  alt="Student solving homework step by step with Teach2Reach AI"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6-Step Guided Flow Showcase */}
        <section id="method" className="space-y-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {copy.landingStepsPreviewTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? 'كل خطوة تظهر منفصلة مع مؤقّت 30 ثانية ومكافأة XP'
                : 'Chaque étape est affichée séparément avec minuteur de 30s et bonus XP'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {steps.map((label, idx) => (
              <Card
                key={label}
                className={
                  idx === 0
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : ''
                }
              >
                <CardContent className="p-4 pt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {copy.stepProgressLabel} 0{idx + 1}
                    </span>
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {label}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 3 Core Pillars */}
        <section id="features" className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="p-6 pt-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                <BookOpenCheck className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {copy.landingFeature1Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.landingFeature1Body}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 pt-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {copy.landingFeature2Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.landingFeature2Body}
              </p>
            </CardContent>
          </Card>

          <Card id="parents">
            <CardContent className="p-6 pt-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {copy.landingFeature3Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.landingFeature3Body}
              </p>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
