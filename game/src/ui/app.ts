import { newRun, draftPick, rosterIds, def, effective, canSkip, skipGame, startGame, seriesName, opponentFor, buildDeck, callupsToday, resumeScreen, BENCH_MAX, PEN_MAX, SERIES, type RunState } from '../run/run';
import { openOffice, sign, payroll, salaryOf, buyPowerUp, buyCoaching, acceptTrade, cut, resolveLevelUp, leaveOffice, rerollFreeAgents, type Office } from '../run/frontoffice';
import { saveRun, loadRun, loadMeta, saveMeta, clearRun, claimTitle, type Meta } from '../run/save';
import { START_TEAMS, ARCHETYPES } from '../content/teams';
import { POWERUPS } from '../content/powerups';
import { CARDS, card } from '../content/cards';
import { PLAYERS } from '../content/players';
import { playerCard, face, toast, cardTag, posName, status } from './components';
import { renderGame, mountGame, GAME_ACTIONS } from './gamescreen';
import { portrait, USER_COLOR } from '../art/sprites';

type Screen = 'title' | 'teams' | 'help' | 'draft' | 'pregame' | 'game' | 'results' | 'office' | 'end';
export const S = { run: null as RunState | null, meta: loadMeta() as Meta, screen: 'title' as Screen, tab: 'sign', sel: null as string | null, sheet: '' };
const root = document.getElementById('app')!;
export const save = () => { if (S.run) saveRun(S.run); };
export function go(s: Screen) { S.screen = s; S.sheet = ''; S.sel = null; render(); window.scrollTo(0, 0); }
export function openSheet(html: string) { S.sheet = html; render(); }

const ord = (n: number) => ['first', 'second', 'third'][n] ?? n + 1 + 'th';
const pct = (x: number) => Math.round(x * 100) + '%';

function title() {
  const saved = loadRun();
  return `<div style="height:8vh"></div><h1 class="logo">Diamond Deal</h1>
  <div class="title-art"><img src="${portrait('title-slugger', USER_COLOR)}" alt=""></div>
  <div class="panel"><p>Draft a scrappy club, manage every at-bat and pitch, and turn a five-game season into a championship.</p>
  ${saved && saved.phase !== 'over' && saved.phase !== 'champion' ? `<button class="btn wide" data-act="continue">Continue season</button>` : ''}
  <button class="btn ${saved ? 'plain' : ''} wide" data-act="teams">New season</button>
  <button class="btn plain wide" data-act="help">How to play</button>
  ${S.meta.titles ? `<p class="sub">Championships won: ${S.meta.titles}</p>` : ''}</div>`;
}
function teams() {
  return `<h2>Pick your club</h2>${Object.values(START_TEAMS).map(t => {
    const locked = t.id !== 'balanced' && !S.meta.unlocked.includes(t.id);
    return `<div class="panel"><h3>${t.name}</h3><p>${t.text}</p>${locked ? `<p class="sub">Win a championship to unlock.</p>` : `<button class="btn" data-act="pickTeam" data-arg="${t.id}">Start with ${t.name}</button>`}</div>`;
  }).join('')}<button class="btn plain" data-act="title">Back</button>`;
}
function help() {
  return `<div class="panel"><h2>How to play</h2>
  <p><b>Games are five innings, and you manage the key moments.</b> Routine at-bats play themselves. You step in when a runner is on 2nd or 3rd, when a team's best hitter is up, and in the final inning. Then you pick a swing or a pitch: basic moves (Swing Away, Fastball) are always there, and the cards in your hand swing the odds hard.</p>
  <p><b>Read the odds bar.</b> It shows the real chances of every outcome before you commit. Safe cards mean fewer strikeouts and fewer homers. Risky cards mean more of both.</p>
  <p><b>Scouting report.</b> Sometimes you know exactly what's coming, sometimes only "something hard", sometimes nothing but the pitcher's mix. Reads never lie. A hitter's Eye and your scouting upgrades improve them.</p>
  <p><b>Manage the game.</b> Watch your pitcher's stamina bar and go to the bullpen, send runners, and pinch-hit late.</p>
  <p><b>The run.</b> Opening draft, then a five-game season: win three to make the playoffs. Then a best-of-3 Division Series, best-of-3 League Championship Series and best-of-5 World Series.</p>
  <p><b>Between games</b> the Front Office signs players under a payroll cap, sells power-ups and coaching with cash, and offers trades. You have room for a few more players than you start with. Players level up (each level is a $1M raise), get hot or cold, and sometimes get hurt; a minor-league call-up fills in when nobody healthy is left.</p>
  <p>A ★ on a card means the player at bat or on the mound owns it, which makes it stronger.</p>
  <button class="btn" data-act="title">Got it</button></div>`;
}
function draft() {
  const r = S.run!, d = r.draft!, kind = d.kinds[d.round], offers = d.offers[d.round];
  return `<div class="panel"><h2>Opening draft</h2><p>Round ${d.round + 1} of 3: ${kind === 'player' ? 'pick a player. He joins your bench, or replaces someone if the bench is full.' : 'pick a power-up for the whole team.'}</p></div>
  ${offers.map((id, i) => kind === 'player'
    ? `<div class="panel">${playerCard(PLAYERS[id])}<button class="btn" data-act="draft" data-arg="${i}">Draft ${PLAYERS[id].name.split(' ')[0]}</button></div>`
    : `<div class="panel"><h3>${POWERUPS[id].name}</h3><p>${POWERUPS[id].text}</p><button class="btn" data-act="draft" data-arg="${i}">Take it</button></div>`).join('')}
  ${rosterPeek()}`;
}
function rosterPeek() {
  const r = S.run!;
  return `<details class="panel"><summary class="px">Your roster (${rosterIds(r).length})</summary><div class="lineup">${rosterIds(r).map(id => `<div class="lrow">${''}<span class="n">${def(id).pos}</span>${face(id)}<span>${def(id).name}</span><span class="sub">$${salaryOf(r, id)}M</span></div>`).join('')}</div></details>`;
}
const needsPlace = (r: RunState, id: string) => PLAYERS[id].pitches ? r.roster.bullpen.length >= PEN_MAX : r.roster.bench.length >= BENCH_MAX;
function placeSheet(id: string, act: string, arg: string) {
  const r = S.run!, pitcher = !!PLAYERS[id].pitches;
  const cands = rosterIds(r).filter(x => !!def(x).pitches === pitcher);
  return `<h3>Make room for ${PLAYERS[id].name}</h3><p class="sub">${posName(PLAYERS[id].pos)}. Pick who he replaces. That player is released.</p>
  <div class="lineup">${cands.map(x => `<button class="lrow" data-act="${act}" data-arg="${arg}|${x}"><span class="n">${def(x).pos}</span>${face(x)}<span>${def(x).name} ${status(r.players[x])}</span><span class="sub">$${salaryOf(r, x)}M</span></button>`).join('')}</div>
  <button class="btn plain" data-act="closeSheet">Cancel</button>`;
}
function record(r: RunState) {
  return r.playoffs.round === 0 ? `Regular season ${r.season.w}–${r.season.l} (${r.season.played}/5 played)` : `${seriesName(r)}: ${r.playoffs.w}–${r.playoffs.l}, first to ${SERIES[r.playoffs.round].need}`;
}
const STYLE: Record<string, string> = { power: 'Power club: lots of homers and strikeouts', speed: 'Speed club: slap hitters and bunts', ace: 'Pitching club: tough arms', contact: 'Contact club: hard to strike out', balanced: 'Balanced club' };
function pregame() {
  const r = S.run!, drawn = !!r.opp, o = opponentFor(r), L = r.roster;
  if (!drawn) save();
  const starter = L.rotation[r.nextStarter] ?? L.rotation[0];
  return `<div class="panel"><p class="sub">${record(r)}</p><h2>Next: ${o.team.name}</h2><p>${STYLE[o.team.style]}. Strength ${'★'.repeat(o.def.tier)}${'☆'.repeat(4 - o.def.tier)}</p></div>
  ${injuryPanel(r)}
  <div class="panel"><h3>Batting order</h3><p class="sub">Tap two players to swap them. Tap a bench player, then a starter, to swap him in.</p>
  <div class="lineup">${L.lineup.map((id, i) => lrow(id, i + 1 + '')).join('')}</div>
  <h3>Bench</h3><div class="lineup">${L.bench.map(id => lrow(id, '–')).join('') || '<p class="sub">Empty. Sign players in the Front Office.</p>'}</div>
  <h3>Pitching</h3><div class="lineup">${L.rotation.map(id => lrow(id, id === starter ? 'GO' : 'SP', true)).join('')}${L.bullpen.map(id => lrow(id, 'RP', true)).join('')}</div></div>
  <button class="btn red wide" data-act="playBall">Play ball</button>
  ${canSkip(r) ? `<button class="btn plain wide" data-act="skipMenu">Skip this game (you've clinched)</button>` : ''}
  <button class="btn plain wide" data-act="title">Save and quit</button>`;
}
function injuryPanel(r: RunState) {
  const fill = callupsToday(r), hurt = rosterIds(r).filter(id => r.players[id]?.injured && (r.roster.lineup.includes(id) || id === (r.roster.rotation[r.nextStarter] ?? r.roster.rotation[0])));
  if (!hurt.length) return '';
  const line = (id: string) => {
    const sub = fill[id], games = r.players[id].injured;
    const who = sub ? (PLAYERS[sub].callup ? `${PLAYERS[sub].name} gets called up from the minors to fill in` : `${PLAYERS[sub].name} fills in`) : 'Swap in a bench player below, or he plays hurt';
    return `<p><b>${PLAYERS[id].name}</b> is hurt (out ${games} more game${games > 1 ? 's' : ''}). ${who}.</p>`;
  };
  return `<div class="panel"><h3>Injury report</h3>${hurt.map(line).join('')}<p class="sub">Call-ups are free and play only until your regular is healthy.</p></div>`;
}
function lrow(id: string, n: string, noTap = false) {
  const r = S.run!, d = effective(r, id), inst = r.players[id];
  const line = d.bats ? `Con ${d.bats.contact} Pow ${d.bats.power} Spd ${d.bats.speed} Eye ${d.bats.eye}` : `Stuff ${d.pitches!.stuff} Ctl ${d.pitches!.control} Sta ${d.pitches!.stamina}`;
  const pos = inst?.pos ?? d.pos;
  return `<button class="lrow ${S.sel === id ? 'on' : ''}" ${noTap ? 'data-act="info"' : 'data-act="tapLineup"'} data-arg="${id}"><span class="n">${n}</span>${face(id)}<span><b>${d.name}</b> <span class="sub">${pos}${pos !== d.pos && pos !== 'DH' ? ' (out of position)' : ''}</span><br><span class="sub">${line}</span> ${status(inst)}</span><span></span></button>`;
}
function results() {
  const r = S.run!, s = r.lastSummary!;
  const luckTxt = (e: any) => { const n = def(e.id).name; return e.kind === 'injury' ? `${n} is hurt and will miss ${e.games} game${e.games > 1 ? 's' : ''}.` : e.kind === 'hot' ? `${n} is on fire for the next ${e.games} games.` : e.kind === 'cold' ? `${n} is in a slump for ${e.games} games.` : `${n} is healthy again.`; };
  return `<div class="panel" style="text-align:center"><div class="big" style="color:${s.won ? 'var(--grass)' : 'var(--red)'}">${s.won ? 'WIN' : 'LOSS'}</div><h2><span class="num">${s.score.us}–${s.score.them}</span>${s.opponent ? (s.won ? ' over ' : ' to ') + s.opponent : ''}</h2><p>${record(r)}</p></div>
  <div class="panel"><h3>Payday</h3><p>+$${s.cash} cash (now $${r.cash})</p>
  ${Object.keys(s.xp).length ? `<h3>Experience</h3><div class="lineup">${Object.entries(s.xp).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, x]) => `<div class="lrow"><span></span>${face(id)}<span>${def(id).name}</span><span class="sub">+${Math.round(x * 10) / 10} XP</span></div>`).join('')}</div>` : ''}
  ${s.levelUps.length ? `<p><b>Level up:</b> ${[...new Set(s.levelUps)].map(id => def(id).name).join(', ')}. Choose their upgrades in the Front Office roster tab. Each level earns a $1M raise.</p>` : ''}
  ${s.luck.length ? `<h3>Around the clubhouse</h3>${s.luck.map(e => `<p>${luckTxt(e)}</p>`).join('')}` : ''}</div>
  <button class="btn red wide" data-act="afterResults">${r.phase === 'over' || r.phase === 'champion' ? 'Continue' : 'Front office'}</button>`;
}
function office() {
  const r = S.run!, o: Office = r.office ?? openOffice(r);
  const tabs = [['sign', 'Sign'], ['roster', 'Roster'], ['power', 'Power-ups'], ['coach', 'Coaching'], ['trade', 'Trade']];
  const lv = rosterIds(r).reduce((a, id) => a + (r.players[id]?.levelUps ?? 0), 0);
  let body = '';
  if (S.tab === 'sign') body = `${o.pick ? `<div class="panel"><h3>Bonus draft pick</h3><p class="sub">Free pick from skipping a game. Salary still counts against the cap.</p></div>${o.pick.map(id => `<div class="panel">${playerCard(PLAYERS[id])}<button class="btn" data-act="sign" data-arg="${id}">Draft him</button></div>`).join('')}` : ''}
    ${o.freeAgents.map(id => `<div class="panel">${playerCard(PLAYERS[id])}<button class="btn" data-act="sign" data-arg="${id}">Sign for $${PLAYERS[id].salary}M</button></div>`).join('') || '<div class="panel"><p>Everyone worth signing is signed. Check back after the next game.</p></div>'}
    <button class="btn plain" data-act="reroll">New free agents ($${2 + o.rerolls} cash)</button>`;
  if (S.tab === 'roster') body = rosterIds(r).map(id => `<div class="panel">${playerCard(effective(r, id), { inst: r.players[id], story: false })}
    <div class="row">${r.players[id]?.levelUps ? `<button class="btn sm" data-act="levelUp" data-arg="${id}">Choose upgrade</button>` : ''}<button class="btn sm plain" data-act="release" data-arg="${id}">Release ($${salaryOf(r, id)}M off payroll)</button></div></div>`).join('');
  if (S.tab === 'power') body = `${o.powerups.map(id => `<div class="panel"><h3>${POWERUPS[id].name}</h3><p>${POWERUPS[id].text}</p><button class="btn" data-act="buyPower" data-arg="${id}">Buy for $${POWERUPS[id].cost}</button></div>`).join('') || '<div class="panel"><p>Sold out until the next game.</p></div>'}
    ${r.powerups.length ? `<div class="panel"><h3>Yours</h3>${r.powerups.map(p => `<p><b>${POWERUPS[p].name}</b>: ${POWERUPS[p].text}</p>`).join('')}</div>` : ''}`;
  if (S.tab === 'coach') body = o.coaching.map((c, i) => `<div class="panel"><h3>${c.kind === 'remove-card' ? 'Drop a play' : c.kind === 'teach-card' ? 'Teach a new play' : 'Advance scouting'}</h3>
    <p>${c.kind === 'remove-card' ? 'Remove one card from your deck so your best plays come up more often.' : c.kind === 'teach-card' ? `Add ${cardTag(c.cardId!)} to your deck: ${card(c.cardId!).text}` : `Better scouting reads for the rest of the run (currently +${Math.round(r.readBonus * 100)}%).`}</p>
    <button class="btn" data-act="coach" data-arg="${i}">Buy for $${c.cost}</button></div>`).join('') || '<div class="panel"><p>The coaches are booked until the next game.</p></div>';
  if (S.tab === 'trade') body = o.trade ? `<div class="panel"><h3>Trade offer</h3><p>They want ${def(o.trade.give).name}. You get:</p>${playerCard(PLAYERS[o.trade.get])}<p>${o.trade.cash < 0 ? `You add $${-o.trade.cash} cash.` : `They add $${o.trade.cash} cash.`}</p><button class="btn" data-act="trade">Accept trade</button></div>` : '<div class="panel"><p>No offers on the table right now.</p></div>';
  return `<div class="panel"><h2>Front office</h2><div class="row"><span class="tag">Cash <span class="num">$${r.cash}</span></span><span class="tag">Payroll <span class="num">$${payroll(r)}M</span> of <span class="num">$${r.cap}M</span></span>${lv ? `<span class="tag hot"><span class="num">${lv}</span> level-up${lv > 1 ? 's' : ''}</span>` : ''}</div>
  <div class="tabs">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-act="tab" data-arg="${k}">${l}</button>`).join('')}</div></div>
  ${body}<button class="btn red wide" data-act="leaveOffice">Done: on to the next game</button>`;
}
function end() {
  const r = S.run!, champ = r.phase === 'champion';
  return `<div class="panel" style="text-align:center"><div class="big">${champ ? 'CHAMPIONS!' : 'Season over'}</div>
  <p>${champ ? 'You won the World Series. The whole backyard is celebrating.' : r.playoffs.round ? `Eliminated in the ${seriesName(r)}.` : `Missed the playoffs at ${r.season.w}–${r.season.l}.`}</p>
  ${champ && r.unlockedNow ? `<p>New clubs unlocked: ${r.unlockedNow.map(id => START_TEAMS[id].name).join(', ')}.</p>` : ''}</div>
  <button class="btn red wide" data-act="teams">New season</button><button class="btn plain wide" data-act="title">Title screen</button>`;
}

const SCREENS: Record<Screen, () => string> = { title, teams, help, draft, pregame, game: renderGame, results, office, end };
export function render() {
  root.innerHTML = SCREENS[S.screen]() + (S.sheet ? `<div class="sheet" data-act="sheetBg"><div class="panel">${S.sheet}</div></div>` : '');
  if (S.screen === 'game') mountGame();
}

const res = (x: { ok: boolean; reason?: string }) => { if (!x.ok) toast(x.reason ?? 'Not allowed'); return x.ok; };

const ACTIONS: Record<string, (arg: string, el: HTMLElement) => void> = {
  title: () => go('title'), teams: () => go('teams'), help: () => go('help'),
  continue: () => { S.run = loadRun(); if (S.run) go(resumeScreen(S.run)); },
  pickTeam: id => { clearRun(); S.run = newRun(id, (Date.now() ^ (Math.random() * 1e9)) >>> 0); save(); go('draft'); },
  draft: a => {
    const r = S.run!, d = r.draft!, [i, rep] = a.split('|'), id = d.offers[d.round][+i];
    if (d.kinds[d.round] === 'player' && !rep && needsPlace(r, id)) return openSheet(placeSheet(id, 'draft', i));
    if (!res(draftPick(r, +i, rep))) return;
    save(); S.sheet = ''; r.phase === 'pregame' ? go('pregame') : render();
  },
  closeSheet: () => { S.sheet = ''; render(); },
  sheetBg: (_a, el) => { if (el.classList.contains('sheet')) { S.sheet = ''; render(); } },
  info: () => {},
  tapLineup: id => {
    const r = S.run!, L = r.roster;
    if (!S.sel) { S.sel = id; return render(); }
    const a = S.sel; S.sel = null;
    const inL = (x: string) => L.lineup.indexOf(x), inB = (x: string) => L.bench.indexOf(x);
    if (inL(a) >= 0 && inL(id) >= 0) { const i = inL(a), j = inL(id); [L.lineup[i], L.lineup[j]] = [L.lineup[j], L.lineup[i]]; }
    else if ((inB(a) >= 0 && inL(id) >= 0) || (inL(a) >= 0 && inB(id) >= 0)) {
      const b = inB(a) >= 0 ? a : id, l = b === a ? id : a;
      if (!def(b).bats) return toast('Only hitters can play the field');
      r.players[b].pos = r.players[l]?.pos ?? def(l).pos; L.lineup[inL(l)] = b; L.bench[inB(b)] = l;
    }
    save(); render();
  },
  playBall: () => { startGame(S.run!); save(); go('game'); },
  skipMenu: () => openSheet(`<h3>Skip this game</h3><p>You've clinched a playoff spot. Skip for a reward:</p>
    <button class="btn wide" data-act="skip" data-arg="pick">Bonus draft pick</button><button class="btn wide" data-act="skip" data-arg="cap">+$10M payroll cap</button><button class="btn wide" data-act="skip" data-arg="cash">+$6 cash</button><button class="btn plain" data-act="closeSheet">Cancel</button>`),
  skip: k => { const r = S.run!; skipGame(r, k as any); openOffice(r); save(); S.tab = 'sign'; go(r.playoffs.round ? 'office' : 'office'); },
  afterResults: () => { const r = S.run!; if (r.phase === 'over' || r.phase === 'champion') { claimTitle(S.meta, r); clearRun(); return go('end'); } openOffice(r); save(); S.tab = 'sign'; go('office'); },
  tab: k => { S.tab = k; render(); },
  sign: a => {
    const r = S.run!, [id, rep] = a.split('|');
    if (!rep && needsPlace(r, id)) return openSheet(placeSheet(id, 'sign', id));
    if (res(sign(r, r.office, id, rep))) { toast(`Signed ${PLAYERS[id].name}`); save(); S.sheet = ''; render(); }
  },
  reroll: () => { if (res(rerollFreeAgents(S.run!, S.run!.office))) { save(); render(); } },
  buyPower: id => { if (res(buyPowerUp(S.run!, S.run!.office, id))) { toast(`Bought ${POWERUPS[id].name}`); save(); render(); } },
  coach: a => {
    const r = S.run!, [i, target] = a.split('|'), offer = r.office.coaching[+i];
    if (offer.kind === 'remove-card' && !target) {
      const deck = [...new Set(buildDeck(r).filter(c => !CARDS[c].basic))];
      return openSheet(`<h3>Drop which play?</h3><div class="lineup">${deck.map(c => `<button class="lrow" data-act="coach" data-arg="${i}|${c}"><span></span><span></span><span>${cardTag(c)} <span class="sub">${card(c).text}</span></span><span></span></button>`).join('')}</div><button class="btn plain" data-act="closeSheet">Cancel</button>`);
    }
    if (res(buyCoaching(r, offer, target))) { toast('Done'); save(); S.sheet = ''; render(); }
  },
  trade: () => { if (res(acceptTrade(S.run!, S.run!.office))) { toast('Trade complete'); save(); render(); } },
  release: id => { if (res(cut(S.run!, id))) { toast(`Released ${PLAYERS[id].name}`); save(); render(); } },
  levelUp: a => {
    const r = S.run!, [id, kind, val] = a.split('|');
    if (!kind) {
      const d = def(id), stats = d.bats ? ['contact', 'power', 'speed', 'eye', 'glove'] : ['stuff', 'control', 'stamina'];
      const ups = d.cards.filter(c => !r.players[id].cardUpgrades[c] && CARDS[c].upgradeTo);
      return openSheet(`<h3>${d.name} leveled up</h3><p>Pick one.</p><div class="row">${stats.map(s => `<button class="btn sm" data-act="levelUp" data-arg="${id}|stat|${s}">+1 ${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
        ${ups.map(c => `<button class="btn sm plain" data-act="levelUp" data-arg="${id}|card|${c}">Upgrade ${card(c).name} → ${card(card(c).upgradeTo!).name}</button>`).join('')}<button class="btn plain" data-act="closeSheet">Later</button>`);
    }
    if (res(resolveLevelUp(r, id, kind === 'stat' ? { type: 'stat', stat: val as any } : { type: 'card', cardId: val }))) { save(); S.sheet = ''; render(); }
  },
  leaveOffice: () => { leaveOffice(S.run!); save(); go('pregame'); },
  ...GAME_ACTIONS,
};
document.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (!el) return;
  if (el.dataset.act === 'sheetBg' && e.target !== el) return;
  ACTIONS[el.dataset.act!]?.(el.dataset.arg ?? '', el);
});
export function boot() { render(); }
