import { OUTCOMES, HITS, type CardDef, type HitterStats, type Odds, type PitcherStats, type Pitch } from './types';

/** League-average outcome weights for an average hitter vs an average pitcher. Tuned by scripts/sim.ts. */
/** Played cards are amplified: with fewer decisions per game, each one should swing the at-bat. */
export const CARD_AMP = 1.3, OWNER_AMP = 1.4;
export const LEAGUE: Odds = { K: 22, GB: 23, FB: 22, BB: 7.5, '1B': 14.5, '2B': 4.6, '3B': .7, HR: 3 };
const f = (s: number) => Math.pow(1.12, s - 5);

export interface OddsCtx {
  defGlove: number;
  offOdds?: Partial<Odds>; defOdds?: Partial<Odds>;
  ownerBonus?: boolean; pitchOwnerBonus?: boolean; risp?: boolean;
}

function applyCard(o: Odds, c: CardDef, amp: number) {
  for (const k of OUTCOMES) { const m = c.mult[k]; if (m != null) o[k] *= Math.max(.05, 1 + (m - 1) * amp); }
}

export function oddsFor(b: HitterStats, p: PitcherStats, fatigue: number, swing: CardDef, pitchCard: CardDef, pitch: Pitch, ctx: OddsCtx): Odds {
  const o: Odds = { ...LEAGUE };
  o.K *= f(p.stuff) / f(b.contact) / Math.sqrt(f(b.eye));
  o.BB *= f(b.eye) / f(p.control);
  o['1B'] *= f(b.contact);
  o['2B'] *= Math.pow(f(b.power), .6);
  o['3B'] *= Math.pow(f(b.power), .6) * f(b.speed);
  o.HR *= Math.pow(f(b.power), 1.4) / Math.sqrt(f(p.stuff));
  o.GB *= Math.pow(f(p.stuff), .3); o.FB *= Math.pow(f(p.stuff), .3);
  const fat = Math.min(1.5, Math.max(0, fatigue));
  for (const k of [...HITS, 'BB'] as const) o[k] *= 1 + .35 * fat;
  o.K *= Math.max(.4, 1 - .3 * fat);

  applyCard(o, swing, (swing.basic ? 1 : CARD_AMP) * (ctx.ownerBonus ? OWNER_AMP : 1) * (swing.risp && ctx.risp ? 2 : 1));
  const v = swing.vs?.[pitch];
  if (v != null) { for (const k of HITS) o[k] *= v; o.K /= Math.sqrt(v); }
  applyCard(o, pitchCard, (pitchCard.basic ? 1 : CARD_AMP) * (ctx.pitchOwnerBonus ? OWNER_AMP : 1));
  for (const [k, m] of Object.entries(ctx.offOdds ?? {})) o[k as keyof Odds] *= m as number;
  for (const [k, m] of Object.entries(ctx.defOdds ?? {})) o[k as keyof Odds] *= m as number;

  const shift = Math.max(0, Math.min(o['1B'] * .5, o['1B'] * .03 * (ctx.defGlove - 5)));
  o['1B'] -= shift; o.GB += shift;
  if (ctx.defGlove < 5) { const back = o.GB * .02 * (5 - ctx.defGlove); o.GB -= back; o['1B'] += back; }
  return normalize(o);
}

export function normalize(o: Odds): Odds {
  const t = OUTCOMES.reduce((a, k) => a + Math.max(0, o[k]), 0);
  const r = {} as Odds; for (const k of OUTCOMES) r[k] = Math.max(0, o[k]) / t; return r;
}

export function blend(list: { w: number; odds: Odds }[]): Odds {
  const tw = list.reduce((a, x) => a + x.w, 0);
  const r = {} as Odds; for (const k of OUTCOMES) r[k] = list.reduce((a, x) => a + x.w * x.odds[k], 0) / tw;
  return r;
}
