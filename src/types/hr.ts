export type Role = 'baker' | 'pastry-chef' | 'barista' | 'delivery-driver' | 'shift-lead';

export type Branch = 'Downtown Flagship' | 'Riverside' | 'North Market' | 'Central Commissary' | 'Westside Café';

export type ChecklistCategory = 'food-safety' | 'pos-training' | 'oven-training' | 'uniform-fitting' | 'documents';

export interface ChecklistItem {
  id: string;
  category: ChecklistCategory;
  label: string;
  required: boolean;
  completed: boolean;
  dueAt: string;
  completedAt: string | null;
}

export interface Hire {
  id: string;
  name: string;
  role: Role;
  branch: Branch;
  buddy: string;
  startDate: string;
  progressPercent: number; // derived but stored for quick KPI access
  checklist: ChecklistItem[];
  notes: string;
}
