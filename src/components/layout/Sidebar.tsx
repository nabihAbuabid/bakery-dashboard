import { Croissant, Headset, TrendingUp, Users, Truck } from 'lucide-react';
import clsx from 'clsx';
import { useAppContext, type DashboardKey } from '../../state/AppContext';

const NAV_ITEMS: { key: DashboardKey; label: string; icon: typeof Headset }[] = [
  { key: 'customer-service', label: 'Customer Service', icon: Headset },
  { key: 'leads', label: 'Lead Management', icon: TrendingUp },
  { key: 'hr', label: 'HR Onboarding', icon: Users },
  { key: 'inventory', label: 'Inventory & Logistics', icon: Truck },
];

export function Sidebar() {
  const { activeDashboard, setActiveDashboard } = useAppContext();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-stone-200 bg-white px-3 py-4 md:flex">
      <div className="flex items-center gap-2 px-2 pb-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-white">
          <Croissant size={18} />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-stone-900">Flour & Co.</p>
          <p className="text-xs text-stone-500">Operations Hub</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveDashboard(key)}
            className={clsx(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors',
              activeDashboard === key ? 'bg-amber-50 text-amber-800' : 'text-stone-600 hover:bg-stone-50',
            )}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
