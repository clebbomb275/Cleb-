export type Outcome = 'K' | 'GB' | 'FB' | 'BB' | '1B' | '2B' | '3B' | 'HR';
export const OUTCOMES: Outcome[] = ['K', 'GB', 'FB', 'BB', '1B', '2B', '3B', 'HR'];
export const HITS: Outcome[] = ['1B', '2B', '3B', 'HR'];
export type Odds = Record<Outcome, number>;
export type Pitch = 'fastball' | 'breaking' | 'offspeed';
export const PITCHES: Pitch[] = ['fastball', 'breaking', 'offspeed'];
export type Pos = 'C' | '1B' | '2B' | '3B' | 'SS' | 'LF' | 'CF' | 'RF' | 'DH' | 'SP' | 'RP';
export const FIELD_POS: Pos[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

export interface HitterStats { contact: number; power: number; speed: number; eye: number; glove: number }
export interface PitcherStats { stuff: number; control: number; stamina: number }

/** Regulation length of a game. */
export const INNINGS = 5;

export interface PlayerDef {
  id: string; name: string; pos: Pos;
  bats?: HitterStats; pitches?: PitcherStats; mix?: Record<Pitch, number>;
  salary: number; rarity: 0 | 1 | 2;
  injuryRisk: number; streaky: number; backstory: string; cards: string[];
  /** Emergency call-up from the minors: plays only while a regular is hurt. */
  callup?: boolean;
}

export type Risk = 'safe' | 'normal' | 'risky';
export interface CardDef {
  id: string; name: string; side: 'off' | 'def'; risk: Risk; text: string;
  mult: Partial<Odds>;
  vs?: Partial<Record<Pitch, number>>;
  pitch?: Pitch;          // defense cards: which pitch family is thrown
  stamina?: number;       // extra fatigue (negative refunds)
  tactic?: 'steal' | 'bunt' | 'ibb';
  buntHit?: number;       // extra bunt-hit chance
  stealBonus?: number;
  risp?: boolean;         // effect doubled with runners in scoring position
  basic?: boolean;
  upgradeTo?: string;
}

export interface Mods {
  readBonus?: number; offOdds?: Partial<Odds>; defOdds?: Partial<Odds>;
  relieverFatigue?: number; starterFatigue?: number; homerCash?: number; winCash?: number;
  rally?: boolean; stealBonus?: number; injuryMult?: number; hotMult?: number; faSlots?: number; xpMult?: number;
}

export interface PowerUpDef { id: string; name: string; text: string; cost: number; mods: Mods }

export type Style = 'power' | 'speed' | 'ace' | 'balanced' | 'contact';
export interface TeamDef {
  id: string; name: string; text?: string;
  lineup: string[]; bench: string[]; rotation: string[]; bullpen: string[];
  style: Style; tier: number; mods?: Mods;
}
export interface OpponentDef { id: string; name: string; style: Style; tier: number }

export function mergeMods(list: Mods[]): Mods {
  const m: Mods = { offOdds: {}, defOdds: {} };
  for (const x of list) {
    for (const k of ['readBonus', 'homerCash', 'winCash', 'stealBonus', 'faSlots'] as const) if (x[k]) m[k] = (m[k] ?? 0) + x[k]!;
    for (const k of ['relieverFatigue', 'starterFatigue', 'injuryMult', 'hotMult', 'xpMult'] as const) if (x[k] != null) m[k] = (m[k] ?? 1) * x[k]!;
    if (x.rally) m.rally = true;
    for (const side of ['offOdds', 'defOdds'] as const) for (const [o, v] of Object.entries(x[side] ?? {})) (m[side] as any)[o] = ((m[side] as any)[o] ?? 1) * (v as number);
  }
  return m;
}
