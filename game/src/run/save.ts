import { ARCHETYPES } from '../content/teams';
import type { RunState } from './run';

export const SAVE_VERSION = 1;
const KEY = 'dd-run', META = 'dd-meta';
export interface Meta { unlocked: string[]; titles: number }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

export function defaultStore(): Store { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } }

export function saveRun(r: RunState, s: Store = defaultStore()) { try { s?.setItem(KEY, JSON.stringify(r)); } catch { /* storage full or blocked: keep playing */ } }
export function loadRun(s: Store = defaultStore()): RunState | null {
  try {
    const raw = s?.getItem(KEY); if (!raw) return null;
    const r = JSON.parse(raw);
    if (!r || r.version !== SAVE_VERSION || !r.roster || !r.players) return null;
    if ((r.phase === 'draft' && !r.draft) || (r.phase === 'game' && !r.game)) return null;
    if (!r.capV12) { r.cap += 30; r.capV12 = true; }
    return r as RunState;
  } catch { return null; }
}
export function clearRun(s: Store = defaultStore()) { try { s?.removeItem(KEY); } catch { /* ignore */ } }
export function loadMeta(s: Store = defaultStore()): Meta {
  try { const m = JSON.parse(s?.getItem(META) ?? 'null'); if (m && Array.isArray(m.unlocked)) return { unlocked: m.unlocked, titles: m.titles | 0 }; } catch { /* ignore */ }
  return { unlocked: [], titles: 0 };
}
export function saveMeta(m: Meta, s: Store = defaultStore()) { try { s?.setItem(META, JSON.stringify(m)); } catch { /* ignore */ } }

/** Record a won title in meta, once per run, as soon as the World Series is won. */
export function claimTitle(m: Meta, r: RunState, s: Store = defaultStore()): boolean {
  if (r.phase !== 'champion' || r.titleClaimed) return false;
  r.titleClaimed = true; m.titles++; m.unlocked = [...new Set([...m.unlocked, ...ARCHETYPES])]; saveMeta(m, s);
  return true;
}
