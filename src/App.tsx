import { AppProvider, useAppContext } from './state/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { CustomerServiceDashboard } from './components/customer/CustomerServiceDashboard';
import { LeadManagementDashboard } from './components/leads/LeadManagementDashboard';
import { HrOnboardingDashboard } from './components/hr/HrOnboardingDashboard';
import { InventoryDashboard } from './components/inventory/InventoryDashboard';

function DashboardSwitch() {
  const { activeDashboard, seedVersion, scenario } = useAppContext();
  // Remounting on scenario/reset changes lets each dashboard seed its local
  // mock-state (ticket status, stage moves, checklist toggles) directly from
  // the freshly generated data, instead of syncing it back in an effect.
  const resetKey = `${scenario}-${seedVersion}`;

  switch (activeDashboard) {
    case 'customer-service':
      return <CustomerServiceDashboard key={resetKey} />;
    case 'leads':
      return <LeadManagementDashboard key={resetKey} />;
    case 'hr':
      return <HrOnboardingDashboard key={resetKey} />;
    case 'inventory':
      return <InventoryDashboard key={resetKey} />;
  }
}

function Shell() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-stone-50 text-stone-900">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto px-5 py-5">
          <DashboardSwitch />
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export default App;
