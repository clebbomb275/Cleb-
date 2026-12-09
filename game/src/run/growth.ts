import type { BoxLine } from '../engine/game';
import type { Mods, PlayerDef } from '../engine/types';
import type { Rng } from '../engine/rng';

export const XP_PER_LEVEL = 4;
export function xpFrom(line: BoxLine, pitcher: boolean, mult = 1): number {
  const raw = pitcher ? line.outs / 3 + line.k * .5 - line.ra * .3 : line.h + line.xbh + line.hr * 2 + line.rbi + line.bb * .5 + line.sb;
  return Math.max(0, raw) * mult;
}
export interface LuckEvent { id: string; kind: 'injury' | 'hot' | 'cold' | 'healed'; games?: number }
export interface Luckable { injured: number; hot: number }
/** Tick existing injuries/streaks, then roll new ones for players who played. */
export function rollLuck(insts: Record<string, Luckable>, played: string[], defs: (id: string) => PlayerDef, mods: Mods, rng: Rng): LuckEvent[] {
  const ev: LuckEvent[] = [];
  for (const [id, p] of Object.entries(insts)) {
    if (p.injured > 0) { p.injured--; if (!p.injured) ev.push({ id, kind: 'healed' }); }
    if (p.hot > 0) p.hot--; else if (p.hot < 0) p.hot++;
  }
  for (const id of played) {
    const p = insts[id], d = defs(id); if (!p) continue;
    if (!p.injured && rng.chance(d.injuryRisk * .08 * (mods.injuryMult ?? 1))) { p.injured = 1 + rng.int(3); p.hot = 0; ev.push({ id, kind: 'injury', games: p.injured }); continue; }
    if (p.hot === 0 && rng.chance(d.streaky * .25)) {
      const hot = rng.chance(Math.min(.85, .5 * (mods.hotMult ?? 1)));
      const n = 2 + rng.int(2); p.hot = hot ? n : -n; ev.push({ id, kind: hot ? 'hot' : 'cold', games: n });
    }
  }
  return ev;
}
