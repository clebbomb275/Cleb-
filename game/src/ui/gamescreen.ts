import { S, save, go, render, openSheet } from './app';
import { playCard, previewOdds, canPlay, userBatting, currentMatchup, side, stealTarget, stealChance, autoPlayAllowed, keyMoment, pitchingChange, pinchHit, battingKey, fieldingKey, type GameState, type PlayLog } from '../engine/game';
import { finishGame } from '../run/run';
import { claimTitle } from '../run/save';
import { card } from '../content/cards';
import { setupCanvas, drawScene, animatePlay } from '../art/field';
import { teamColor, USER_COLOR } from '../art/sprites';
import { face, oddsBar, playerCard, toast } from './components';

const G = { sel: '', busy: false, auto: true, timer: 0 as any };
const PITCH: Record<string, string> = { fastball: 'Fastball', breaking: 'Breaking ball', offspeed: 'Changeup' };
const g = () => S.run!.game!;
const colorOf = (gm: GameState, k: 'home' | 'away') => (gm[k].teamId === 'user' ? USER_COLOR : teamColor(gm[k].teamId));
const basic = (gm: GameState) => (userBatting(gm) ? 'swing' : 'fastball');
const owns = (gm: GameState, id: string) => { const { batter, pitcher } = currentMatchup(gm); const p = gm.players[userBatting(gm) ? batter : pitcher]; return p.cards.some(c => c.replace(/_plus$/, '') === id.replace(/_plus$/, '')); };

function report(gm: GameState) {
  const r = gm.read!; const mix = `${Math.round(r.mix.fastball * 100)}% fastballs, ${Math.round(r.mix.breaking * 100)}% breaking, ${Math.round(r.mix.offspeed * 100)}% changeups`;
  if (userBatting(gm)) {
    if (r.level === 'exact') return `<b>Scouting report:</b> ${PITCH[r.pitch!]} coming.`;
    if (r.level === 'vague') return `<b>Scouting report:</b> ${r.family === 'hard' ? 'Something hard. Looks like a fastball.' : 'Something soft: breaking ball or changeup.'}`;
    return `<b>No read.</b> He throws ${mix}.`;
  }
  if (r.level === 'exact') return `<b>Scouting report:</b> he's looking to ${card(r.cardId!).name.toLowerCase()}.`;
  if (r.level === 'vague') return `<b>Scouting report:</b> ${r.risk === 'risky' ? "he's swinging big." : r.risk === 'safe' ? "he's choking up, just trying to make contact." : 'a normal approach.'}`;
  return `<b>No read</b> on his approach.`;
}
function scoreboard(gm: GameState) {
  const t = (k: 'away' | 'home') => `<span class="${gm[k].teamId === 'user' ? 'me' : ''}">${gm[k].name}</span><b>${gm.score[k]}</b>`;
  const b = gm.bases, sq = (on: unknown, x: number, y: number) => `<rect x="${x}" y="${y}" width="10" height="10" transform="rotate(45 ${x + 5} ${y + 5})" fill="${on ? '#ffd23f' : '#3a4a78'}"/>`;
  return `<div class="score"><div class="teams">${t('away')}${t('home')}</div>
  <div class="inn">${gm.half === 'top' ? '▲' : '▼'}${gm.inning}<div class="outs">${[0, 1, 2].map(i => `<i class="${i < gm.outs ? 'on' : ''}"></i>`).join('')}</div></div>
  <svg class="minibases" viewBox="0 0 42 42" aria-label="Runners on: ${['first', 'second', 'third'].filter((_, i) => b[i]).join(', ') || 'none'}">${sq(b[1], 16, 4)}${sq(b[2], 4, 16)}${sq(b[0], 28, 16)}</svg></div>`;
}
export function renderGame() {
  const gm = g();
  const field = `<div class="fieldwrap"><canvas id="field" width="160" height="120"></canvas><div class="callout" id="callout"></div></div>`;
  const logs = gm.log.slice(-4).reverse().map(l => `<p>${l.text}</p>`).join('');
  if (gm.over) {
    const won = gm.winner === gm.userSide;
    return `${scoreboard(gm)}${field}<div class="panel" style="text-align:center"><div class="big">${won ? 'You win!' : 'Final'}</div><p>${gm.away.name} ${gm.score.away}, ${gm.home.name} ${gm.score.home}</p><button class="btn red wide" data-act="endGame">See results</button></div><div class="panel log">${logs}</div>`;
  }
  const ub = userBatting(gm), { batter, pitcher } = currentMatchup(gm);
  const fs = gm[fieldingKey(gm)], fat = fs.fatigue[pitcher] ?? 0, bp = gm.players[batter].bats!, pp = gm.players[pitcher];
  const opts = [basic(gm), ...gm.hand];
  if (!opts.includes(G.sel) || !canPlay(gm, G.sel)) G.sel = basic(gm);
  const sc = card(G.sel);
  const preview = sc.tactic === 'steal' ? `<p>Steal success chance: <b>${Math.round(stealChance(gm, G.sel) * 100)}%</b>. The runner is out if he's caught. The at-bat continues either way.</p>` : oddsBar(previewOdds(gm, G.sel), sc.tactic === 'bunt');
  const me = side(gm, 'user'), st = ub ? stealTarget(gm) : null, km = keyMoment(gm);
  const matchup = `<div class="matchup"><div class="who">${face(batter)}<div><b>${gm.players[batter].name}</b><small>Con ${bp.contact} Pow ${bp.power} Eye ${bp.eye}</small></div></div><span class="vs">vs</span>
  <div class="who r">${face(pitcher)}<div><b>${pp.name}</b><small>Stuff ${pp.pitches!.stuff} Ctl ${pp.pitches!.control}</small><div class="fat" title="Fatigue"><i class="${fat > .9 ? 'bad' : fat > .6 ? 'warn' : ''}" style="width:${Math.max(4, 100 - fat * 100)}%"></i></div></div></div></div>`;
  if (G.auto && !km) return `${scoreboard(gm)}${field}${matchup}
  <div class="panel routine"><p><b>Routine at-bat.</b> Playing it out until the next key moment.</p><button class="btn sm plain" data-act="auto">Manage every at-bat instead</button></div>
  <div class="panel log">${logs || '<p>Play ball!</p>'}</div>`;
  return `${scoreboard(gm)}${field}
  ${km ? `<div class="keym"><b>Key moment</b><span>${km}</span></div>` : ''}
  ${matchup}
  <div class="report">${report(gm)}</div>
  ${preview}
  <div class="hand" role="listbox" aria-label="${ub ? 'Swing' : 'Pitch'} choices">${opts.map(id => { const c = card(id), ok = canPlay(gm, id);
    return `<button class="gcard ${c.basic ? 'basic' : ''} ${G.sel === id ? 'on' : ''} ${!c.basic && owns(gm, id) ? 'mine' : ''}" data-act="sel" data-arg="${id}" ${ok ? '' : 'disabled style="opacity:.5"'} aria-selected="${G.sel === id}"><b>${c.name}</b><span class="tag ${c.risk}">${c.risk}</span><small>${c.text}</small></button>`; }).join('')}</div>
  <button class="btn red wide" data-act="play" ${G.busy ? 'disabled' : ''}>${sc.tactic === 'steal' ? 'Send the runner' : ub ? 'Swing: ' + sc.name : 'Pitch: ' + sc.name}</button>
  <div class="row">${st ? `<button class="btn sm plain" data-act="stealBasic">Steal ${st === 1 ? '2nd' : '3rd'} (${Math.round(stealChance(gm) * 100)}%)</button>` : ''}
  ${ub && me.bench.length ? `<button class="btn sm plain" data-act="pinchMenu">Pinch hit</button>` : ''}
  ${!ub && me.bullpen.length ? `<button class="btn sm plain" data-act="penMenu">Bullpen (${me.bullpen.length})</button>` : ''}
  <button class="btn sm plain" data-act="auto">${G.auto ? "Manage every at-bat" : "Only key moments"}</button></div>
  <div class="panel log">${logs || '<p>Play ball!</p>'}</div>`;
}
let ctx: CanvasRenderingContext2D | null = null;
const scene = (gm: GameState) => ({ bases: gm.bases, bat: colorOf(gm, battingKey(gm)), fld: colorOf(gm, fieldingKey(gm)) });
export function mountGame() {
  const cv = document.getElementById('field') as HTMLCanvasElement; ctx = setupCanvas(cv); drawScene(ctx, scene(g()));
  clearTimeout(G.timer);
  const gm = g();
  if (autoPlayAllowed(gm, { auto: G.auto, busy: G.busy, sheetOpen: !!S.sheet, sel: G.sel })) G.timer = setTimeout(() => doPlay(basic(gm), true), 260);
}
function callout(l: PlayLog, gm: GameState) {
  const n = l.runs.length;
  if (l.note === 'SB') return 'Safe!'; if (l.note === 'CS') return 'Caught!';
  if (gm.over && l.half === 'bottom' && gm.winner === 'home') return 'Walk-off!';
  if (l.outcome === 'HR') return n === 4 ? 'Grand slam!' : n > 1 ? `${n}-run homer!` : 'Home run!';
  if (l.note === 'DP') return 'Double play';
  if (l.note === 'SF') return 'Sac fly';
  const m: Record<string, string> = { K: 'Strikeout', BB: 'Walk', '1B': 'Single', '2B': 'Double!', '3B': 'Triple!', GB: 'Out', FB: 'Out', BUNT_HIT: 'Bunt hit!', SAC: 'Sacrifice', POP: 'Popped up' };
  const t = m[l.note ?? ''] ?? m[l.outcome ?? ''] ?? '';
  return n && t !== 'Out' ? `${t} +${n}` : t;
}
async function doPlay(cardId: string, auto = false) {
  const gm = g(); if (G.busy || gm.over) return;
  G.busy = true; clearTimeout(G.timer);
  const bat = colorOf(gm, battingKey(gm)), fld = colorOf(gm, fieldingKey(gm));
  const l = playCard(gm, cardId, auto);
  save();
  if (!l) { G.busy = false; return; }
  document.querySelectorAll<HTMLButtonElement>('.btn,.gcard').forEach(b => (b.disabled = true));
  if (ctx) {
    if (l.note === 'SB' || l.note === 'CS') await animatePlay(ctx, { before: l.basesBefore, after: l.basesAfter, runs: [], batter: '', bat, fld }, auto);
    else await animatePlay(ctx, { before: l.basesBefore, after: l.basesAfter, runs: l.runs, batter: l.batter, outcome: l.outcome, note: l.note, bat, fld }, auto);
    const c = document.getElementById('callout'), txt = callout(l, gm);
    if (c && txt) { c.textContent = txt; c.classList.add('on'); await new Promise(r => setTimeout(r, auto ? 350 : l.runs.length || l.outcome === 'HR' ? 1100 : 650)); }
  }
  G.busy = false; G.sel = ''; save(); render();
}
export const GAME_ACTIONS: Record<string, (a: string) => void> = {
  sel: id => { G.sel = id; render(); },
  play: () => doPlay(G.sel || basic(g())),
  stealBasic: () => { const gm = g(); if (stealTarget(gm)) doPlay('steal_basic'); },
  auto: () => { G.auto = !G.auto; render(); },
  pinchMenu: () => { const me = side(g(), 'user'); openSheet(`<h3>Pinch hit for ${g().players[currentMatchup(g()).batter].name}</h3><p class="sub">The player he replaces is out for the rest of the game.</p>${me.bench.map(id => `<div class="panel">${playerCard(g().players[id], { story: false, salary: false })}<button class="btn" data-act="pinch" data-arg="${id}">Send him up</button></div>`).join('')}<button class="btn plain" data-act="closeSheet">Cancel</button>`); },
  pinch: id => { if (pinchHit(g(), id)) { save(); S.sheet = ''; toast('Pinch hitter in'); render(); } },
  penMenu: () => { const me = side(g(), 'user'); openSheet(`<h3>Go to the bullpen</h3><p class="sub">${g().players[me.pitcher].name} is at ${Math.round(Math.max(0, 1 - (me.fatigue[me.pitcher] ?? 0)) * 100)}% stamina.</p>${me.bullpen.map(id => `<div class="panel">${playerCard(g().players[id], { story: false, salary: false })}<button class="btn" data-act="pen" data-arg="${id}">Bring him in</button></div>`).join('')}<button class="btn plain" data-act="closeSheet">Cancel</button>`); },
  pen: id => { if (pitchingChange(g(), id)) { save(); S.sheet = ''; toast('Pitching change'); render(); } },
  endGame: () => { finishGame(S.run!); claimTitle(S.meta, S.run!); save(); go('results'); },
};
