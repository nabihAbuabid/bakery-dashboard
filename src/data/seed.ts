// Deterministic pseudo-random generator so mock data is stable across
// reloads but can be "reset" (re-rolled) by bumping the seed.

export function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private next: () => number;

  constructor(seed: number) {
    this.next = mulberry32(seed);
  }

  float(min = 0, max = 1): number {
    return min + this.next() * (max - min);
  }

  int(min: number, max: number): number {
    return Math.floor(this.float(min, max + 1));
  }

  pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length - 1)];
  }

  pickWeighted<T>(items: readonly { value: T; weight: number }[]): T {
    const total = items.reduce((sum, i) => sum + i.weight, 0);
    let roll = this.float(0, total);
    for (const item of items) {
      if (roll < item.weight) return item.value;
      roll -= item.weight;
    }
    return items[items.length - 1].value;
  }

  bool(trueChance = 0.5): boolean {
    return this.next() < trueChance;
  }

  daysAgo(days: number): Date {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  }

  daysFromNow(days: number): Date {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  }

  hoursAgo(hours: number): Date {
    const d = new Date();
    d.setHours(d.getHours() - hours);
    return d;
  }

  shuffle<T>(items: T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

export const DEFAULT_SEED = 20261218;

export const FIRST_NAMES = [
  'Maria', 'James', 'Amara', 'Liam', 'Sofia', 'Noah', 'Priya', 'Ethan', 'Yuki', 'Omar',
  'Grace', 'Lucas', 'Fatima', 'Henry', 'Elena', 'Marcus', 'Chloe', 'Daniel', 'Nadia', 'Felix',
  'Isla', 'Theo', 'Ava', 'Kai', 'Ruby', 'Samuel', 'Zara', 'Leo', 'Ines', 'Caleb',
];

export const LAST_NAMES = [
  'Torres', 'Whitfield', 'Okafor', 'Bennett', 'Rossi', 'Park', 'Sharma', 'Dubois', 'Tanaka', 'Haddad',
  'Lindqvist', 'Moreau', 'Khalil', 'Petrov', 'Alvarez', 'Nakamura', 'Fischer', 'Adeyemi', 'Costa', 'Reyes',
];

export function fullName(rng: Rng): string {
  return `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`;
}

export function isoDaysAgo(rng: Rng, days: number): string {
  return rng.daysAgo(days).toISOString();
}
