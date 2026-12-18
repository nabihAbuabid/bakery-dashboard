import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  generateConsumption,
  generateHires,
  generateInquiries,
  generateInquiryVolume,
  generateLeads,
  generateRoutes,
  generateStockItems,
} from '../data';
import { DEFAULT_SEED } from '../data/seed';
import type { DateRangeKey, Hire, Inquiry, InquiryVolumePoint, Lead, Scenario, StockItem, DeliveryRoute, ConsumptionPoint } from '../types';

export type DashboardKey = 'customer-service' | 'leads' | 'hr' | 'inventory';

interface AppDataShape {
  inquiries: Inquiry[];
  inquiryVolume: InquiryVolumePoint[];
  leads: Lead[];
  hires: Hire[];
  stockItems: StockItem[];
  routes: DeliveryRoute[];
  consumption: ConsumptionPoint[];
}

interface AppContextValue {
  scenario: Scenario;
  setScenario: (s: Scenario) => void;
  activeDashboard: DashboardKey;
  setActiveDashboard: (d: DashboardKey) => void;
  search: string;
  setSearch: (s: string) => void;
  dateRange: DateRangeKey;
  setDateRange: (d: DateRangeKey) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  data: AppDataShape;
  resetMockData: () => void;
  seedVersion: number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [activeDashboard, setActiveDashboard] = useState<DashboardKey>('customer-service');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [seedVersion, setSeedVersion] = useState(0);

  const data = useMemo<AppDataShape>(() => {
    const seed = DEFAULT_SEED + seedVersion * 101;
    return {
      inquiries: generateInquiries(scenario, seed),
      inquiryVolume: generateInquiryVolume(scenario),
      leads: generateLeads(scenario, seed),
      hires: generateHires(scenario, seed),
      stockItems: generateStockItems(scenario, seed),
      routes: generateRoutes(scenario, seed),
      consumption: generateConsumption(scenario),
    };
  }, [scenario, seedVersion]);

  const resetMockData = () => {
    setSeedVersion((v) => v + 1);
    setSearch('');
    setStatusFilter('all');
  };

  const value: AppContextValue = {
    scenario,
    setScenario,
    activeDashboard,
    setActiveDashboard,
    search,
    setSearch,
    dateRange,
    setDateRange,
    statusFilter,
    setStatusFilter,
    data,
    resetMockData,
    seedVersion,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}

export function dateRangeToDays(range: DateRangeKey): number | null {
  switch (range) {
    case '7d':
      return 7;
    case '30d':
      return 30;
    case '90d':
      return 90;
    case 'all':
      return null;
  }
}

export function withinDateRange(isoDate: string, range: DateRangeKey): boolean {
  const days = dateRangeToDays(range);
  if (days === null) return true;
  const date = new Date(isoDate).getTime();
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return date >= cutoff;
}
