import { useMemo, useState } from 'react';
import { AlertTriangle, PackageCheck, Clock3, Route as RouteIcon } from 'lucide-react';
import { Area, AreaChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useAppContext } from '../../state/AppContext';
import { KpiCard } from '../common/KpiCard';
import { FilterBar } from '../common/FilterBar';
import { ChartCard } from '../common/ChartCard';
import { DataTable, type Column } from '../common/DataTable';
import { Badge } from '../common/Badge';
import { CATEGORICAL } from '../common/chartPalette';
import { RouteTracker } from './RouteTracker';
import type { StockItem } from '../../types';
import { CATEGORY_LABELS, REORDER_LABELS, REORDER_TONE, formatDate, daysUntil } from './helpers';

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All categories' },
  { value: 'flour-grain', label: 'Flour & Grain' },
  { value: 'dairy-fat', label: 'Dairy & Fat' },
  { value: 'leavening', label: 'Leavening' },
  { value: 'fillings-flavoring', label: 'Fillings & Flavoring' },
  { value: 'packaging', label: 'Packaging' },
  { value: 'sweeteners', label: 'Sweeteners' },
];

export function InventoryDashboard() {
  const { data, search, statusFilter } = useAppContext();
  const [stockItems, setStockItems] = useState<StockItem[]>(data.stockItems);

  function markReordered(id: string) {
    setStockItems((prev) => prev.map((item) => (item.id === id ? { ...item, reorderStatus: 'reordered', lastReorderedAt: new Date().toISOString() } : item)));
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return stockItems.filter((item) => {
      if (statusFilter !== 'all' && item.category !== statusFilter) return false;
      if (term) {
        const haystack = `${item.name} ${item.sku} ${item.supplier}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [stockItems, search, statusFilter]);

  const kpis = useMemo(() => {
    const lowStock = stockItems.filter((i) => i.reorderStatus === 'low' || i.reorderStatus === 'critical').length;
    const expiringSoon = stockItems.filter((i) => i.perishable && i.expiryDate && daysUntil(i.expiryDate) <= 3).length;
    const activeRoutes = data.routes.filter((r) => r.status !== 'completed').length;
    const allStops = data.routes.flatMap((r) => r.stops);
    const onTimeStops = allStops.filter((s) => s.status === 'completed' || s.status === 'on-time').length;
    const onTimeRate = allStops.length === 0 ? 100 : Math.round((onTimeStops / allStops.length) * 100);
    return { lowStock, expiringSoon, activeRoutes, onTimeRate };
  }, [stockItems, data.routes]);

  const columns: Column<StockItem>[] = [
    {
      key: 'name',
      header: 'Ingredient / Packaging',
      render: (row) => (
        <div>
          <p className="font-medium text-stone-800">{row.name}</p>
          <p className="text-xs text-stone-500">{row.sku} · {CATEGORY_LABELS[row.category]}</p>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Stock',
      render: (row) => (
        <span>
          {row.currentQty} / {row.parLevel} {row.unit}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <Badge tone={REORDER_TONE[row.reorderStatus]}>{REORDER_LABELS[row.reorderStatus]}</Badge> },
    { key: 'batch', header: 'Batch', render: (row) => row.batchNumber },
    {
      key: 'expiry',
      header: 'Expiry',
      render: (row) =>
        row.expiryDate ? (
          <Badge tone={daysUntil(row.expiryDate) <= 3 ? 'red' : daysUntil(row.expiryDate) <= 7 ? 'amber' : 'neutral'}>{formatDate(row.expiryDate)}</Badge>
        ) : (
          <span className="text-xs text-stone-400">N/A</span>
        ),
    },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplier },
    {
      key: 'action',
      header: 'Action',
      render: (row) =>
        row.reorderStatus === 'ok' ? (
          <span className="text-xs text-stone-400">—</span>
        ) : row.reorderStatus === 'reordered' ? (
          <span className="text-xs text-sky-600">Reordered {row.lastReorderedAt ? formatDate(row.lastReorderedAt) : ''}</span>
        ) : (
          <button
            onClick={() => markReordered(row.id)}
            className="rounded-md bg-amber-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-600"
          >
            Mark Reordered
          </button>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Low-Stock SKUs" value={String(kpis.lowStock)} icon={AlertTriangle} tone={kpis.lowStock > 4 ? 'bad' : 'warn'} />
        <KpiCard label="Expiring Soon" value={String(kpis.expiringSoon)} icon={Clock3} tone={kpis.expiringSoon > 0 ? 'warn' : 'good'} sublabel="within 3 days" />
        <KpiCard label="Active Delivery Routes" value={String(kpis.activeRoutes)} icon={RouteIcon} />
        <KpiCard label="On-Time Delivery Rate" value={`${kpis.onTimeRate}%`} icon={PackageCheck} tone={kpis.onTimeRate >= 85 ? 'good' : 'warn'} />
      </div>

      <ChartCard title="Consumption vs. forecast" subtitle="Daily draw-down of key categories, last 14 days">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.consumption} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e7e7e7" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#666666' }} tickFormatter={(d) => d.slice(5)} axisLine={{ stroke: '#c2c2c2' }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#666666' }} axisLine={false} tickLine={false} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="flour_grain" name="Flour & Grain" stroke={CATEGORICAL[0]} fill={CATEGORICAL[0]} fillOpacity={0.12} strokeWidth={2} />
            <Area type="monotone" dataKey="packaging" name="Packaging" stroke={CATEGORICAL[2]} fill={CATEGORICAL[2]} fillOpacity={0.12} strokeWidth={2} />
            <Line type="monotone" dataKey="forecast" name="Forecast" stroke={CATEGORICAL[7]} strokeDasharray="4 3" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <FilterBar searchPlaceholder="Search ingredients, SKUs, suppliers…" statusOptions={CATEGORY_FILTER_OPTIONS} />

      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} />

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-stone-800">Morning dispatch & route tracker</h3>
        <RouteTracker routes={data.routes} />
      </div>
    </div>
  );
}
