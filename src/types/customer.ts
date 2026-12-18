import type { Priority } from './common';

export type InquiryCategory =
  | 'custom-cake'
  | 'allergen'
  | 'delivery-delay'
  | 'wholesale-complaint'
  | 'order-change'
  | 'general';

export type InquiryChannel = 'email' | 'phone' | 'chat' | 'social' | 'in-store';

export type InquiryStatus = 'open' | 'in-progress' | 'waiting-on-customer' | 'resolved' | 'escalated';

export interface InquiryMessage {
  id: string;
  author: string;
  authorType: 'customer' | 'agent' | 'system';
  body: string;
  sentAt: string; // ISO timestamp
}

export interface Inquiry {
  id: string;
  ticketNumber: string;
  customerName: string;
  subject: string;
  category: InquiryCategory;
  channel: InquiryChannel;
  priority: Priority;
  status: InquiryStatus;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  slaDueAt: string;
  csatScore: number | null; // 1-5, null until resolved + rated
  thread: InquiryMessage[];
  orderValue: number | null;
  tags: string[];
}

export interface InquiryVolumePoint {
  date: string;
  custom_cake: number;
  allergen: number;
  delivery_delay: number;
  wholesale_complaint: number;
  order_change: number;
  general: number;
}
