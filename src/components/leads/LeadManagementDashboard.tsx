import { useMemo, useState } from 'react';
import { Banknote, Percent, Target, UserRoundCheck, LayoutGrid, Table2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useAppContext, withinDateRange } from '../../state/AppContext';
import { KpiCard } from '../common/KpiCard';
import { FilterBar } from '../common/FilterBar';
import { ChartCard } from '../common/ChartCard';
import { DataTable, type Column } from '../common/DataTable';
import { Badge } from '../common/Badge';
import { CATEGORICAL } from '../common/chartPalette';
import { LeadKanban } from './LeadKanban';
import { LeadDrawer } from './LeadDrawer';
import type { Lead } from '../../types';
import { LEAD_STAGES } from '../../types';
import { SEGMENT_LABELS, STAGE_LABELS, STAGE_TONE, PRIORITY_TONE, formatCurrency, formatDate } from './helpers';

const SEGMENT_FILTER_OPTIONS = [
  { value: 'all', label: 'All segments' },
  { value: 'cafe', label: 'Café' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'wedding', label: 'Wedding' },
  { value: 'corporate-catering', label: 'Corporate Catering' },
  { value: 'event-planner', label: 'Event Planner' },
  { value: 'retail-reseller', label: 'Retail Reseller' },
];

export function LeadManagementDashboard() {
  const { data, search, dateRange, statusFilter } = useAppContext();
  const [leads, setLeads] = useState<Lead[]>(data.leads);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<'kanban' | 'table'>('kanban');

  function updateLead(id: string, patch: Partial<Lead>) {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.segment !== statusFilter) return false;
      if (!withinDateRange(lead.createdAt, dateRange)) return false;
      if (term) {
        const haystack = `${lead.companyName} ${lead.contactName} ${lead.segment}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [leads, search, dateRange, statusFilter]);

  const kpis = useMemo(() => {
    const active = leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const pipelineValue = active.reduce((sum, l) => sum + l.dealValue, 0);
    const closed = leads.filter((l) => l.stage === 'won' || l.stage === 'lost');
    const won = leads.filter((l) => l.stage === 'won');
    const conversionRate = closed.length === 0 ? 0 : Math.round((won.length / closed.length) * 100);
    const avgDealSize = leads.length === 0 ? 0 : leads.reduce((sum, l) => sum + l.dealValue, 0) / leads.length;
    const followUps = leads.filter((l) => l.needsFollowUp).length;
    return { pipelineValue, conversionRate, avgDealSize, followUps };
  }, [leads]);

  const funnelData = useMemo(
    () =>
      LEAD_STAGES.filter((s) => s !== 'lost').map((stage) => ({
        stage: STAGE_LABELS[stage],
        count: leads.filter((l) => l.stage === stage).length,
      })),
    [leads],
  );

  const selected = leads.find((l) => l.id === selectedId) ?? null;

  const columns: Column<Lead>[] = [
    {
      key: 'company',
      header: 'Company',
      render: (row) => (
        <div>
          <p className="font-medium text-stone-800">{row.companyName}</p>
          <p className="text-xs text-stone-500">{row.contactName}</p>
        </div>
      ),
    },
    { key: 'segment', header: 'Segment', render: (row) => <Badge tone="neutral">{SEGMENT_LABELS[row.segment]}</Badge> },
    { key: 'stage', header: 'Stage', render: (row) => <Badge tone={STAGE_TONE[row.stage]}>{STAGE_LABELS[row.stage]}</Badge> },
    { key: 'score', header: 'Score', render: (row) => <Badge tone={PRIORITY_TONE[row.priority]}>{row.leadScore}</Badge> },
    { key: 'value', header: 'Deal value', render: (row) => formatCurrency(row.dealValue) },
    { key: 'owner', header: 'Owner', render: (row) => row.owner },
    {
      key: 'followup',
      header: 'Follow-up',
      render: (row) =>
        row.needsFollowUp ? <Badge tone="red">Due {formatDate(row.nextActionDueAt)}</Badge> : <span className="text-xs text-stone-400">—</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Active Pipeline Value" value={formatCurrency(kpis.pipelineValue)} icon={Banknote} />
        <KpiCard label="Conversion Rate" value={`${kpis.conversionRate}%`} icon={Percent} tone={kpis.conversionRate >= 50 ? 'good' : 'warn'} />
        <KpiCard label="Avg Deal Size" value={formatCurrency(Math.round(kpis.avgDealSize))} icon={Target} />
        <KpiCard label="Needs Follow-up" value={String(kpis.followUps)} icon={UserRoundCheck} tone={kpis.followUps > 5 ? 'warn' : 'neutral'} />
      </div>

      <ChartCard title="Pipeline funnel" subtitle="Lead count by stage (won/lost excluded from active funnel)">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={funnelData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke="#e7e7e7" />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#666666' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="stage" tick={{ fontSize: 12, fill: '#191919' }} axisLine={false} tickLine={false} width={100} />
            <Tooltip />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>
              {funnelData.map((_, idx) => (
                <Cell key={idx} fill={CATEGORICAL[0]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <FilterBar searchPlaceholder="Search companies, contacts…" statusOptions={SEGMENT_FILTER_OPTIONS}>
        <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs font-medium">
          <button
            onClick={() => setView('kanban')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 ${view === 'kanban' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'}`}
          >
            <LayoutGrid size={13} />
            Kanban
          </button>
          <button
            onClick={() => setView('table')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 ${view === 'table' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'}`}
          >
            <Table2 size={13} />
            Table
          </button>
        </div>
      </FilterBar>

      {view === 'kanban' ? (
        <LeadKanban leads={filtered} onSelect={(lead) => setSelectedId(lead.id)} />
      ) : (
        <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} onRowClick={(r) => setSelectedId(r.id)} />
      )}

      <LeadDrawer lead={selected} onClose={() => setSelectedId(null)} onUpdate={updateLead} />
    </div>
  );
}
