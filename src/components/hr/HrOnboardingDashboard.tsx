import { useMemo, useState } from 'react';
import { CalendarClock, ListChecks, ShieldAlert, Users2 } from 'lucide-react';
import { useAppContext, withinDateRange } from '../../state/AppContext';
import { KpiCard } from '../common/KpiCard';
import { FilterBar } from '../common/FilterBar';
import { DataTable, type Column } from '../common/DataTable';
import { Badge } from '../common/Badge';
import { ProgressBar } from '../common/ProgressBar';
import { OnboardingDrawer } from './OnboardingDrawer';
import type { Hire } from '../../types';
import { ROLE_LABELS, formatDate, isOverdueTask } from './helpers';

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'All roles' },
  { value: 'baker', label: 'Baker' },
  { value: 'pastry-chef', label: 'Pastry Chef' },
  { value: 'barista', label: 'Barista' },
  { value: 'delivery-driver', label: 'Delivery Driver' },
  { value: 'shift-lead', label: 'Shift Lead' },
];

export function HrOnboardingDashboard() {
  const { data, search, dateRange, statusFilter } = useAppContext();
  const [hires, setHires] = useState<Hire[]>(data.hires);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function toggleChecklistItem(hireId: string, itemId: string) {
    setHires((prev) =>
      prev.map((h) => {
        if (h.id !== hireId) return h;
        const checklist = h.checklist.map((item) =>
          item.id === itemId ? { ...item, completed: !item.completed, completedAt: item.completed ? null : new Date().toISOString() } : item,
        );
        const progressPercent = Math.round((checklist.filter((c) => c.completed).length / checklist.length) * 100);
        return { ...h, checklist, progressPercent };
      }),
    );
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return hires.filter((hire) => {
      if (statusFilter !== 'all' && hire.role !== statusFilter) return false;
      if (!withinDateRange(hire.startDate, dateRange)) return false;
      if (term) {
        const haystack = `${hire.name} ${hire.branch} ${hire.buddy}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [hires, search, dateRange, statusFilter]);

  const kpis = useMemo(() => {
    const active = hires.filter((h) => h.progressPercent < 100);
    const avgProgress = hires.length === 0 ? 0 : Math.round(hires.reduce((sum, h) => sum + h.progressPercent, 0) / hires.length);
    const overdueTasks = hires.reduce((sum, h) => sum + h.checklist.filter((c) => isOverdueTask(c.dueAt, c.completed) && c.required).length, 0);
    const upcoming = hires.filter((h) => {
      const days = (new Date(h.startDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      return days >= 0 && days <= 7;
    }).length;
    return { active: active.length, avgProgress, overdueTasks, upcoming };
  }, [hires]);

  const selected = hires.find((h) => h.id === selectedId) ?? null;

  const columns: Column<Hire>[] = [
    {
      key: 'name',
      header: 'New hire',
      render: (row) => (
        <div>
          <p className="font-medium text-stone-800">{row.name}</p>
          <p className="text-xs text-stone-500">{row.branch}</p>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (row) => <Badge tone="neutral">{ROLE_LABELS[row.role]}</Badge> },
    { key: 'buddy', header: 'Buddy', render: (row) => row.buddy },
    { key: 'start', header: 'Start date', render: (row) => formatDate(row.startDate) },
    { key: 'progress', header: 'Progress', className: 'w-48', render: (row) => <ProgressBar percent={row.progressPercent} tone={row.progressPercent >= 80 ? 'green' : row.progressPercent >= 50 ? 'blue' : 'amber'} /> },
    {
      key: 'flags',
      header: 'Flags',
      render: (row) => {
        const overdue = row.checklist.filter((c) => isOverdueTask(c.dueAt, c.completed) && c.required).length;
        return overdue > 0 ? <Badge tone="red">{overdue} overdue</Badge> : <Badge tone="green">On track</Badge>;
      },
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Active Onboarding" value={String(kpis.active)} icon={Users2} />
        <KpiCard label="Avg Completion" value={`${kpis.avgProgress}%`} icon={ListChecks} tone={kpis.avgProgress >= 70 ? 'good' : 'warn'} />
        <KpiCard label="Overdue Compliance Tasks" value={String(kpis.overdueTasks)} icon={ShieldAlert} tone={kpis.overdueTasks > 0 ? 'bad' : 'good'} />
        <KpiCard label="Upcoming Start Dates" value={String(kpis.upcoming)} icon={CalendarClock} sublabel="within 7 days" />
      </div>

      <FilterBar searchPlaceholder="Search new hires, branches, buddies…" statusOptions={ROLE_FILTER_OPTIONS} />

      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} onRowClick={(r) => setSelectedId(r.id)} />

      <OnboardingDrawer hire={selected} onClose={() => setSelectedId(null)} onToggle={toggleChecklistItem} />
    </div>
  );
}
