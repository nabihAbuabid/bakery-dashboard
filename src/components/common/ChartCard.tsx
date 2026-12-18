import type { ReactNode } from 'react';

export function ChartCard({ title, subtitle, children, legend }: { title: string; subtitle?: string; children: ReactNode; legend?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
          {subtitle ? <p className="text-xs text-stone-500">{subtitle}</p> : null}
        </div>
        {legend}
      </div>
      <div className="h-64 w-full">{children}</div>
    </div>
  );
}
