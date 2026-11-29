import { Resend } from 'resend';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ExerciseCompletedNotificationInput {
  parentEmails: string[];
  studentName: string;
  exerciseTopic: string;
  xpEarned: number;
  currentLevel: number;
  language?: 'fr' | 'ar';
}

export async function sendExerciseCompletedNotification(
  input: ExerciseCompletedNotificationInput
): Promise<{ sent: boolean; reason?: string; id?: string | null }> {
  const recipients = Array.from(
    new Set(
      input.parentEmails
        .map((e) => e.trim())
        .filter((e) => e.includes('@'))
    )
  );

  if (recipients.length === 0) {
    return { sent: false, reason: 'NO_PARENT_EMAIL' };
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return { sent: false, reason: 'RESEND_NOT_CONFIGURED' };
  }

  const resend = new Resend(resendApiKey);
  const fromAddress =
    process.env.RESEND_FROM_EMAIL || 'Teach2Reach AI <onboarding@resend.dev>';

  const isArabic = input.language === 'ar';
  const safeStudent = escapeHtml(input.studentName);
  const safeTopic = escapeHtml(input.exerciseTopic);

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;border:1px solid #e2e8f0;" dir="${
      isArabic ? 'rtl' : 'ltr'
    }">
      <h2 style="margin:0 0 8px;color:#0f172a;">Teach2Reach AI</h2>
      <p style="margin:0 0 20px;color:#059669;font-weight:bold;font-size:15px;">
        Homework Completed Successfully
      </p>
      <div style="background:#ffffff;padding:18px;border-radius:12px;border:1px solid #e2e8f0;">
        <p style="margin:6px 0;color:#0f172a;">
          <strong>${isArabic ? 'اسم الطالب:' : 'Student Name:'}</strong> ${safeStudent}
        </p>
        <p style="margin:6px 0;color:#0f172a;">
          <strong>${isArabic ? 'موضوع التمرين:' : 'Exercise Topic:'}</strong> ${safeTopic}
        </p>
        <p style="margin:6px 0;color:#0f172a;">
          <strong>${isArabic ? 'نقاط XP المكتسبة:' : 'XP Earned:'}</strong> +${input.xpEarned} XP
        </p>
        <p style="margin:6px 0;color:#0f172a;">
          <strong>${isArabic ? 'المستوى الحالي:' : 'Current Level:'}</strong> ${input.currentLevel}
        </p>
      </div>
    </div>
  `;

  try {
    const result = await resend.emails.send({
      from: fromAddress,
      to: recipients,
      subject: 'Homework Completed Successfully',
      html,
    });

    if (result.error) {
      console.error('Resend notification error:', result.error);
      return { sent: false, reason: result.error.message || 'RESEND_ERROR' };
    }

    return { sent: true, id: result.data?.id ?? null };
  } catch (err) {
    console.error('Resend notification exception:', err);
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'RESEND_EXCEPTION',
    };
  }
}

export async function sendParentSummaryReport(params: {
  recipientEmail: string;
  studentName: string;
  studentLevel: number;
  studentXp: number;
  streakDays: number;
  completedExercises: Array<{
    title: string;
    subject: string;
    xpEarned: number;
  }>;
  language: 'fr' | 'ar';
}) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return { sent: false, reason: 'RESEND_NOT_CONFIGURED' };
  }

  const resend = new Resend(resendApiKey);
  const fromAddress =
    process.env.RESEND_FROM_EMAIL || 'Teach2Reach AI <onboarding@resend.dev>';

  const isArabic = params.language === 'ar';
  const safeName = escapeHtml(params.studentName);
  const subjectLine = isArabic
    ? `تقرير التقدم — ${params.studentName} (Teach2Reach AI)`
    : `Rapport de progression — ${params.studentName} (Teach2Reach AI)`;

  const recentRowsHtml =
    params.completedExercises.length === 0
      ? `<p style="color:#475569;">${
          isArabic
            ? 'لم تكتمل تمارين بعد.'
            : 'Aucun exercice terminé pour le moment.'
        }</p>`
      : `<ul style="padding-left:18px;color:#0f172a;">${params.completedExercises
          .slice(0, 8)
          .map(
            (ex) =>
              `<li style="margin-bottom:6px;"><strong>${escapeHtml(
                ex.title
              )}</strong> · ${escapeHtml(ex.subject)} · +${ex.xpEarned} XP</li>`
          )
          .join('')}</ul>`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;border:1px solid #e2e8f0;" dir="${
      isArabic ? 'rtl' : 'ltr'
    }">
      <h2 style="margin:0 0 8px;color:#0f172a;">Teach2Reach AI</h2>
      <p style="margin:0 0 20px;color:#475569;font-size:14px;">
        ${
          isArabic
            ? `ملخص التعلم الموجه للطالب ${safeName}`
            : `Résumé d'apprentissage guidé pour ${safeName}`
        }
      </p>
      <div style="background:#ffffff;padding:16px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:16px;">
        <p style="margin:4px 0;"><strong>${
          isArabic ? 'المستوى:' : 'Niveau :'
        }</strong> ${params.studentLevel} (${params.studentXp} XP)</p>
        <p style="margin:4px 0;"><strong>${
          isArabic ? 'التمارين المكتملة:' : 'Exercices terminés :'
        }</strong> ${params.completedExercises.length}</p>
        <p style="margin:4px 0;"><strong>${
          isArabic ? 'سلسلة الأيام:' : 'Série active :'
        }</strong> ${params.streakDays}</p>
      </div>
      <div style="background:#ffffff;padding:16px;border-radius:12px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 10px;font-size:15px;color:#0f172a;">${
          isArabic ? 'أحدث التمارين المكتملة' : 'Derniers exercices terminés'
        }</h3>
        ${recentRowsHtml}
      </div>
    </div>
  `;

  const result = await resend.emails.send({
    from: fromAddress,
    to: [params.recipientEmail],
    subject: subjectLine,
    html,
  });

  if (result.error) {
    return { sent: false, reason: result.error.message || 'RESEND_ERROR' };
  }

  return { sent: true, id: result.data?.id ?? null };
}
