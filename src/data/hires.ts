import type { Branch, ChecklistCategory, ChecklistItem, Hire, Role, Scenario } from '../types';
import { DEFAULT_SEED, Rng, fullName } from './seed';

const ROLES: Role[] = ['baker', 'pastry-chef', 'barista', 'delivery-driver', 'shift-lead'];
const BRANCHES: Branch[] = ['Downtown Flagship', 'Riverside', 'North Market', 'Central Commissary', 'Westside Café'];

const CHECKLIST_TEMPLATE: { category: ChecklistCategory; label: string; required: boolean; roles?: Role[] }[] = [
  { category: 'food-safety', label: 'Food handler safety certification', required: true },
  { category: 'food-safety', label: 'Allergen awareness training', required: true },
  { category: 'food-safety', label: 'Cross-contamination protocol sign-off', required: true },
  { category: 'pos-training', label: 'POS system walkthrough', required: true },
  { category: 'pos-training', label: 'Cash handling & till reconciliation', required: true, roles: ['barista', 'shift-lead'] },
  { category: 'oven-training', label: 'Deck oven operation & safety', required: true, roles: ['baker', 'pastry-chef', 'shift-lead'] },
  { category: 'oven-training', label: 'Proofing & fermentation schedule training', required: false, roles: ['baker', 'pastry-chef'] },
  { category: 'uniform-fitting', label: 'Uniform & non-slip footwear fitting', required: true },
  { category: 'documents', label: 'I-9 / employment eligibility verification', required: true },
  { category: 'documents', label: 'Direct deposit & tax forms signed', required: true },
  { category: 'documents', label: 'Employee handbook acknowledgment', required: true },
];

function buildChecklist(rng: Rng, role: Role, startDate: Date, completionBias: number): ChecklistItem[] {
  const applicable = CHECKLIST_TEMPLATE.filter((t) => !t.roles || t.roles.includes(role));
  return applicable.map((t, idx) => {
    const dueAt = new Date(startDate.getTime() - (applicable.length - idx) * 24 * 60 * 60 * 1000);
    const completed = rng.float(0, 1) < completionBias;
    return {
      id: `chk-${role}-${idx}-${rng.int(1000, 9999)}`,
      category: t.category,
      label: t.label,
      required: t.required,
      completed,
      dueAt: dueAt.toISOString(),
      completedAt: completed ? new Date(dueAt.getTime() - rng.int(0, 48) * 60 * 60 * 1000).toISOString() : null,
    };
  });
}

export function generateHires(scenario: Scenario, seed = DEFAULT_SEED): Hire[] {
  const rng = new Rng(seed + 29 + (scenario === 'holiday-rush' ? 777 : 0));
  const count = scenario === 'holiday-rush' ? 26 : 14;
  const hires: Hire[] = [];

  for (let i = 0; i < count; i++) {
    const role = rng.pick(ROLES);
    const branch = rng.pick(BRANCHES);
    const startDate = rng.daysFromNow(rng.int(-20, 25));
    const completionBias = rng.float(0.2, 0.95);
    const checklist = buildChecklist(rng, role, startDate, completionBias);
    const completedCount = checklist.filter((c) => c.completed).length;
    const progressPercent = Math.round((completedCount / checklist.length) * 100);

    hires.push({
      id: `hire-${i + 1}`,
      name: fullName(rng),
      role,
      branch,
      buddy: fullName(rng),
      startDate: startDate.toISOString(),
      progressPercent,
      checklist,
      notes: rng.bool(0.3) ? 'Needs manager follow-up on scheduling.' : '',
    });
  }

  // Guarantee a blocked-onboarding edge case: start date imminent, critical items incomplete.
  const blockedChecklist = hires[0].checklist.map((c, idx) =>
    idx < 2 ? { ...c, completed: false, completedAt: null } : c,
  );
  hires[0] = {
    ...hires[0],
    name: 'Nadia Petrov',
    role: 'baker',
    startDate: rng.daysFromNow(1).toISOString(),
    checklist: blockedChecklist,
    progressPercent: Math.round((blockedChecklist.filter((c) => c.completed).length / blockedChecklist.length) * 100),
    notes: 'Food safety certification overdue — cannot start on oven line until resolved.',
  };

  return rng.shuffle(hires);
}
