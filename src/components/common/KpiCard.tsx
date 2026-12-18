import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

export type KpiTone = 'neutral' | 'good' | 'warn' | 'bad';

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: KpiTone;
  icon?: LucideIcon;
}

const TONE_STYLES: Record<KpiTone, string> = {
  neutral: 'text-stone-900',
  good: 'text-emerald-700',
  warn: 'text-amber-700',
  bad: 'text-rose-700',
};

const TONE_ICON_BG: Record<KpiTone, string> = {
  neutral: 'bg-stone-100 text-stone-600',
  good: 'bg-emerald-100 text-emerald-700',
  warn: 'bg-amber-100 text-amber-700',
  bad: 'bg-rose-100 text-rose-700',
};

export function KpiCard({ label, value, sublabel, tone = 'neutral', icon: Icon }: KpiCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</span>
        {Icon ? (
          <span className={clsx('flex h-7 w-7 items-center justify-center rounded-full', TONE_ICON_BG[tone])}>
            <Icon size={15} />
          </span>
        ) : null}
      </div>
      <span className={clsx('text-2xl font-semibold', TONE_STYLES[tone])}>{value}</span>
      {sublabel ? <span className="text-xs text-stone-500">{sublabel}</span> : null}
    </div>
  );
}
