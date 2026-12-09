/** Seeded RNG (mulberry32). Deterministic: the whole engine draws from one of these. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  static from(state: number): Rng { return new Rng(state); }
  state(): number { return this.s; }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number): number { return Math.floor(this.next() * n); }
  chance(p: number): boolean { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  shuffle<T>(a: readonly T[]): T[] {
    const c = a.slice();
    for (let i = c.length - 1; i > 0; i--) { const j = this.int(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    return c;
  }
  weighted<K extends string>(w: Record<K, number>): K {
    const keys = Object.keys(w) as K[];
    const total = keys.reduce((a, k) => a + Math.max(0, w[k]), 0);
    let r = this.next() * total;
    for (const k of keys) { r -= Math.max(0, w[k]); if (r < 0) return k; }
    return keys.filter(k => w[k] > 0).pop() ?? keys[0];
  }
}
