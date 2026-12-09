import { PAL, BODY, drawGrid, shade, hashOf } from './sprites';
import type { Bases } from '../engine/bases';
import type { Outcome } from '../engine/types';

export const W = 160, H = 120;
type P = { x: number; y: number };
export const BASE: P[] = [{ x: 108, y: 78 }, { x: 80, y: 54 }, { x: 52, y: 78 }];
export const HOME: P = { x: 80, y: 104 }, MOUND: P = { x: 80, y: 80 };
const FIELDERS: P[] = [{ x: 80, y: 113 }, { x: 112, y: 70 }, { x: 97, y: 57 }, { x: 63, y: 57 }, { x: 48, y: 70 }, { x: 34, y: 34 }, { x: 80, y: 24 }, { x: 126, y: 34 }];

export interface Scene { bases: (string | null)[]; bat: string; fld: string; ball?: P & { h: number }; runners?: (P & { c: string })[]; batterAway?: boolean }

export function setupCanvas(cv: HTMLCanvasElement) {
  const css = cv.clientWidth || 320, k = Math.max(1, Math.round((css * (window.devicePixelRatio || 1)) / W));
  cv.width = W * k; cv.height = H * k;
  const ctx = cv.getContext('2d')!; ctx.imageSmoothingEnabled = false; ctx.setTransform(k, 0, 0, k, 0, 0);
  return ctx;
}

let crowdSeed = 7;
function background(ctx: CanvasRenderingContext2D) {
  for (let y = 0; y < H; y += 8) { ctx.fillStyle = (y / 8) % 2 ? PAL.grass : PAL.grass2; ctx.fillRect(0, y, W, 8); }
  // stands + fence
  ctx.fillStyle = PAL.navy; ctx.fillRect(0, 0, W, 11);
  for (let i = 0; i < W; i += 3) { const h = hashOf('c' + i + crowdSeed); ctx.fillStyle = PAL.crowd[h % PAL.crowd.length]; ctx.fillRect(i, 2 + (h % 3), 2, 2); ctx.fillStyle = '#ffd7b0'; ctx.fillRect(i, 1 + (h % 3), 2, 1); }
  ctx.fillStyle = PAL.fence; ctx.fillRect(0, 11, W, 5); ctx.fillStyle = PAL.sun; ctx.fillRect(0, 11, W, 1);
  // infield dirt: diamond + arc
  ctx.fillStyle = PAL.dirt;
  for (let y = 44; y <= 112; y++) { const half = y < 79 ? (y - 44) * 1.35 + 6 : (112 - y) * 1.4 + 6; ctx.fillRect(80 - half, y, half * 2, 1); }
  ctx.fillStyle = PAL.grass; for (let y = 60; y <= 96; y++) { const half = y < 79 ? (y - 60) * 1.1 : (96 - y) * 1.1; if (half > 0) ctx.fillRect(80 - half, y, half * 2, 1); }
  ctx.fillStyle = PAL.dirt2; ctx.fillRect(76, 78, 9, 4); ctx.fillRect(77, 77, 7, 6);
  // foul lines
  ctx.fillStyle = PAL.chalk;
  for (let i = 0; i < 90; i++) { ctx.fillRect(HOME.x + i, HOME.y - i * .93, 1, 1); ctx.fillRect(HOME.x - i, HOME.y - i * .93, 1, 1); }
  // bases + plate
  for (const b of BASE) ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
  ctx.fillRect(HOME.x - 2, HOME.y - 1, 5, 3); ctx.fillRect(HOME.x - 1, HOME.y + 2, 3, 1);
}

const fig = (ctx: CanvasRenderingContext2D, p: P, jersey: string, flip = false) =>
  drawGrid(ctx, BODY, Math.round(p.x - 4), Math.round(p.y - 11), { c: shade(jersey, .8), s: '#f1b98a', j: jersey, p: PAL.chalk, k: '#222034' }, flip);

export function drawScene(ctx: CanvasRenderingContext2D, s: Scene) {
  background(ctx);
  FIELDERS.forEach(p => fig(ctx, p, s.fld));
  fig(ctx, MOUND, s.fld);
  if (!s.batterAway) { fig(ctx, { x: HOME.x - 6, y: HOME.y + 2 }, s.bat); ctx.fillStyle = '#c8955a'; ctx.fillRect(HOME.x - 3, HOME.y - 13, 1, 8); }
  const runners = s.runners ?? s.bases.map((b, i) => (b ? { ...BASE[i], c: s.bat } : null)).filter(Boolean) as (P & { c: string })[];
  for (const r of runners) fig(ctx, { x: r.x + 3, y: r.y + 1 }, r.c);
  if (s.ball) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(s.ball.x) - 1, Math.round(s.ball.y), 3, 1); ctx.fillStyle = PAL.chalk; ctx.fillRect(Math.round(s.ball.x) - 1, Math.round(s.ball.y - s.ball.h) - 1, 2, 2); }
}

const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const TARGET: Record<Outcome, P> = { K: { x: 80, y: 113 }, BB: { x: 92, y: 112 }, GB: { x: 63, y: 60 }, FB: { x: 80, y: 26 }, '1B': { x: 104, y: 46 }, '2B': { x: 122, y: 22 }, '3B': { x: 24, y: 30 }, HR: { x: 58, y: -6 } };

/** Animate a play: pitch, contact, ball flight, runners advancing. Resolves when done. */
export function animatePlay(ctx: CanvasRenderingContext2D, a: { before: Bases; after: Bases; runs: string[]; batter: string; outcome?: Outcome; note?: string; bat: string; fld: string }, fast = false): Promise<void> {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T1 = fast || reduce ? 120 : 380, T2 = fast || reduce ? 250 : 800;
  const where = (id: string, bases: (string | null)[]) => bases.indexOf(id);
  const movers: { from: P; to: P }[] = [];
  a.before.forEach((id, i) => { if (!id) return; const j = where(id, a.after); const to = j >= 0 ? BASE[j] : a.runs.includes(id) ? HOME : BASE[i]; if (j < 0 && !a.runs.includes(id)) return; movers.push({ from: BASE[i], to }); });
  const bj = where(a.batter, a.after);
  if (bj >= 0) movers.push({ from: HOME, to: BASE[bj] }); else if (a.runs.includes(a.batter)) movers.push({ from: HOME, to: HOME });
  const out = a.outcome ?? (a.note === 'BUNT_HIT' ? '1B' : 'GB');
  const target = a.note === 'SAC' || a.note === 'BUNT_HIT' || a.note === 'POP' ? { x: 86, y: 92 } : TARGET[out];
  const start = performance.now();
  return new Promise(res => {
    const frame = (t: number) => {
      const e = t - start;
      if (e < T1) { const k = e / T1; drawScene(ctx, { bases: a.before, bat: a.bat, fld: a.fld, ball: { ...lerp(MOUND, HOME, k), h: 6 } }); return requestAnimationFrame(frame); }
      const k = Math.min(1, (e - T1) / T2);
      const ballP = lerp(HOME, target, k), arc = out === 'FB' || out === 'HR' || out === '2B' || out === '3B' ? Math.sin(k * Math.PI) * (out === 'HR' ? 40 : 24) : 2;
      const runners = movers.map(m => {
        // homer trot goes around the bases
        if (out === 'HR' && m.from === HOME) { const path = [HOME, BASE[0], BASE[1], BASE[2], HOME], s = k * 4, i = Math.min(3, Math.floor(s)); return { ...lerp(path[i], path[i + 1], s - i), c: a.bat }; }
        return { ...lerp(m.from, m.to, k), c: a.bat };
      });
      drawScene(ctx, { bases: [], bat: a.bat, fld: a.fld, runners, batterAway: movers.some(m => m.from === HOME), ball: out === 'K' || out === 'BB' ? undefined : { ...ballP, h: arc } });
      if (k < 1) requestAnimationFrame(frame); else res();
    };
    requestAnimationFrame(frame);
  });
}
