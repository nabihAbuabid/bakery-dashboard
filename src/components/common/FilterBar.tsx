import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppContext } from '../../state/AppContext';
import type { DateRangeKey } from '../../types';

const RANGE_LABELS: Record<DateRangeKey, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All time',
};

export function FilterBar({ searchPlaceholder, statusOptions, children }: { searchPlaceholder: string; statusOptions?: { value: string; label: string }[]; children?: ReactNode }) {
  const { search, setSearch, dateRange, setDateRange, statusFilter, setStatusFilter } = useAppContext();

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" size={15} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-sm outline-none focus:border-amber-400 focus:bg-white focus:ring-2 focus:ring-amber-100"
        />
      </div>

      <select
        value={dateRange}
        onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
        className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-700 outline-none focus:border-amber-400"
      >
        {Object.entries(RANGE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {statusOptions ? (
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-700 outline-none focus:border-amber-400"
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : null}

      {children}
    </div>
  );
}
