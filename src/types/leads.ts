import type { Priority } from './common';

export type LeadSegment = 'cafe' | 'hotel' | 'wedding' | 'corporate-catering' | 'event-planner' | 'retail-reseller';

export type LeadStage = 'new' | 'qualified' | 'proposal-sent' | 'negotiation' | 'won' | 'lost';

export type LeadSource = 'referral' | 'website-form' | 'trade-show' | 'cold-outreach' | 'social-media' | 'repeat-customer';

export interface StageEvent {
  stage: LeadStage;
  enteredAt: string;
  note?: string;
}

export interface Lead {
  id: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  segment: LeadSegment;
  stage: LeadStage;
  source: LeadSource;
  priority: Priority;
  leadScore: number; // 0-100
  estimatedWeeklyVolume: string; // e.g. "120 pastries/wk"
  dealValue: number; // annualized estimated value in USD
  nextAction: string;
  nextActionDueAt: string;
  owner: string;
  createdAt: string;
  lastContactedAt: string;
  needsFollowUp: boolean;
  history: StageEvent[];
}

export const LEAD_STAGES: LeadStage[] = ['new', 'qualified', 'proposal-sent', 'negotiation', 'won', 'lost'];
