import type {
  ConsumptionPoint,
  DeliveryRoute,
  ReorderStatus,
  RouteStatus,
  RouteStop,
  Scenario,
  StockCategory,
  StockItem,
} from '../types';
import { DEFAULT_SEED, Rng } from './seed';

const ITEM_CATALOG: { name: string; category: StockCategory; unit: string; par: number; perishable: boolean }[] = [
  { name: 'All-Purpose Flour', category: 'flour-grain', unit: 'kg', par: 400, perishable: false },
  { name: 'Bread Flour', category: 'flour-grain', unit: 'kg', par: 350, perishable: false },
  { name: 'Whole Wheat Flour', category: 'flour-grain', unit: 'kg', par: 150, perishable: false },
  { name: 'Unsalted Butter', category: 'dairy-fat', unit: 'kg', par: 180, perishable: true },
  { name: 'Heavy Cream', category: 'dairy-fat', unit: 'L', par: 90, perishable: true },
  { name: 'Whole Milk', category: 'dairy-fat', unit: 'L', par: 120, perishable: true },
  { name: 'Cream Cheese', category: 'dairy-fat', unit: 'kg', par: 60, perishable: true },
  { name: 'Active Dry Yeast', category: 'leavening', unit: 'kg', par: 25, perishable: true },
  { name: 'Baking Powder', category: 'leavening', unit: 'kg', par: 18, perishable: false },
  { name: 'Baking Soda', category: 'leavening', unit: 'kg', par: 15, perishable: false },
  { name: 'Raspberry Filling', category: 'fillings-flavoring', unit: 'kg', par: 45, perishable: true },
  { name: 'Chocolate Ganache', category: 'fillings-flavoring', unit: 'kg', par: 55, perishable: true },
  { name: 'Vanilla Bean Paste', category: 'fillings-flavoring', unit: 'L', par: 12, perishable: false },
  { name: 'Almond Flour', category: 'fillings-flavoring', unit: 'kg', par: 40, perishable: false },
  { name: 'Granulated Sugar', category: 'sweeteners', unit: 'kg', par: 300, perishable: false },
  { name: 'Brown Sugar', category: 'sweeteners', unit: 'kg', par: 120, perishable: false },
  { name: 'Honey', category: 'sweeteners', unit: 'kg', par: 35, perishable: false },
  { name: 'Cake Boxes (10in)', category: 'packaging', unit: 'units', par: 500, perishable: false },
  { name: 'Pastry Boxes (small)', category: 'packaging', unit: 'units', par: 800, perishable: false },
  { name: 'Bakery Bags', category: 'packaging', unit: 'units', par: 1200, perishable: false },
  { name: 'Wholesale Crates', category: 'packaging', unit: 'units', par: 150, perishable: false },
];

const SUPPLIERS = ['Millbrook Grain Co.', 'Dairyland Supply', 'Golden Leaf Ingredients', 'PackRight Supplies', 'SweetSource Co-op'];

function classify(currentQty: number, reorderPoint: number): ReorderStatus {
  if (currentQty <= reorderPoint * 0.4) return 'critical';
  if (currentQty <= reorderPoint) return 'low';
  return 'ok';
}

export function generateStockItems(scenario: Scenario, seed = DEFAULT_SEED): StockItem[] {
  const rng = new Rng(seed + 41 + (scenario === 'holiday-rush' ? 777 : 0));
  const drawDownFactor = scenario === 'holiday-rush' ? 1.7 : 1;

  const items: StockItem[] = ITEM_CATALOG.map((base, idx) => {
    const reorderPoint = Math.round(base.par * 0.35);
    const rawQty = base.par * rng.float(0.15, 1.1);
    const currentQty = Math.round(Math.max(0, rawQty / drawDownFactor));
    let reorderStatus = classify(currentQty, reorderPoint);
    const wasReordered = reorderStatus !== 'ok' && rng.bool(0.3);
    if (wasReordered) reorderStatus = 'reordered';

    const expiryDate = base.perishable ? rng.daysFromNow(rng.int(1, 14)).toISOString() : null;

    return {
      id: `stock-${idx + 1}`,
      sku: `SKU-${1000 + idx}`,
      name: base.name,
      category: base.category,
      unit: base.unit,
      currentQty,
      parLevel: base.par,
      reorderPoint,
      reorderStatus,
      batchNumber: `B${rng.int(10000, 99999)}`,
      expiryDate,
      perishable: base.perishable,
      supplier: rng.pick(SUPPLIERS),
      lastReorderedAt: wasReordered ? rng.daysAgo(rng.int(0, 3)).toISOString() : null,
    };
  });

  // Guarantee a critical stockout edge case regardless of RNG outcome.
  items[0] = {
    ...items[0],
    currentQty: 12,
    reorderStatus: 'critical',
    lastReorderedAt: null,
  };

  // Guarantee a perishable-expiring-tomorrow edge case.
  items[4] = {
    ...items[4],
    expiryDate: rng.daysFromNow(1).toISOString(),
    reorderStatus: 'low',
  };

  return items;
}

const VAN_NAMES = ['Van 1 — Sourdough', 'Van 2 — Butterfly', 'Van 3 — Honeycomb', 'Van 4 — Flour Power'];
const DRIVERS = ['Theo Lindqvist', 'Ruby Costa', 'Felix Reyes', 'Ines Haddad'];
const STOP_NAMES = [
  'Riverside Café Partner', 'Harborview Hotel Kitchen', 'Downtown Office Tower Lobby', 'North Market Farmers Stand',
  'Westside Elementary Fundraiser', 'Union Square Wholesale Drop', 'Lakeside Pavilion Event', 'Central Hospital Cafeteria',
];

function buildRouteStops(rng: Rng, count: number, routeStatus: RouteStatus): RouteStop[] {
  const names = rng.shuffle(STOP_NAMES).slice(0, count);
  return names.map((name, idx) => {
    const windowStart = rng.hoursAgo(-idx * 1.5 + rng.int(-1, 1));
    const windowEnd = new Date(windowStart.getTime() + 45 * 60 * 1000);
    const isLateStop = routeStatus === 'delayed' && idx === names.length - 1;
    const isAtRiskStop = routeStatus === 'at-risk' && idx >= names.length - 2;
    const status: RouteStatus = isLateStop ? 'delayed' : isAtRiskStop ? 'at-risk' : idx < names.length - 1 ? 'completed' : routeStatus;
    const tempReadingC = rng.float(2.5, 7.5);

    return {
      id: `stop-${rng.int(10000, 99999)}`,
      name,
      address: `${rng.int(100, 999)} ${rng.pick(['Main St', 'Harbor Ave', 'Market St', 'Orchard Rd', 'Commerce Dr'])}`,
      etaWindowStart: windowStart.toISOString(),
      etaWindowEnd: windowEnd.toISOString(),
      actualArrival: status === 'completed' ? windowStart.toISOString() : null,
      tempReadingC: Math.round(tempReadingC * 10) / 10,
      tempOk: tempReadingC <= 7,
      status,
    };
  });
}

export function generateRoutes(scenario: Scenario, seed = DEFAULT_SEED): DeliveryRoute[] {
  const rng = new Rng(seed + 53 + (scenario === 'holiday-rush' ? 777 : 0));
  const routeStatusWeights: { value: RouteStatus; weight: number }[] =
    scenario === 'holiday-rush'
      ? [
          { value: 'on-time', weight: 2 },
          { value: 'at-risk', weight: 3 },
          { value: 'delayed', weight: 3 },
          { value: 'completed', weight: 2 },
        ]
      : [
          { value: 'on-time', weight: 5 },
          { value: 'at-risk', weight: 2 },
          { value: 'delayed', weight: 1 },
          { value: 'completed', weight: 4 },
        ];

  return VAN_NAMES.map((vanName, idx) => {
    const status = rng.pickWeighted(routeStatusWeights);
    return {
      id: `route-${idx + 1}`,
      vanName,
      driver: DRIVERS[idx],
      departedAt: rng.hoursAgo(rng.int(1, 4)).toISOString(),
      status,
      stops: buildRouteStops(rng, rng.int(3, 5), status),
    };
  });
}

export function generateConsumption(scenario: Scenario): ConsumptionPoint[] {
  const rng = new Rng(DEFAULT_SEED + 61 + (scenario === 'holiday-rush' ? 777 : 0));
  const multiplier = scenario === 'holiday-rush' ? 2.1 : 1;
  const points: ConsumptionPoint[] = [];

  for (let i = 13; i >= 0; i--) {
    const date = rng.daysAgo(i);
    const forecast = Math.round(rng.int(60, 90) * multiplier);
    points.push({
      date: date.toISOString().slice(0, 10),
      flour_grain: Math.round(rng.float(0.8, 1.2) * forecast),
      dairy_fat: Math.round(rng.float(0.5, 0.9) * forecast),
      leavening: Math.round(rng.float(0.1, 0.25) * forecast),
      fillings_flavoring: Math.round(rng.float(0.3, 0.6) * forecast),
      packaging: Math.round(rng.float(0.9, 1.3) * forecast),
      forecast,
    });
  }

  return points;
}
