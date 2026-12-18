import type { Lead, LeadSegment, LeadSource, LeadStage, Priority, Scenario, StageEvent } from '../types';
import { LEAD_STAGES } from '../types';
import { DEFAULT_SEED, Rng, fullName } from './seed';

const SEGMENTS: LeadSegment[] = ['cafe', 'hotel', 'wedding', 'corporate-catering', 'event-planner', 'retail-reseller'];
const SOURCES: LeadSource[] = ['referral', 'website-form', 'trade-show', 'cold-outreach', 'social-media', 'repeat-customer'];
const OWNERS = ['Priya Nathan', 'Derek Muthu', 'Hana Suzuki', 'Marcus Webb'];

const COMPANY_PREFIXES: Record<LeadSegment, string[]> = {
  cafe: ['Corner Bean', 'Daily Grind', 'Maple & Co', 'The Roast House', 'Brew Lane'],
  hotel: ['Harborview Hotel', 'Grandview Suites', 'The Linden Hotel', 'Summit Boutique Hotel', 'Pearl & Pine Inn'],
  wedding: ['Willow Creek Weddings', 'The Ivory Barn', 'Rosemont Events', 'Evergreen Gardens Venue', 'Lakeside Pavilion'],
  'corporate-catering': ['Nexora Technologies', 'BrightPath Consulting', 'Orbit Financial Group', 'Vantage Law Partners', 'Meridian Health Systems'],
  'event-planner': ['Celeste Events Co.', 'Milestone Planning', 'Elevate Occasions', 'Bloom & Co. Events', 'Signature Affairs'],
  'retail-reseller': ['Pantry Market Co-op', 'Urban Grocer', 'Foothill Farm Stand', 'GreenBasket Retail', 'Haven General Store'],
};

const VOLUME_BY_SEGMENT: Record<LeadSegment, string[]> = {
  cafe: ['40 pastries/day', '70 pastries/day', '120 pastries/day'],
  hotel: ['200 breakfast items/day', '350 breakfast items/day', '500 breakfast items/day'],
  wedding: ['1 event — 150 guests', '1 event — 220 guests', '1 event — 80 guests'],
  'corporate-catering': ['25 boxed lunches/wk', '60 boxed lunches/wk', '150 boxed lunches/wk'],
  'event-planner': ['3-5 events/quarter', '6-10 events/quarter', '2 events/quarter'],
  'retail-reseller': ['150 units/wk wholesale', '400 units/wk wholesale', '900 units/wk wholesale'],
};

const NEXT_ACTIONS = [
  'Send updated wholesale pricing sheet',
  'Schedule tasting session',
  'Follow up on contract redlines',
  'Confirm delivery schedule & minimums',
  'Send sample box',
  'Call to confirm event date hold',
  'Share allergen & nutrition documentation',
  'Negotiate recurring order discount',
];

function buildHistory(rng: Rng, stage: LeadStage, createdAt: Date): StageEvent[] {
  const stageIndex = LEAD_STAGES.indexOf(stage);
  const history: StageEvent[] = [];
  let cursor = new Date(createdAt);
  const path = stage === 'lost' ? ['new', 'qualified', 'proposal-sent', 'lost'] : LEAD_STAGES.slice(0, Math.max(stageIndex + 1, 1));

  for (const s of path) {
    history.push({ stage: s as LeadStage, enteredAt: cursor.toISOString() });
    cursor = new Date(cursor.getTime() + rng.int(2, 9) * 24 * 60 * 60 * 1000);
  }
  return history;
}

export function generateLeads(scenario: Scenario, seed = DEFAULT_SEED): Lead[] {
  const rng = new Rng(seed + 11 + (scenario === 'holiday-rush' ? 777 : 0));
  const count = scenario === 'holiday-rush' ? 34 : 20;
  const leads: Lead[] = [];

  const stageWeights: { value: LeadStage; weight: number }[] =
    scenario === 'holiday-rush'
      ? [
          { value: 'new', weight: 10 },
          { value: 'qualified', weight: 9 },
          { value: 'proposal-sent', weight: 8 },
          { value: 'negotiation', weight: 7 },
          { value: 'won', weight: 5 },
          { value: 'lost', weight: 2 },
        ]
      : [
          { value: 'new', weight: 6 },
          { value: 'qualified', weight: 5 },
          { value: 'proposal-sent', weight: 4 },
          { value: 'negotiation', weight: 3 },
          { value: 'won', weight: 4 },
          { value: 'lost', weight: 3 },
        ];

  for (let i = 0; i < count; i++) {
    const segment = rng.pick(SEGMENTS);
    const stage = rng.pickWeighted(stageWeights);
    const createdAt = rng.daysAgo(rng.int(5, 90));
    const leadScore = rng.int(20, 98);
    const priority: Priority = leadScore > 80 ? 'urgent' : leadScore > 60 ? 'high' : leadScore > 40 ? 'medium' : 'low';
    const dealBase = { cafe: 18000, hotel: 65000, wedding: 9000, 'corporate-catering': 42000, 'event-planner': 28000, 'retail-reseller': 55000 }[segment];
    const lastContactedAt = rng.daysAgo(rng.int(0, 20));
    const needsFollowUp = stage !== 'won' && stage !== 'lost' && rng.int(0, 20) - rng.int(0, 20) > 2 ? true : rng.bool(0.3);

    leads.push({
      id: `lead-${i + 1}`,
      companyName: rng.pick(COMPANY_PREFIXES[segment]),
      contactName: fullName(rng),
      contactEmail: `contact${i + 1}@example-business.com`,
      segment,
      stage,
      source: rng.pick(SOURCES),
      priority,
      leadScore,
      estimatedWeeklyVolume: rng.pick(VOLUME_BY_SEGMENT[segment]),
      dealValue: Math.round((dealBase * rng.float(0.6, 1.6)) / 100) * 100,
      nextAction: rng.pick(NEXT_ACTIONS),
      nextActionDueAt: rng.daysFromNow(rng.int(-3, 10)).toISOString(),
      owner: rng.pick(OWNERS),
      createdAt: createdAt.toISOString(),
      lastContactedAt: lastContactedAt.toISOString(),
      needsFollowUp,
      history: buildHistory(rng, stage, createdAt),
    });
  }

  // Guarantee a clear high-score, overdue-follow-up edge case.
  leads[0] = {
    ...leads[0],
    leadScore: 96,
    priority: 'urgent',
    stage: 'negotiation',
    needsFollowUp: true,
    nextAction: 'Finalize weekly order contract before competitor decision deadline',
    nextActionDueAt: rng.daysAgo(2).toISOString(),
    companyName: 'Harborview Hotel Group',
    segment: 'hotel',
    dealValue: 182000,
  };

  return rng.shuffle(leads);
}
