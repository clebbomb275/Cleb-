import { newGame, type GameState } from '../src/engine/game';
import { START_TEAMS, OPPONENTS, makeOpponent } from '../src/content/teams';
import { PLAYERS } from '../src/content/players';
import { Rng } from '../src/engine/rng';

export function testGame(seed: number, userSide: 'home' | 'away' = 'home', tier = 0): GameState {
  const t = START_TEAMS.balanced;
  const { team, players } = makeOpponent(OPPONENTS[tier], new Rng(seed + 99), 'opp');
  const user = { teamId: t.id, name: t.name, lineup: t.lineup, bench: t.bench, pitcher: t.rotation[0], bullpen: t.bullpen };
  const opp = { teamId: team.id, name: team.name, lineup: team.lineup, bench: team.bench, pitcher: team.rotation[0], bullpen: team.bullpen };
  const deck = [...t.lineup, ...t.bench, ...t.rotation, ...t.bullpen].flatMap(id => PLAYERS[id].cards);
  return newGame({ away: userSide === 'away' ? user : opp, home: userSide === 'home' ? user : opp, userSide, deck, players: { ...PLAYERS, ...players }, mods: { user: {}, opp: {} }, seed, oppStyle: team.style });
}
