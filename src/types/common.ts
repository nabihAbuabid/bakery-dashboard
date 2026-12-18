export type Scenario = 'normal' | 'holiday-rush';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type DateRangeKey = '7d' | '30d' | '90d' | 'all';

export interface DateRange {
  start: Date | null;
  end: Date | null;
}
