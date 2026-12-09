import { INNINGS } from './types';
import type { CardDef, PlayerDef, Pitch, Style } from './types';
import { PITCHES } from './types';
import { card } from '../content/cards';
import type { Rng } from './rng';

export interface Situation { outs: number; risp: boolean; runnerOn1: boolean; basesEmpty: boolean; lead: number /* fielding team's lead */; inning: number; style?: Style }
export interface PitchOption { pitch: Pitch; cardId: string; w: number }
export interface SwingOption { cardId: string; w: number }

const BASIC_FOR: Record<Pitch, string> = { fastball: 'fastball', breaking: 'curve', offspeed: 'change' };

/** All (pitch, card) choices the AI pitcher might make, with probabilities summing to 1. */
export function aiPitchDist(pitcher: PlayerDef, s: Situation): PitchOption[] {
  const out: PitchOption[] = [];
  const mix = pitcher.mix ?? { fastball: .6, breaking: .25, offspeed: .15 };
  const riskyBias = (s.outs === 2 && s.risp ? 1.6 : 1) * (s.style === 'ace' ? 1.3 : 1) * (s.lead >= 3 ? .5 : 1);
  for (const p of PITCHES) {
    if (!mix[p]) continue;
    const opts: Record<string, number> = { [BASIC_FOR[p]]: 1 };
    if (p === 'fastball') {
      opts.contact_pitch = s.lead >= 3 ? 1.2 : .5;
      opts.paint = .45 * riskyBias;
      opts.climb = (s.outs === 2 ? .4 : .2) * riskyBias;
      if (s.runnerOn1 && s.outs < 2) opts.sinker = .7;
    }
    for (const c of pitcher.cards) { const d = card(c); if (d.side === 'def' && d.pitch === p && !d.tactic) opts[c] = (opts[c] ?? 0) + (d.risk === 'risky' ? .8 * riskyBias : .8); }
    const tw = Object.values(opts).reduce((a, b) => a + b, 0);
    for (const [cardId, w] of Object.entries(opts)) out.push({ pitch: p, cardId, w: mix[p] * w / tw });
  }
  return out;
}

/** All swing cards the AI batter might choose, with probabilities summing to 1. */
export function aiSwingDist(b: PlayerDef, s: Situation): SwingOption[] {
  const st = b.bats!;
  const o: Record<string, number> = { swing: 2 };
  const lateClose = s.inning >= INNINGS - 1 && Math.abs(s.lead) <= 1;
  o.power = (st.power >= 7 ? 1.6 : .5) * (s.outs <= 1 ? 1 : .7) * (s.style === 'power' ? 1.5 : 1);
  o.contact = (s.risp && s.outs < 2 ? 1.6 : .6) * (s.style === 'contact' ? 1.5 : 1) * (st.contact >= 7 ? 1.3 : 1);
  o.take = st.eye >= 7 ? .8 : .3;
  if (s.runnerOn1 && s.outs === 0 && lateClose && st.power <= 5) o.bunt = 1;
  if (s.basesEmpty && st.speed >= 8) o.drag_bunt = .4 * (s.style === 'speed' ? 1.5 : 1);
  const tw = Object.values(o).reduce((a, b) => a + b, 0);
  return Object.entries(o).map(([cardId, w]) => ({ cardId, w: w / tw }));
}

export function sample<T extends { w: number }>(list: T[], rng: Rng): T {
  let r = rng.next() * list.reduce((a, x) => a + x.w, 0);
  for (const x of list) { r -= x.w; if (r < 0) return x; }
  return list[list.length - 1];
}

export type ReadLevel = 'exact' | 'vague' | 'none';
export interface Read { level: ReadLevel; pitch?: Pitch; family?: 'hard' | 'soft'; risk?: CardDef['risk']; cardId?: string; mix: Record<Pitch, number> }
export const familyOf = (p: Pitch): 'hard' | 'soft' => (p === 'fastball' ? 'hard' : 'soft');

const level = (skill: number, rng: Rng): ReadLevel => { const r = rng.next(); return r < skill * .6 ? 'exact' : r < skill ? 'vague' : 'none'; };

/** Scouting read on a pitch. Never lies: exact names the real pitch family, vague names hard/soft. */
export function makeRead(actual: Pitch, mix: Record<Pitch, number>, skill: number, rng: Rng): Read {
  const l = level(skill, rng);
  if (l === 'exact') return { level: l, pitch: actual, family: familyOf(actual), mix };
  if (l === 'vague') return { level: l, family: familyOf(actual), mix };
  return { level: l, mix };
}
/** Read on a batter's approach (when the user is pitching). Exact names the card, vague the risk. */
export function approachRead(actual: CardDef, mix: Record<Pitch, number>, skill: number, rng: Rng): Read {
  const l = level(skill, rng);
  if (l === 'exact') return { level: l, cardId: actual.id, risk: actual.risk, mix };
  if (l === 'vague') return { level: l, risk: actual.risk, mix };
  return { level: l, mix };
}
export const pitchMatchesRead = (r: Read, p: Pitch) => (r.pitch ? r.pitch === p : r.family ? familyOf(p) === r.family : true);
export const swingMatchesRead = (r: Read, c: CardDef) => (r.cardId ? r.cardId === c.id : r.risk ? r.risk === c.risk : true);
