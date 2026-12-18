import type { BadgeTone } from '../common/Badge';
import type { InquiryCategory, InquiryChannel, InquiryStatus, Priority } from '../../types';

export const CATEGORY_LABELS: Record<InquiryCategory, string> = {
  'custom-cake': 'Custom Cake',
  allergen: 'Allergen',
  'delivery-delay': 'Delivery Delay',
  'wholesale-complaint': 'Wholesale Complaint',
  'order-change': 'Order Change',
  general: 'General',
};

export const CHANNEL_LABELS: Record<InquiryChannel, string> = {
  email: 'Email',
  phone: 'Phone',
  chat: 'Chat',
  social: 'Social',
  'in-store': 'In-Store',
};

export const STATUS_LABELS: Record<InquiryStatus, string> = {
  open: 'Open',
  'in-progress': 'In Progress',
  'waiting-on-customer': 'Waiting on Customer',
  resolved: 'Resolved',
  escalated: 'Escalated',
};

export const STATUS_TONE: Record<InquiryStatus, BadgeTone> = {
  open: 'blue',
  'in-progress': 'amber',
  'waiting-on-customer': 'purple',
  resolved: 'green',
  escalated: 'red',
};

export const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  low: 'neutral',
  medium: 'blue',
  high: 'amber',
  urgent: 'red',
};

export function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH = Math.round(diffMs / (1000 * 60 * 60));
  if (diffH < 1) return 'just now';
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.round(diffH / 24);
  return `${diffD}d ago`;
}

export function isOverdue(slaDueAt: string, status: InquiryStatus): boolean {
  return (status === 'open' || status === 'in-progress') && new Date(slaDueAt).getTime() < Date.now();
}
