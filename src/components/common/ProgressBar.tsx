import clsx from 'clsx';

export function ProgressBar({ percent, tone = 'blue' }: { percent: number; tone?: 'blue' | 'green' | 'amber' | 'red' }) {
  const colors = {
    blue: 'bg-sky-500',
    green: 'bg-emerald-500',
    amber: 'bg-amber-500',
    red: 'bg-rose-500',
  };
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
        <div className={clsx('h-full rounded-full transition-all', colors[tone])} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
      <span className="w-9 shrink-0 text-right text-xs font-medium tabular-nums text-stone-600">{percent}%</span>
    </div>
  );
}
