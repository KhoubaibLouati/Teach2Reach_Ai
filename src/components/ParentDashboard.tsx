import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Progress } from './ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { SUBJECT_LABELS, UI_COPY } from '../lib/i18n';
import { formatDuration } from '../lib/utils';
import type {
  ParentSummaryResponse,
  StudentProfile,
  SubjectId,
} from '../types/app';

export function ParentDashboard() {
  const { language, profile, apiFetch, setProfile } = useAuth();
  const copy = UI_COPY[language];

  const [summary, setSummary] = useState<ParentSummaryResponse | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [childEmailInput, setChildEmailInput] = useState('');
  const [linkingChild, setLinkingChild] = useState(false);

  const [parentEmail, setParentEmail] = useState(profile?.parentEmail ?? '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  const loadSummary = useCallback(
    async (studentIdOverride?: number | null) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const targetId =
          studentIdOverride !== undefined
            ? studentIdOverride
            : selectedStudentId;
        const query = targetId ? `?studentId=${targetId}` : '';
        const data = await apiFetch<ParentSummaryResponse>(
          `/api/parent/summary${query}`
        );
        setSummary(data);
        if (!targetId && data.student?.id) {
          setSelectedStudentId(data.student.id);
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load parent summary'
        );
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, selectedStudentId]
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleLinkChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childEmailInput.trim()) return;
    setLinkingChild(true);
    try {
      const res = await apiFetch<{
        linkedStudent: { id: number; displayName: string };
      }>('/api/parent/children', {
        method: 'POST',
        body: JSON.stringify({ studentEmail: childEmailInput.trim() }),
      });
      setChildEmailInput('');
      toast.success(
        `${res.linkedStudent.displayName} ${
          language === 'ar' ? 'تم ربطه بنجاح' : 'lié avec succès'
        }`
      );
      setSelectedStudentId(res.linkedStudent.id);
      await loadSummary(res.linkedStudent.id);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to link child account'
      );
    } finally {
      setLinkingChild(false);
    }
  };

  const handleUnlinkChild = async (studentId: number) => {
    try {
      await apiFetch(`/api/parent/children/${studentId}`, {
        method: 'DELETE',
      });
      setSelectedStudentId(null);
      await loadSummary(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to unlink child'
      );
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiFetch<{ user: StudentProfile }>('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          parentEmail: parentEmail.trim() || null,
        }),
      });
      setProfile(res.user);
      toast.success(
        language === 'ar' ? 'تم حفظ الإعدادات' : 'Paramètres enregistrés'
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save settings'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendReport = async () => {
    setSendingEmail(true);
    setEmailNotice(null);
    try {
      const res = await apiFetch<{
        sent: boolean;
        reason?: string;
        recipient?: string;
      }>('/api/parent/send-report', {
        method: 'POST',
        body: JSON.stringify({
          recipientEmail: parentEmail.trim() || profile?.email,
          studentId: summary?.student?.id,
          language,
        }),
      });
      if (res.sent) {
        toast.success(`${copy.emailSentSuccess} (${res.recipient})`);
      } else if (res.reason === 'RESEND_NOT_CONFIGURED') {
        setEmailNotice(copy.emailNotConfigured);
      } else {
        toast.error(res.reason || 'Email delivery failed');
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to send email');
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading && !summary) {
    return (
      <div className="flex min-h-[260px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (errorMsg || !summary) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-6 text-sm text-rose-700 dark:text-rose-300">
        {errorMsg || 'Unable to load summary'}
      </div>
    );
  }

  const hasLinkedChild = summary.children.length > 0 && summary.student && summary.metrics;

  const maxXpInChart = Math.max(
    100,
    ...summary.xpSeries.map((pt) => pt.cumulativeXp)
  );
  const minXpInChart = Math.min(
    0,
    ...summary.xpSeries.map((pt) => pt.cumulativeXp)
  );
  const xpRange = Math.max(50, maxXpInChart - minXpInChart);

  const maxWeeklyCompleted = Math.max(
    1,
    ...summary.weeklySeries.map((w) => w.completed)
  );

  return (
    <div className="space-y-8">
      {/* Executive Parent Banner */}
      <section
        id="overview"
        className="rounded-3xl border border-indigo-200/70 dark:border-indigo-900/60 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-7 lg:p-8 text-white"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>{copy.parentBrand}</span>
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {copy.parentTitle}
            </h1>
            <p className="max-w-2xl text-sm text-slate-300 leading-relaxed">
              {copy.parentSubtitle}
            </p>
          </div>
          {hasLinkedChild && summary.student && (
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm">
              <p className="text-xs text-indigo-200">
                {summary.student.displayName}
              </p>
              <p className="font-bold tabular-nums">
                {copy.levelLabel} {summary.student.level} · {summary.student.xp}{' '}
                XP
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Linked Children Selector & Link Form */}
      <section id="children">
        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="p-4 pt-4 sm:p-5 sm:pt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{copy.parentChildrenTitle}</span>
              </p>
              {summary.children.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {copy.parentNoChildrenTitle}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {summary.children.map((child) => {
                    const active = child.id === summary.student?.id;
                    return (
                      <div
                        key={child.id}
                        className="inline-flex items-center gap-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStudentId(child.id);
                            loadSummary(child.id);
                          }}
                          className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {child.displayName} · L{child.level}
                        </button>
                        <button
                          type="button"
                          aria-label="Unlink child"
                          onClick={() => handleUnlinkChild(child.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={handleLinkChild}
              className="flex w-full lg:w-auto flex-col gap-2 sm:flex-row sm:items-center"
            >
              <Input
                type="email"
                value={childEmailInput}
                onChange={(e) => setChildEmailInput(e.target.value)}
                placeholder={copy.parentAddChildPlaceholder}
                className="w-full sm:w-64"
              />
              <Button
                type="submit"
                size="sm"
                disabled={linkingChild}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 shadow-[0_3px_0_0_#3730a3]"
              >
                <UserPlus className="h-4 w-4" />
                <span>{copy.parentAddChildBtn}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      {!hasLinkedChild || !summary.student || !summary.metrics ? (
        <Card>
          <CardContent className="p-8 pt-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400">
              <Users className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {copy.parentNoChildrenTitle}
            </h2>
            <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.parentNoChildrenBody}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 4 Dedicated Parent Dashboard Cards: Level, XP, Completed Exercises, Weekly Progress & Streak */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="p-3.5 pt-3.5 sm:p-5 sm:pt-5 space-y-1.5 min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {copy.parentLevelLabel}
                </p>
                <p className="text-lg sm:text-2xl font-extrabold text-indigo-700 dark:text-indigo-400 tabular-nums truncate">
                  {copy.levelLabel} {summary.student.level}
                </p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 tabular-nums">
                  <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  {summary.student.xp} XP
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3.5 pt-3.5 sm:p-5 sm:pt-5 space-y-1.5 min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {copy.parentCompletedCount}
                </p>
                <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {summary.metrics.completedExercises}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {summary.metrics.completionRate}% ·{' '}
                  {summary.metrics.practiceAttempts} {copy.practiceModeBadge}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3.5 pt-3.5 sm:p-5 sm:pt-5 space-y-1.5 min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {copy.parentWeeklyTimeCard}
                </p>
                <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white font-mono-tabular truncate">
                  {formatDuration(summary.metrics.weeklyLearningSeconds)}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {formatDuration(summary.metrics.averageTimeSeconds)} / ex
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3.5 pt-3.5 sm:p-5 sm:pt-5 space-y-2 min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {copy.streakLabel}
                </p>
                <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5 tabular-nums truncate">
                  <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500 shrink-0" />
                  <span>
                    {summary.student.streakDays} {copy.daysUnit}
                  </span>
                </p>
                <Progress
                  value={summary.metrics.completionRate}
                  indicatorClassName="bg-indigo-600"
                />
              </CardContent>
            </Card>
          </div>

          {/* 2 Responsive Charts: XP Progress & Weekly Progress */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {copy.parentXpChartTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-48 w-full pt-2">
                  <svg
                    viewBox="0 0 360 150"
                    className="h-full w-full overflow-visible"
                    role="img"
                    aria-label={copy.parentXpChartTitle}
                  >
                    {[0, 0.5, 1].map((t) => {
                      const y = 120 - t * 95;
                      return (
                        <line
                          key={t}
                          x1="16"
                          y1={y}
                          x2="344"
                          y2={y}
                          stroke="currentColor"
                          strokeDasharray="3 3"
                          className="text-slate-200 dark:text-slate-800"
                        />
                      );
                    })}

                    {(() => {
                      const pts = summary.xpSeries.map((pt, i) => {
                        const x =
                          24 +
                          (i / Math.max(1, summary.xpSeries.length - 1)) * 312;
                        const y =
                          120 -
                          ((pt.cumulativeXp - minXpInChart) / xpRange) * 95;
                        return { x, y, ...pt };
                      });
                      const polyline = pts
                        .map((p) => `${p.x},${p.y}`)
                        .join(' ');
                      const area = `24,120 ${polyline} 336,120`;

                      return (
                        <>
                          <polygon
                            points={area}
                            fill="currentColor"
                            className="text-indigo-500/15 dark:text-indigo-400/15"
                          />
                          <polyline
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={polyline}
                            className="text-indigo-600 dark:text-indigo-400"
                          />
                          {pts.map((p) => (
                            <g key={p.date}>
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r="4.5"
                                className="fill-white dark:fill-slate-900 stroke-indigo-600 dark:stroke-indigo-400"
                                strokeWidth="2.5"
                              />
                              <text
                                x={p.x}
                                y="142"
                                textAnchor="middle"
                                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-tabular"
                              >
                                {p.label}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {copy.parentWeeklyChartTitle}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex h-44 sm:h-48 items-end justify-between gap-2 sm:gap-3 pt-4">
                  {summary.weeklySeries.map((week) => {
                    const heightPct = Math.max(
                      8,
                      Math.round((week.completed / maxWeeklyCompleted) * 100)
                    );
                    return (
                      <div
                        key={week.weekLabel}
                        className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
                      >
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                          {week.completed}
                        </span>
                        <div className="w-full max-w-[44px] flex-1 flex items-end">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full rounded-t-xl bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {week.weekLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Completed Exercises, Recent Activity & Resend Notifications */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{copy.parentCompletedList}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {summary.completedList.length === 0 ? (
                    <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
                      <Trophy className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-700" />
                      <p>{copy.parentNoCompleted}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {summary.completedList.map((ex) => {
                        const subj =
                          SUBJECT_LABELS[ex.subject as SubjectId]?.[language] ??
                          ex.subject;
                        return (
                          <div
                            key={ex.id}
                            className="flex flex-col gap-1.5 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">{ex.title}</span>
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {subj} ·{' '}
                                {ex.language === 'ar' ? 'العربية' : 'Français'}{' '}
                                ·{' '}
                                {ex.skippedSteps === 0
                                  ? copy.noSkipsBadge
                                  : `${ex.skippedSteps} ${copy.skippedCountLabel}`}
                                {ex.isPracticeMode
                                  ? ` · ${copy.practiceModeBadge} #${ex.attemptCount}`
                                  : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                              <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-500 dark:text-slate-400">
                                <Clock className="h-3.5 w-3.5" />
                                {formatDuration(ex.timeSpentSeconds)}
                              </span>
                              <span className="text-indigo-700 dark:text-indigo-400">
                                +{ex.xpEarned} XP
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {summary.recentActivity.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {copy.parentRecentActivity}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
                    {summary.recentActivity.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {item.title}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {item.status === 'completed'
                              ? copy.statusCompleted
                              : `${copy.statusInProgress} (${item.currentStep + 1}/6)`}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                          {new Date(item.createdAt).toLocaleDateString(
                            language === 'ar' ? 'ar-TN-u-nu-latn' : 'fr-FR'
                          )}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            <div id="notifications" className="lg:col-span-5 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{copy.parentLinkTitle}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <form onSubmit={handleSaveSettings} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="parent-email-input"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {copy.parentEmailLabel}
                      </label>
                      <Input
                        id="parent-email-input"
                        type="email"
                        value={parentEmail}
                        onChange={(e) => setParentEmail(e.target.value)}
                        placeholder="parent@example.com"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="outline"
                      className="w-full"
                      disabled={savingSettings}
                    >
                      <Save className="h-4 w-4" />
                      <span>{copy.saveSettingsBtn}</span>
                    </Button>
                  </form>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
                    <Button
                      type="button"
                      className="w-full bg-indigo-600 hover:bg-indigo-500 shadow-[0_3px_0_0_#3730a3]"
                      disabled={sendingEmail}
                      onClick={handleSendReport}
                    >
                      {sendingEmail ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{copy.sendingEmailBtn}</span>
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4" />
                          <span>{copy.sendEmailBtn}</span>
                        </>
                      )}
                    </Button>

                    {emailNotice && (
                      <p className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                        {emailNotice}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
