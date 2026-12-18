import { useMemo, useState } from 'react';
import { AlarmClock, CheckCircle2, MessageSquareText, Smile } from 'lucide-react';
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useAppContext, withinDateRange } from '../../state/AppContext';
import { KpiCard } from '../common/KpiCard';
import { FilterBar } from '../common/FilterBar';
import { ChartCard } from '../common/ChartCard';
import { DataTable, type Column } from '../common/DataTable';
import { Badge } from '../common/Badge';
import { CATEGORICAL } from '../common/chartPalette';
import { InquiryDrawer } from './InquiryDrawer';
import type { Inquiry } from '../../types';
import { CATEGORY_LABELS, CHANNEL_LABELS, STATUS_LABELS, STATUS_TONE, PRIORITY_TONE, formatRelative, isOverdue } from './helpers';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'waiting-on-customer', label: 'Waiting on Customer' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'escalated', label: 'Escalated' },
];

export function CustomerServiceDashboard() {
  const { data, search, dateRange, statusFilter, scenario } = useAppContext();
  const [inquiries, setInquiries] = useState<Inquiry[]>(data.inquiries);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function updateInquiry(id: string, patch: Partial<Inquiry>) {
    setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, ...patch } : inq)));
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== 'all' && inq.status !== statusFilter) return false;
      if (!withinDateRange(inq.createdAt, dateRange)) return false;
      if (term) {
        const haystack = `${inq.customerName} ${inq.subject} ${inq.ticketNumber} ${inq.category}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [inquiries, search, dateRange, statusFilter]);

  const kpis = useMemo(() => {
    const open = inquiries.filter((i) => i.status === 'open' || i.status === 'in-progress').length;
    const withFirstResponse = inquiries.filter((i) => i.firstResponseAt);
    const avgResponseHours =
      withFirstResponse.length === 0
        ? 0
        : withFirstResponse.reduce((sum, i) => sum + (new Date(i.firstResponseAt!).getTime() - new Date(i.createdAt).getTime()), 0) /
          withFirstResponse.length /
          (1000 * 60 * 60);
    const closed = inquiries.filter((i) => i.status === 'resolved');
    const metSla = closed.filter((i) => i.resolvedAt && new Date(i.resolvedAt) <= new Date(i.slaDueAt));
    const slaCompliance = closed.length === 0 ? 100 : Math.round((metSla.length / closed.length) * 100);
    const rated = inquiries.filter((i) => i.csatScore !== null);
    const avgCsat = rated.length === 0 ? 0 : rated.reduce((sum, i) => sum + (i.csatScore ?? 0), 0) / rated.length;

    return { open, avgResponseHours, slaCompliance, avgCsat };
  }, [inquiries]);

  const selected = inquiries.find((i) => i.id === selectedId) ?? null;

  const columns: Column<Inquiry>[] = [
    {
      key: 'ticket',
      header: 'Ticket',
      render: (row) => (
        <div>
          <p className="font-medium text-stone-800">{row.ticketNumber}</p>
          <p className="max-w-xs truncate text-xs text-stone-500">{row.subject}</p>
        </div>
      ),
    },
    { key: 'customer', header: 'Customer', render: (row) => row.customerName },
    { key: 'category', header: 'Category', render: (row) => <Badge tone="neutral">{CATEGORY_LABELS[row.category]}</Badge> },
    { key: 'channel', header: 'Channel', render: (row) => <Badge tone="blue">{CHANNEL_LABELS[row.channel]}</Badge> },
    { key: 'priority', header: 'Priority', render: (row) => <Badge tone={PRIORITY_TONE[row.priority]}>{row.priority}</Badge> },
    { key: 'assignee', header: 'Assignee', render: (row) => row.assignee ?? <span className="text-stone-400">Unassigned</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Badge tone={STATUS_TONE[row.status]}>{STATUS_LABELS[row.status]}</Badge>
          {isOverdue(row.slaDueAt, row.status) ? <Badge tone="red">SLA overdue</Badge> : null}
        </div>
      ),
    },
    { key: 'updated', header: 'Updated', render: (row) => formatRelative(row.updatedAt) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Open Tickets" value={String(kpis.open)} icon={MessageSquareText} tone={kpis.open > 15 ? 'warn' : 'neutral'} sublabel={scenario === 'holiday-rush' ? 'Holiday rush volume' : 'Normal volume'} />
        <KpiCard label="Avg First Response" value={`${kpis.avgResponseHours.toFixed(1)}h`} icon={AlarmClock} tone={kpis.avgResponseHours > 12 ? 'warn' : 'good'} />
        <KpiCard label="SLA Compliance" value={`${kpis.slaCompliance}%`} icon={CheckCircle2} tone={kpis.slaCompliance >= 90 ? 'good' : kpis.slaCompliance >= 75 ? 'warn' : 'bad'} />
        <KpiCard label="CSAT Score" value={kpis.avgCsat ? kpis.avgCsat.toFixed(1) : '—'} icon={Smile} tone={kpis.avgCsat >= 4 ? 'good' : 'warn'} sublabel="out of 5" />
      </div>

      <ChartCard title="Inquiry volume by category" subtitle="Last 14 days, split by category">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.inquiryVolume} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e7e7e7" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#666666' }} tickFormatter={(d) => d.slice(5)} axisLine={{ stroke: '#c2c2c2' }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#666666' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="custom_cake" name="Custom Cake" stroke={CATEGORICAL[0]} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="allergen" name="Allergen" stroke={CATEGORICAL[1]} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="delivery_delay" name="Delivery Delay" stroke={CATEGORICAL[2]} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="wholesale_complaint" name="Wholesale Complaint" stroke={CATEGORICAL[4]} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="order_change" name="Order Change" stroke={CATEGORICAL[6]} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="general" name="General" stroke={CATEGORICAL[5]} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <FilterBar searchPlaceholder="Search tickets, customers, subjects…" statusOptions={STATUS_FILTER_OPTIONS} />

      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} onRowClick={(r) => setSelectedId(r.id)} />

      <InquiryDrawer inquiry={selected} onClose={() => setSelectedId(null)} onUpdate={updateInquiry} />
    </div>
  );
}
