import { GLOBAL_BG_PATTERN_URL } from '../lib/i18n';

export function EducationalBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#ECFDF5]/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors duration-200"
    >
      <img
        src={GLOBAL_BG_PATTERN_URL}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-[0.26] dark:opacity-[0.06] select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-white/60 dark:from-slate-950/50 dark:via-transparent dark:to-slate-950/75" />
    </div>
  );
}
