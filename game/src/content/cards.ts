import type { CardDef } from '../engine/types';

type C = Omit<CardDef, 'id'>;
const base: Record<string, C> = {
  // ---- offense, basic + generic
  swing: { name: 'Swing Away', side: 'off', risk: 'normal', basic: true, mult: {}, text: 'A normal cut. Always available.' },
  contact: { name: 'Contact Swing', side: 'off', risk: 'safe', mult: { K: .6, '1B': 1.3, '2B': .85, '3B': .8, HR: .4, GB: 1.1, BB: 1.05 }, text: 'Shorten up and put it in play. Fewer strikeouts, fewer homers.' },
  power: { name: 'Power Swing', side: 'off', risk: 'risky', mult: { K: 1.35, FB: 1.15, '1B': .8, '2B': 1.3, HR: 2.0 }, text: 'Sell out for the long ball. More homers, more strikeouts.' },
  take: { name: 'Work the Count', side: 'off', risk: 'safe', mult: { BB: 2.2, K: 1.2, '1B': .7, '2B': .7, HR: .6 }, text: 'Make him throw strikes. Way more walks.' },
  bunt: { name: 'Sacrifice Bunt', side: 'off', risk: 'safe', tactic: 'bunt', mult: {}, text: 'Give up an out to move every runner up a base.' },
  steal_basic: { name: 'Steal', side: 'off', risk: 'risky', tactic: 'steal', basic: true, mult: {}, text: 'Send the lead runner. Always available when a base is open ahead of him.' },
  steal: { name: 'Steal Sign', side: 'off', risk: 'risky', tactic: 'steal', stealBonus: .15, mult: {}, text: 'Send the lead runner. Does not use up the at-bat.' },
  ibb: { name: 'Intentional Walk', side: 'def', risk: 'safe', tactic: 'ibb', mult: {}, text: 'Put this hitter on first and face the next one.' },
  // ---- offense, signature
  slap: { name: 'Slap Hit', side: 'off', risk: 'safe', mult: { '1B': 1.6, K: .5, HR: .15, '2B': .7, GB: 1.25 }, text: 'Chop it through the infield. Singles galore.' },
  moonshot: { name: 'Moonshot', side: 'off', risk: 'risky', mult: { HR: 2.7, K: 1.5, FB: 1.35, '1B': .55, '2B': 1.1, GB: .7 }, text: 'Aim for the parking lot. Huge home-run odds, huge strikeout odds.' },
  swing_fences: { name: 'Swing for the Fences', side: 'off', risk: 'risky', mult: { HR: 3.2, K: 1.9, BB: .7, '1B': .4, FB: 1.4 }, text: 'All or nothing.' },
  patient_eye: { name: 'Eagle Eye', side: 'off', risk: 'safe', mult: { BB: 2.6, K: .85, '1B': .9 }, text: 'Lay off anything close. Walks pile up.' },
  gap_shot: { name: 'Gap Shot', side: 'off', risk: 'normal', mult: { '2B': 1.9, '3B': 1.6, '1B': .85, K: 1.1, FB: 1.1 }, text: 'Line it into the alley for extra bases.' },
  drag_bunt: { name: 'Drag Bunt', side: 'off', risk: 'safe', tactic: 'bunt', buntHit: .25, mult: {}, text: 'Bunt for a hit. Speed makes it work.' },
  steal_plus: { name: 'Green Light', side: 'off', risk: 'risky', tactic: 'steal', stealBonus: .3, mult: {}, text: 'Run whenever you like. Big steal bonus.' },
  sit_fastball: { name: 'Sit Dead Red', side: 'off', risk: 'risky', vs: { fastball: 1.7, breaking: .6, offspeed: .6 }, mult: { HR: 1.4 }, text: 'Guess fastball. Crush it if right, flail if wrong.' },
  clutch_knock: { name: 'Clutch Knock', side: 'off', risk: 'normal', risp: true, mult: { '1B': 1.3, '2B': 1.2, K: .8 }, text: 'Better hits. Twice as good with runners in scoring position.' },
  opposite_field: { name: 'Go the Other Way', side: 'off', risk: 'safe', vs: { breaking: 1.4, offspeed: 1.3 }, mult: { K: .75, '1B': 1.35, HR: .6 }, text: 'Stay back and slap it to the opposite field. Great vs. soft stuff.' },
  line_drive: { name: 'Line Drive', side: 'off', risk: 'normal', mult: { '1B': 1.4, '2B': 1.4, FB: .7, K: .85, HR: .8 }, text: 'Hit it hard and flat.' },
  foul_war: { name: "Foul 'Em Off", side: 'off', risk: 'safe', mult: { K: .55, BB: 1.7, '1B': 1.1, HR: .6 }, text: 'Spoil pitches until you get one you like.' },
  pull_shot: { name: 'Pull Power', side: 'off', risk: 'risky', vs: { fastball: 1.3 }, mult: { HR: 1.8, '2B': 1.2, K: 1.25, GB: 1.2 }, text: 'Yank it down the line. Loves fastballs.' },
  // ---- defense, basic + generic
  fastball: { name: 'Fastball', side: 'def', risk: 'normal', basic: true, pitch: 'fastball', mult: {}, text: 'A standard heater. Always available.' },
  contact_pitch: { name: 'Pitch to Contact', side: 'def', risk: 'safe', pitch: 'fastball', mult: { BB: .5, K: .75, GB: 1.3, FB: 1.1, '1B': 1.1, HR: .85 }, text: 'Throw strikes and trust the defense. Few walks.' },
  paint: { name: 'Paint the Corner', side: 'def', risk: 'risky', pitch: 'fastball', stamina: .3, mult: { K: 1.35, BB: 1.7, '1B': .8, '2B': .8, HR: .75 }, text: 'Nibble the edges. More strikeouts and more walks.' },
  climb: { name: 'Climb the Ladder', side: 'def', risk: 'risky', pitch: 'fastball', stamina: .4, mult: { K: 1.6, HR: 1.6, BB: 1.2, FB: 1.2 }, text: 'High heat. Strikeout or souvenir.' },
  curve: { name: 'Curveball', side: 'def', risk: 'normal', pitch: 'breaking', mult: { K: 1.2, GB: 1.1, BB: 1.15, HR: .9 }, text: 'A big bender.' },
  change: { name: 'Changeup', side: 'def', risk: 'normal', pitch: 'offspeed', mult: { K: 1.15, FB: 1.1, HR: .85, '1B': 1.05 }, text: 'Pull the string.' },
  sinker: { name: 'Sinker', side: 'def', risk: 'safe', pitch: 'fastball', mult: { GB: 1.9, HR: .45, K: .8, FB: .7 }, text: 'Worm-burner city. Great for double plays.' },
  // ---- defense, signature
  gas: { name: 'Gas', side: 'def', risk: 'risky', pitch: 'fastball', stamina: .5, mult: { K: 1.7, HR: 1.3, BB: 1.25, '1B': .8 }, text: 'Everything you have. Tiring.' },
  twelve_six: { name: '12-to-6 Curve', side: 'def', risk: 'risky', pitch: 'breaking', stamina: .3, mult: { K: 1.6, BB: 1.35, GB: 1.2, HR: .8 }, text: 'Falls off a table. Hard to command.' },
  backdoor: { name: 'Backdoor Slider', side: 'def', risk: 'normal', pitch: 'breaking', mult: { K: 1.4, GB: 1.15, '1B': .85, BB: 1.1 }, text: 'Starts outside, sneaks back over the corner.' },
  iron_grind: { name: 'Grind It Out', side: 'def', risk: 'safe', pitch: 'fastball', stamina: -.6, mult: { GB: 1.2, BB: .7 }, text: 'Pace yourself. Recovers stamina.' },
  circle_change: { name: 'Circle Change', side: 'def', risk: 'normal', pitch: 'offspeed', mult: { K: 1.3, HR: .65, FB: 1.15 }, text: 'Looks like a fastball, arrives next week.' },
  knuckler: { name: 'Knuckleball', side: 'def', risk: 'risky', pitch: 'offspeed', stamina: -.2, mult: { K: 1.4, BB: 1.4, HR: 1.1, GB: 1.1 }, text: 'Nobody knows where it is going. Barely tiring.' },
  pinpoint: { name: 'Pinpoint', side: 'def', risk: 'normal', pitch: 'fastball', mult: { K: 1.3, BB: .7, HR: .8 }, text: 'Exactly where the catcher set up.' },
  shutdown: { name: 'Shutdown Stuff', side: 'def', risk: 'normal', pitch: 'fastball', stamina: .3, mult: { K: 1.5, '1B': .8, '2B': .8, HR: .7 }, text: 'Closer-grade stuff.' },
  diving_stop: { name: 'Diving Stop', side: 'def', risk: 'safe', pitch: 'fastball', mult: { '1B': .6, GB: 1.4 }, text: 'Your shortstop takes away a single.' },
  cannon_arm: { name: 'Cannon Arm', side: 'def', risk: 'safe', pitch: 'fastball', mult: { '2B': .6, '3B': .4, FB: 1.2 }, text: 'Nobody takes the extra base on this arm.' },
  framing: { name: 'Steal a Strike', side: 'def', risk: 'normal', pitch: 'fastball', mult: { K: 1.3, BB: .7 }, text: 'Your catcher turns balls into strikes.' },
};

const UPGRADABLE = Object.keys(base).filter(k => !base[k].basic);
export const CARDS: Record<string, CardDef> = {};
for (const [id, c] of Object.entries(base)) CARDS[id] = { id, ...c };
for (const id of UPGRADABLE) {
  const c = CARDS[id];
  const amp = (m: number) => Math.max(.1, 1 + (m - 1) * 1.35);
  const up: CardDef = {
    ...c, id: id + '_plus', name: c.name + '+',
    mult: Object.fromEntries(Object.entries(c.mult).map(([k, v]) => [k, amp(v as number)])),
    vs: c.vs && Object.fromEntries(Object.entries(c.vs).map(([k, v]) => [k, amp(v as number)])),
    stealBonus: c.stealBonus && c.stealBonus + .1, buntHit: c.buntHit != null ? c.buntHit + .1 : c.tactic === 'bunt' ? .1 : undefined,
    text: c.text + ' (Upgraded.)',
  };
  CARDS[up.id] = up; c.upgradeTo = up.id;
}
export const card = (id: string): CardDef => { const c = CARDS[id]; if (!c) throw new Error('Unknown card ' + id); return c; };
