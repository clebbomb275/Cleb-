import type { PowerUpDef } from '../engine/types';
const L: PowerUpDef[] = [
  { id: 'analytics', name: 'Analytics Dept.', cost: 8, text: 'Much better scouting reads on every pitch.', mods: { readBonus: .25 } },
  { id: 'video_room', name: 'Video Room', cost: 5, text: 'Slightly better scouting reads.', mods: { readBonus: .12 } },
  { id: 'juiced', name: 'Juiced Baseballs', cost: 7, text: 'Your homers are a bit more likely and each pays $2.', mods: { offOdds: { HR: 1.1 }, homerCash: 2 } },
  { id: 'rally_monkey', name: 'Rally Monkey', cost: 6, text: 'While you trail, your hitters get 12% more hits.', mods: { rally: true } },
  { id: 'ironclad', name: 'Ironclad Bullpen', cost: 6, text: 'Relievers tire 40% slower.', mods: { relieverFatigue: .6 } },
  { id: 'pitching_coach', name: 'Pitching Coach', cost: 6, text: 'Starters tire 25% slower.', mods: { starterFatigue: .75 } },
  { id: 'batting_gloves', name: 'Fresh Batting Gloves', cost: 5, text: 'Your hitters strike out 8% less.', mods: { offOdds: { K: .92 } } },
  { id: 'wind_out', name: 'Wind Blowing Out', cost: 6, text: 'Your fly balls carry: +15% homers, +5% doubles.', mods: { offOdds: { HR: 1.15, '2B': 1.05 } } },
  { id: 'tall_grass', name: 'Tall Infield Grass', cost: 5, text: 'Opponents get 10% fewer singles.', mods: { defOdds: { '1B': .9 } } },
  { id: 'deep_fences', name: 'Deep Fences', cost: 6, text: 'Opponents hit 15% fewer homers.', mods: { defOdds: { HR: .85 } } },
  { id: 'base_coach', name: 'Aggressive Base Coach', cost: 4, text: '+15% steal success.', mods: { stealBonus: .15 } },
  { id: 'chef', name: 'Clubhouse Chef', cost: 5, text: 'Injuries happen half as often.', mods: { injuryMult: .5 } },
  { id: 'lucky_socks', name: 'Lucky Socks', cost: 4, text: 'Hot streaks 50% more likely.', mods: { hotMult: 1.5 } },
  { id: 'scout_network', name: 'Scouting Network', cost: 5, text: 'One extra free agent in the Front Office.', mods: { faSlots: 1 } },
  { id: 'sponsor', name: 'Local Sponsor', cost: 5, text: '+$2 cash for every win.', mods: { winCash: 2 } },
];
export const POWERUPS: Record<string, PowerUpDef> = Object.fromEntries(L.map(p => [p.id, p]));
