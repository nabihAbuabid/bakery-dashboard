import type {
  Inquiry,
  InquiryCategory,
  InquiryChannel,
  InquiryMessage,
  InquiryStatus,
  InquiryVolumePoint,
  Priority,
  Scenario,
} from '../types';
import { DEFAULT_SEED, Rng, fullName } from './seed';

const CATEGORIES: InquiryCategory[] = [
  'custom-cake',
  'allergen',
  'delivery-delay',
  'wholesale-complaint',
  'order-change',
  'general',
];

const CHANNELS: InquiryChannel[] = ['email', 'phone', 'chat', 'social', 'in-store'];

const AGENTS = ['Jordan Pace', 'Mei Lin', 'Carlos Vega', 'Aisha Bello', 'Sam Okonjo', null];

const SUBJECTS: Record<InquiryCategory, string[]> = {
  'custom-cake': [
    'Custom cake design question for anniversary',
    'Tiered wedding cake tasting request',
    'Gender reveal cake color change',
    'Birthday cake inscription typo',
    'Need cake topper swap before pickup',
  ],
  allergen: [
    'Is the sourdough loaf nut-free?',
    'Gluten-free cross-contamination concern',
    'Dairy-free buttercream clarification',
    'Sesame allergy question on bagels',
    'Ingredient list request for croissants',
  ],
  'delivery-delay': [
    'Wedding cake delivery running late',
    'Catering order missed the morning window',
    'Van delayed for office breakfast order',
    'Delivery driver could not find address',
    'Event order delivered 2 hours late',
  ],
  'wholesale-complaint': [
    'Wholesale pastry order short on quantity',
    'Café partner received stale baguettes',
    'Hotel breakfast order wrong items',
    'Invoice discrepancy on bulk muffin order',
    'Quality complaint on croissant batch',
  ],
  'order-change': [
    'Need to change pickup time for order',
    'Swap cupcake flavors before Saturday',
    'Add 2 dozen cookies to existing order',
    'Change delivery address for catering order',
    'Cancel one item from wholesale order',
  ],
  general: [
    'Do you cater corporate events?',
    'What are your holiday hours?',
    'Can I reserve a private tasting room?',
    'Loyalty program question',
    'Feedback on new seasonal menu',
  ],
};

const TAGS: Record<InquiryCategory, string[]> = {
  'custom-cake': ['custom-order', 'design', 'wedding'],
  allergen: ['allergen', 'safety', 'ingredients'],
  'delivery-delay': ['logistics', 'delivery', 'time-sensitive'],
  'wholesale-complaint': ['wholesale', 'b2b', 'quality'],
  'order-change': ['modification', 'scheduling'],
  general: ['inquiry', 'info'],
};

function buildThread(rng: Rng, customerName: string, subject: string, createdAt: Date, status: InquiryStatus): InquiryMessage[] {
  const thread: InquiryMessage[] = [
    {
      id: `msg-${rng.int(1000, 9999)}`,
      author: customerName,
      authorType: 'customer',
      body: `Hi, I'm reaching out about: ${subject}. Could someone help me with this?`,
      sentAt: createdAt.toISOString(),
    },
  ];

  if (status !== 'open') {
    const replyAt = new Date(createdAt.getTime() + rng.int(1, 6) * 60 * 60 * 1000);
    thread.push({
      id: `msg-${rng.int(1000, 9999)}`,
      author: rng.pick(AGENTS.filter((a): a is string => a !== null)),
      authorType: 'agent',
      body: 'Thanks for reaching out! Let me look into this and get back to you shortly.',
      sentAt: replyAt.toISOString(),
    });
  }

  if (status === 'resolved' || status === 'waiting-on-customer' || status === 'escalated') {
    const followAt = new Date(createdAt.getTime() + rng.int(7, 30) * 60 * 60 * 1000);
    thread.push({
      id: `msg-${rng.int(1000, 9999)}`,
      author: customerName,
      authorType: 'customer',
      body: status === 'escalated' ? "This still isn't resolved — I'd like to speak with a manager." : 'That works, thank you for clarifying!',
      sentAt: followAt.toISOString(),
    });
  }

  if (status === 'resolved') {
    const closeAt = new Date(createdAt.getTime() + rng.int(31, 48) * 60 * 60 * 1000);
    thread.push({
      id: `msg-${rng.int(1000, 9999)}`,
      author: 'system',
      authorType: 'system',
      body: 'Ticket marked as resolved.',
      sentAt: closeAt.toISOString(),
    });
  }

  return thread;
}

export function generateInquiries(scenario: Scenario, seed = DEFAULT_SEED): Inquiry[] {
  const rng = new Rng(seed + (scenario === 'holiday-rush' ? 777 : 0));
  const count = scenario === 'holiday-rush' ? 42 : 24;
  const inquiries: Inquiry[] = [];

  const statusWeights: { value: InquiryStatus; weight: number }[] =
    scenario === 'holiday-rush'
      ? [
          { value: 'open', weight: 30 },
          { value: 'in-progress', weight: 25 },
          { value: 'waiting-on-customer', weight: 15 },
          { value: 'resolved', weight: 20 },
          { value: 'escalated', weight: 10 },
        ]
      : [
          { value: 'open', weight: 18 },
          { value: 'in-progress', weight: 20 },
          { value: 'waiting-on-customer', weight: 12 },
          { value: 'resolved', weight: 44 },
          { value: 'escalated', weight: 6 },
        ];

  for (let i = 0; i < count; i++) {
    const category = rng.pick(CATEGORIES);
    const channel = rng.pick(CHANNELS);
    const status = rng.pickWeighted(statusWeights);
    const createdAt = rng.daysAgo(rng.int(0, 21));
    const priority: Priority =
      category === 'allergen'
        ? rng.pickWeighted([
            { value: 'urgent' as Priority, weight: 3 },
            { value: 'high' as Priority, weight: 5 },
            { value: 'medium' as Priority, weight: 2 },
          ])
        : rng.pickWeighted([
            { value: 'low' as Priority, weight: 3 },
            { value: 'medium' as Priority, weight: 5 },
            { value: 'high' as Priority, weight: 3 },
            { value: 'urgent' as Priority, weight: 1 },
          ]);

    const slaHours = priority === 'urgent' ? 2 : priority === 'high' ? 8 : priority === 'medium' ? 24 : 48;
    const slaDueAt = new Date(createdAt.getTime() + slaHours * 60 * 60 * 1000);
    const customerName = fullName(rng);
    const subject = rng.pick(SUBJECTS[category]);

    const firstResponseHours = status === 'open' ? null : rng.int(1, Math.max(1, Math.round(slaHours * 0.6)));
    const firstResponseAt = firstResponseHours === null ? null : new Date(createdAt.getTime() + firstResponseHours * 60 * 60 * 1000).toISOString();
    const metSlaChance = scenario === 'holiday-rush' ? 0.55 : 0.82;
    const resolvedAt =
      status === 'resolved'
        ? new Date(
            createdAt.getTime() +
              (rng.bool(metSlaChance)
                ? rng.int((firstResponseHours ?? 1) + 1, Math.max((firstResponseHours ?? 1) + 2, Math.round(slaHours * 0.9)))
                : rng.int(slaHours + 1, slaHours + 30)) *
                60 *
                60 *
                1000,
          ).toISOString()
        : null;

    inquiries.push({
      id: `inq-${i + 1}`,
      ticketNumber: `CS-${(2000 + i).toString()}`,
      customerName,
      subject,
      category,
      channel,
      priority,
      status,
      assignee: status === 'open' ? null : rng.pick(AGENTS.filter((a): a is string => a !== null)),
      createdAt: createdAt.toISOString(),
      updatedAt: (firstResponseAt ?? createdAt.toISOString()),
      firstResponseAt,
      resolvedAt,
      slaDueAt: slaDueAt.toISOString(),
      csatScore: status === 'resolved' ? rng.pick([3, 4, 4, 5, 5, 5, 2]) : null,
      thread: buildThread(rng, customerName, subject, createdAt, status),
      orderValue: category === 'custom-cake' || category === 'wholesale-complaint' ? rng.int(45, 1200) : null,
      tags: TAGS[category],
    });
  }

  // Guarantee at least one clearly overdue-SLA edge case for QA/demo purposes.
  inquiries[0] = {
    ...inquiries[0],
    status: 'open',
    priority: 'urgent',
    category: 'allergen',
    subject: 'URGENT: severe nut allergy reaction reported after pickup',
    slaDueAt: rng.hoursAgo(5).toISOString(),
    createdAt: rng.hoursAgo(9).toISOString(),
    firstResponseAt: null,
    assignee: null,
  };

  return rng.shuffle(inquiries);
}

export function generateInquiryVolume(scenario: Scenario): InquiryVolumePoint[] {
  const rng = new Rng(DEFAULT_SEED + 3 + (scenario === 'holiday-rush' ? 777 : 0));
  const points: InquiryVolumePoint[] = [];
  const multiplier = scenario === 'holiday-rush' ? 2.4 : 1;

  for (let i = 13; i >= 0; i--) {
    const date = rng.daysAgo(i);
    points.push({
      date: date.toISOString().slice(0, 10),
      custom_cake: Math.round(rng.int(1, 5) * multiplier),
      allergen: Math.round(rng.int(0, 3) * multiplier),
      delivery_delay: Math.round(rng.int(0, 4) * multiplier),
      wholesale_complaint: Math.round(rng.int(0, 2) * multiplier),
      order_change: Math.round(rng.int(1, 4) * multiplier),
      general: Math.round(rng.int(1, 3) * multiplier),
    });
  }

  return points;
}
