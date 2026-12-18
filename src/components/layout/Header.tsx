import { RotateCcw, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useAppContext, type DashboardKey } from '../../state/AppContext';

const TITLES: Record<DashboardKey, { title: string; description: string }> = {
  'customer-service': { title: 'Customer Service', description: 'Inquiries, SLAs, and support channel performance' },
  leads: { title: 'Smart Lead Management', description: 'B2B & event pipeline across cafés, hotels, weddings, and catering' },
  hr: { title: 'Employee Onboarding', description: 'New-hire cohorts, compliance checklists, and readiness' },
  inventory: { title: 'Inventory & Logistics', description: 'Stock levels, perishables, and delivery routes' },
};

export function Header() {
  const { activeDashboard, setActiveDashboard, scenario, setScenario, resetMockData } = useAppContext();
  const { title, description } = TITLES[activeDashboard];

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3.5">
      <div>
        <select
          value={activeDashboard}
          onChange={(e) => setActiveDashboard(e.target.value as DashboardKey)}
          className="mb-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium text-stone-700 md:hidden"
        >
          {(Object.keys(TITLES) as DashboardKey[]).map((key) => (
            <option key={key} value={key}>
              {TITLES[key].title}
            </option>
          ))}
        </select>
        <h1 className="text-lg font-semibold text-stone-900">{title}</h1>
        <p className="text-xs text-stone-500">{description}</p>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs font-medium">
          <button
            onClick={() => setScenario('normal')}
            className={clsx('rounded-md px-2.5 py-1.5 transition-colors', scenario === 'normal' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500')}
          >
            Normal day
          </button>
          <button
            onClick={() => setScenario('holiday-rush')}
            className={clsx(
              'flex items-center gap-1 rounded-md px-2.5 py-1.5 transition-colors',
              scenario === 'holiday-rush' ? 'bg-white text-amber-700 shadow-sm' : 'text-stone-500',
            )}
          >
            <Sparkles size={12} />
            Holiday rush
          </button>
        </div>

        <button
          onClick={resetMockData}
          className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
        >
          <RotateCcw size={13} />
          Reset mock data
        </button>
      </div>
    </header>
  );
}
