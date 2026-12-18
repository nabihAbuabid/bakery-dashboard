import type { BadgeTone } from '../common/Badge';
import type { ChecklistCategory, Role } from '../../types';

export const ROLE_LABELS: Record<Role, string> = {
  baker: 'Baker',
  'pastry-chef': 'Pastry Chef',
  barista: 'Barista',
  'delivery-driver': 'Delivery Driver',
  'shift-lead': 'Shift Lead',
};

export const CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  'food-safety': 'Food Safety & Allergens',
  'pos-training': 'POS Training',
  'oven-training': 'Oven & Production Training',
  'uniform-fitting': 'Uniform Fitting',
  documents: 'Document Signing',
};

export const CATEGORY_TONE: Record<ChecklistCategory, BadgeTone> = {
  'food-safety': 'red',
  'pos-training': 'blue',
  'oven-training': 'amber',
  'uniform-fitting': 'purple',
  documents: 'neutral',
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function isOverdueTask(dueAt: string, completed: boolean): boolean {
  return !completed && new Date(dueAt).getTime() < Date.now();
}
