import type { BadgeTone } from '../common/Badge';
import type { LeadSegment, LeadStage, Priority } from '../../types';

export const SEGMENT_LABELS: Record<LeadSegment, string> = {
  cafe: 'Café',
  hotel: 'Hotel',
  wedding: 'Wedding',
  'corporate-catering': 'Corporate Catering',
  'event-planner': 'Event Planner',
  'retail-reseller': 'Retail Reseller',
};

export const STAGE_LABELS: Record<LeadStage, string> = {
  new: 'New',
  qualified: 'Qualified',
  'proposal-sent': 'Proposal Sent',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
};

export const STAGE_TONE: Record<LeadStage, BadgeTone> = {
  new: 'neutral',
  qualified: 'blue',
  'proposal-sent': 'purple',
  negotiation: 'amber',
  won: 'green',
  lost: 'red',
};

export const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  low: 'neutral',
  medium: 'blue',
  high: 'amber',
  urgent: 'red',
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
