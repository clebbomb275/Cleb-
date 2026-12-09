import { portrait, teamColor, USER_COLOR } from '../art/sprites';
import { card } from '../content/cards';
import type { PlayerDef, Odds } from '../engine/types';
import type { PlayerInst } from '../run/run';

export const jerseyFor = (id: string) => (id.startsWith('opp') ? teamColor(id.split('_')[0]) : USER_COLOR);
export const face = (id: string, cls = '') => `<img class="${cls}" src="${portrait(id, jerseyFor(id))}" alt="">`;
const POSN: Record<string, string> = { C: 'Catcher', '1B': 'First base', '2B': 'Second base', '3B': 'Third base', SS: 'Shortstop', LF: 'Left field', CF: 'Center field', RF: 'Right field', DH: 'Designated hitter', SP: 'Starting pitcher', RP: 'Relief pitcher' };
export const posName = (p: string) => POSN[p] ?? p;

export function bars(d: PlayerDef) {
  const rows = d.bats ? [['Contact', d.bats.contact], ['Power', d.bats.power], ['Speed', d.bats.speed], ['Eye', d.bats.eye], ['Glove', d.bats.glove]] : [['Stuff', d.pitches!.stuff], ['Control', d.pitches!.control], ['Stamina', d.pitches!.stamina]];
  return `<div class="bars">${rows.map(([k, v]) => `<span>${k}</span><span class="bar"><i class="${+v >= 8 ? 'hi' : ''}" style="width:${+v * 10}%"></i></span><span>${v}</span>`).join('')}</div>`;
}
export const cardTag = (id: string) => { const c = card(id); return `<span class="tag ${c.risk}" title="${c.text}">${c.name}</span>`; };
export function status(inst?: PlayerInst) {
  if (!inst) return '';
  const t: string[] = [];
  if (inst.injured) t.push(`<span class="tag hurt">Hurt ${inst.injured}g</span>`);
  if (inst.hot > 0) t.push(`<span class="tag hot">Hot</span>`);
  if (inst.hot < 0) t.push(`<span class="tag cold">Cold</span>`);
  if (inst.level > 1) t.push(`<span class="tag">Lv ${inst.level}</span>`);
  if (inst.levelUps) t.push(`<span class="tag hot">Level up!</span>`);
  return t.join(' ');
}
export function playerCard(d: PlayerDef, o: { inst?: PlayerInst; extra?: string; story?: boolean; salary?: boolean } = {}) {
  const mix = d.mix ? `<span class="sub">Mix: ${Math.round(d.mix.fastball * 100)}% fastballs, ${Math.round(d.mix.breaking * 100)}% breaking, ${Math.round(d.mix.offspeed * 100)}% offspeed</span>` : '';
  return `<div class="pcard">${face(d.id)}<div><div class="nm">${d.name}</div><div class="sub">${posName(d.pos)}${o.salary !== false && d.salary ? ` · $${d.salary}M salary` : ''}</div><div class="row" style="gap:4px;margin-top:4px">${status(o.inst)}</div></div>
  ${bars(d)}${mix ? `<div style="grid-column:1/-1">${mix}</div>` : ''}${o.story !== false && d.backstory ? `<p class="story">${d.backstory}</p>` : ''}
  ${d.cards.length ? `<div class="cards">${d.cards.map(cardTag).join('')}</div>` : ''}${o.extra ?? ''}</div>`;
}
const SEG: [keyof Odds | 'OUT', string, string][] = [['OUT', 'Out', '#b8c0d6'], ['K', 'K', '#8d97b5'], ['BB', 'Walk', '#9fdcff'], ['1B', '1B', '#7fd38a'], ['2B', '2B', '#ffd23f'], ['3B', '3B', '#ff9f43'], ['HR', 'HR', '#ff6b5e']];
export function oddsBar(o: Odds, bunt = false) {
  const v: Record<string, number> = { OUT: o.GB + o.FB, K: o.K, BB: o.BB, '1B': o['1B'], '2B': o['2B'], '3B': o['3B'], HR: o.HR };
  const lab = (k: string, l: string) => (bunt ? ({ OUT: 'Sac bunt', '1B': 'Bunt hit' } as any)[k] ?? l : l);
  const segs = SEG.filter(([k]) => v[k] > .004);
  return `<div class="odds" role="img" aria-label="${segs.map(([k, l]) => `${lab(k, l)} ${Math.round(v[k] * 100)}%`).join(', ')}">${segs.map(([k, l, c]) => `<span style="flex-basis:${v[k] * 100}%;background:${c}">${v[k] > .09 ? lab(k, l) : ''}</span>`).join('')}</div>
  <div class="legend">${segs.map(([k, l, c]) => `<span><i style="background:${c}"></i>${lab(k, l)} ${Math.round(v[k] * 100)}%</span>`).join('')}</div>`;
}
export function toast(msg: string) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
