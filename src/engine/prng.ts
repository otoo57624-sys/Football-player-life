export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type SeededRng = {
  next: () => number;
  int: (min: number, max: number) => number;
  float: (min: number, max: number) => number;
  pick: <T>(items: readonly T[]) => T;
  weightedPick: <T>(items: readonly { item: T; weight: number }[]) => T;
  shuffle: <T>(items: readonly T[]) => T[];
  chance: (probability: number) => boolean;
};

export function createRng(seed: string | number): SeededRng {
  let state = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  if (state === 0) state = 0x6d2b79f5;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    if (hi <= lo) return lo;
    return Math.floor(next() * (hi - lo + 1)) + lo;
  };

  const float = (min: number, max: number): number => {
    return min + next() * (max - min);
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array');
    }
    return items[Math.floor(next() * items.length)] as T;
  };

  const weightedPick = <T>(items: readonly { item: T; weight: number }[]): T => {
    const total = items.reduce((acc, entry) => acc + Math.max(0, entry.weight), 0);
    if (total <= 0) {
      return items[0]!.item;
    }
    let roll = next() * total;
    for (const entry of items) {
      const w = Math.max(0, entry.weight);
      if (roll <= w) return entry.item;
      roll -= w;
    }
    return items[items.length - 1]!.item;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  };

  const chance = (probability: number): boolean => next() < probability;

  return { next, int, float, pick, weightedPick, shuffle, chance };
}

export function seededRandom(seed: string | number): () => number {
  return createRng(seed).next;
}

export function generateRandomSeed(entropyCounter = 0): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const now = Date.now() + entropyCounter * 7919;
  const rng = createRng(`SEED-${now}-${Math.floor(Math.random() * 999999)}`);
  let out = 'DESTINY-';
  for (let i = 0; i < 6; i++) {
    out += chars[rng.int(0, chars.length - 1)];
  }
  return out;
}
