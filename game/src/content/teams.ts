import type { TeamDef, OpponentDef, PlayerDef, Style, Pos } from '../engine/types';
import type { Rng } from '../engine/rng';

const BAL = {
  lineup: ['tommy_tidy', 'chet_chaser', 'rudy_reliable', 'hank_hefty', 'doug_dinger', 'ray_rifle', 'larry_lefty', 'mack_mitts', 'sal_scoop'],
  bench: ['benny_backup'], rotation: ['eddie_even', 'lou_lobber'], bullpen: ['rick_relief', 'biff_bullpen', 'moe_mopup'],
};
const swap = (arr: string[], from: string, to: string) => arr.map(x => (x === from ? to : x));
const T = (id: string, name: string, text: string, style: Style, repl: [string, string][], mods?: TeamDef['mods']): TeamDef => {
  const t: TeamDef = { id, name, text, style, tier: 1, mods, lineup: [...BAL.lineup], bench: [...BAL.bench], rotation: [...BAL.rotation], bullpen: [...BAL.bullpen] };
  for (const [a, b] of repl) for (const k of ['lineup', 'bench', 'rotation', 'bullpen'] as const) t[k] = swap(t[k], a, b);
  return t;
};
export const START_TEAMS: Record<string, TeamDef> = Object.fromEntries([
  T('balanced', 'Sandlot Stars', 'A scrappy, average, balanced club. Nobody special, nobody bad.', 'balanced', []),
  T('smallball', 'Small Ball Bandits', 'Speed, bunts and steals. Manufacture every run.', 'speed', [['chet_chaser', 'bo_bunterly'], ['sal_scoop', 'scotty_scamper'], ['tommy_tidy', 'oscar_oppo']]),
  T('bash', 'Bash Brothers', 'Power everywhere. Lots of homers, lots of strikeouts.', 'power', [['larry_lefty', 'dusty_dinger'], ['mack_mitts', 'mo_mashburn'], ['doug_dinger', 'tony_tater']]),
  T('pitching', 'Pitch & Glove Club', 'Ground balls, gloves and a deep bullpen. Win 3–2.', 'ace', [['eddie_even', 'sid_sinkerman'], ['moe_mopup', 'marty_mopwell'], ['mack_mitts', 'nate_ninehole']]),
  T('moneyball', 'Moneyball Mavericks', 'On-base machines on a budget. Extra cash every win.', 'contact', [['tommy_tidy', 'pete_peskins'], ['rudy_reliable', 'gil_grinder']], { winCash: 1 }),
  T('farm', 'Farm System Kids', 'Average today, stars tomorrow. Players earn double XP.', 'balanced', [], { xpMult: 2 }),
].map(t => [t.id, t]));
export const ARCHETYPES = ['smallball', 'bash', 'pitching', 'moneyball', 'farm'];

export const OPPONENTS: OpponentDef[] = [
  { id: 'gulls', name: 'Harbor Gulls', style: 'balanced', tier: 1 },
  { id: 'miners', name: 'Mill Town Miners', style: 'power', tier: 1 },
  { id: 'prairie', name: 'Prairie Dogs', style: 'speed', tier: 1 },
  { id: 'owls', name: 'Night Owls', style: 'contact', tier: 2 },
  { id: 'horses', name: 'Iron Horses', style: 'ace', tier: 2 },
  { id: 'comets', name: 'Coast Comets', style: 'speed', tier: 2 },
  { id: 'bolts', name: 'Thunder Valley Bolts', style: 'power', tier: 3 },
  { id: 'gators', name: 'Bayou Gators', style: 'balanced', tier: 3 },
  { id: 'yetis', name: 'Summit Yetis', style: 'ace', tier: 3 },
  { id: 'devils', name: 'Desert Dust Devils', style: 'contact', tier: 4 },
  { id: 'loons', name: 'Lakeside Loons', style: 'power', tier: 4 },
  { id: 'kings', name: 'Capital Kings', style: 'ace', tier: 4 },
];

const FIRST = ['Ace', 'Bud', 'Chip', 'Dex', 'Ernie', 'Frankie', 'Gordo', 'Hal', 'Izzy', 'Jojo', 'Kip', 'Lefty', 'Moose', 'Nico', 'Ozzie', 'Pip', 'Quinn', 'Rocco', 'Skip', 'Tex', 'Vito', 'Woody', 'Zeke', 'Buster', 'Dutch'];
const LAST: Record<string, string[]> = {
  power: ['Bigbat', 'Thunderton', 'Crusher', 'Longball', 'Boomhauer', 'Smashley'],
  speed: ['Quickley', 'Zoomer', 'Fleetwood', 'Hustleby', 'Swiftly', 'Rabbitson'],
  contact: ['Singleton', 'Baser', 'Knockwell', 'Slapnik', 'Linden', 'Puttman'],
  glove: ['Gloveman', 'Scooper', 'Sureshot', 'Handsley', 'Webber', 'Picksley'],
  pitch: ['Fireball', 'Hurler', 'Slingsby', 'Whiffman', 'Sidearm', 'Paintwell', 'Cutterman', 'Spinner'],
  plain: ['Jones', 'Miller', 'Parker', 'Rivera', 'Kowalski', 'Nakamura', 'Okafor', 'Delgado', 'Brennan', 'Lindqvist'],
};

const clamp = (v: number) => Math.max(1, Math.min(10, Math.round(v)));
/** Opponent rosters are generated per run from the club's tier and style. */
export function makeOpponent(def: OpponentDef, rng: Rng, prefix: string): { team: TeamDef; players: Record<string, PlayerDef> } {
  const players: Record<string, PlayerDef> = {};
  const b = 3.9 + .75 * def.tier, j = () => rng.int(3) - 1;
  const st = def.style, used = new Set<string>();
  const name = (kind: string) => { let n = ''; do { n = rng.pick(FIRST) + ' ' + rng.pick(rng.chance(.6) ? LAST[kind] : LAST.plain); } while (used.has(n)); used.add(n); return n; };
  const hitter = (pos: Pos, i: number) => {
    const s = { contact: b + j(), power: b + j(), speed: b + j(), eye: b + j(), glove: b + j() };
    if (st === 'power') { s.power += 2; s.contact -= 1; }
    if (st === 'speed') { s.speed += 2; s.power -= 1; }
    if (st === 'contact') { s.contact += 2; s.eye += 1; s.power -= 1; }
    if (pos === 'DH') s.glove = 2;
    const top = (Object.keys(s) as (keyof typeof s)[]).reduce((a, k) => (s[k] > s[a] ? k : a), 'contact');
    const kind = top === 'power' ? 'power' : top === 'speed' ? 'speed' : top === 'glove' ? 'glove' : 'contact';
    const id = `${prefix}_${i}`;
    players[id] = { id, name: name(kind), pos, bats: { contact: clamp(s.contact), power: clamp(s.power), speed: clamp(s.speed), eye: clamp(s.eye), glove: clamp(s.glove) }, salary: 0, rarity: 0, injuryRisk: 0, streaky: 0, backstory: '', cards: [] };
    return id;
  };
  const pitcher = (pos: 'SP' | 'RP', i: number, ace: boolean) => {
    const s = { stuff: b + j() + (ace ? 2 : 0), control: b + j(), stamina: pos === 'SP' ? b + 1 + j() : 3 + j() };
    if (st === 'ace' && pos === 'RP') s.stuff += 1;
    const f = .4 + rng.next() * .35, br = (1 - f) * (.35 + rng.next() * .4);
    const id = `${prefix}_${i}`;
    players[id] = { id, name: name('pitch'), pos, pitches: { stuff: clamp(s.stuff), control: clamp(s.control), stamina: clamp(s.stamina) }, mix: { fastball: f, breaking: br, offspeed: 1 - f - br }, salary: 0, rarity: 0, injuryRisk: 0, streaky: 0, backstory: '', cards: [] };
    return id;
  };
  const pos: Pos[] = ['CF', 'SS', '1B', 'RF', 'DH', '3B', 'LF', 'C', '2B'];
  const lineup = pos.map((p, i) => hitter(p, i));
  const team: TeamDef = {
    id: prefix, name: def.name, style: st, tier: def.tier, lineup, bench: [hitter('2B', 9)],
    rotation: [pitcher('SP', 10, st === 'ace'), pitcher('SP', 11, false)], bullpen: [pitcher('RP', 12, false), pitcher('RP', 13, false), pitcher('RP', 14, st === 'ace')],
  };
  return { team, players };
}
