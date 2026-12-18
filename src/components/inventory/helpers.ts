import type { BadgeTone } from '../common/Badge';
import type { ReorderStatus, RouteStatus, StockCategory } from '../../types';

export const CATEGORY_LABELS: Record<StockCategory, string> = {
  'flour-grain': 'Flour & Grain',
  'dairy-fat': 'Dairy & Fat',
  leavening: 'Leavening',
  'fillings-flavoring': 'Fillings & Flavoring',
  packaging: 'Packaging',
  sweeteners: 'Sweeteners',
};

export const REORDER_TONE: Record<ReorderStatus, BadgeTone> = {
  ok: 'green',
  low: 'amber',
  critical: 'red',
  reordered: 'blue',
};

export const REORDER_LABELS: Record<ReorderStatus, string> = {
  ok: 'OK',
  low: 'Low stock',
  critical: 'Critical',
  reordered: 'Reordered',
};

export const ROUTE_TONE: Record<RouteStatus, BadgeTone> = {
  'on-time': 'green',
  'at-risk': 'amber',
  delayed: 'red',
  completed: 'neutral',
};

export const ROUTE_LABELS: Record<RouteStatus, string> = {
  'on-time': 'On Time',
  'at-risk': 'At Risk',
  delayed: 'Delayed',
  completed: 'Completed',
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}
