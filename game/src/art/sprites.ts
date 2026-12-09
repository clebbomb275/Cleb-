/** Pixel sprites drawn from small character grids. All art is original and generated in code. */
export const PAL = { sky: '#8fd3f4', grass: '#3e9b4f', grass2: '#348a44', dirt: '#d9935a', dirt2: '#c47f47', chalk: '#fffaf0', navy: '#1d2b53', sun: '#ffd23f', red: '#e2453c', fence: '#1f5e3a', wood: '#a0673a', crowd: ['#ffd23f', '#e2453c', '#fffaf0', '#7a5cff', '#29adff', '#ff8fb1'] };
export const USER_COLOR = '#e2453c';
const SKIN = ['#ffd7b0', '#f1b98a', '#d4945f', '#a86a3e', '#7c4a2a'];
const CAPS = ['#e2453c', '#1d2b53', '#29adff', '#00a65a', '#7a5cff', '#ff8c1a', '#222034', '#b13e53'];
export function hashOf(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function teamColor(id: string) { return id === 'user' ? USER_COLOR : CAPS[1 + (hashOf(id) % (CAPS.length - 1))]; }

// small full-body figure, 8x12. c=cap s=skin j=jersey p=pants k=shoes
export const BODY = [
  '..ccc...', '.ccccc..', '..sss...', '..sss...', '.jjjjj..', 'sjjjjjs.', '.jjjjj..', '.ppppp..', '.pp.pp..', '.pp.pp..', '.kk.kk..', '........',
];
// 16x16 portrait. c cap, b brim, s skin, e eye, m mouth, h hair, j jersey, w white trim, n number
const FACE = [
  '................', '.....cccccc.....', '....cccccccc....', '...cccccccccc...', '...bbbbbbbbbbbb.', '...hssssssssh...', '...sseessseess..', '...ssssssssss...',
  '...ssssssssss...', '....ssmmmmss....', '.....ssssss.....', '...jjjjwwjjjj...', '..jjjjjwwjjjjj..', '.jjjjjjnnjjjjjj.', '.jjjjjjnnjjjjjj.', '.jjjjjjjjjjjjjj.',
];
export function drawGrid(ctx: CanvasRenderingContext2D, grid: string[], x: number, y: number, colors: Record<string, string>, flip = false) {
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) {
    const ch = grid[r][flip ? grid[r].length - 1 - c : c], col = colors[ch];
    if (col) { ctx.fillStyle = col; ctx.fillRect(x + c, y + r, 1, 1); }
  }
}
const cache = new Map<string, string>();
/** A 16x16 pixel portrait unique to each player id, returned as a data URL. */
export function portrait(id: string, jersey: string): string {
  const key = id + jersey; const hit = cache.get(key); if (hit) return hit;
  const h = hashOf(id), cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = PAL.sky; ctx.fillRect(0, 0, 16, 16);
  const skin = SKIN[h % SKIN.length], hair = ['#3b2414', '#111', '#c98b3a', '#8b4a2b', '#e8d06a'][(h >> 4) % 5];
  const grid = FACE.map(r => r.split(''));
  if ((h >> 8) % 3 === 0) { grid[9][4] = 'h'; grid[9][11] = 'h'; grid[9] = grid[9].map((c, i) => (i >= 5 && i <= 10 && c === 'm' ? 'h' : c)); } // mustache
  if ((h >> 10) % 4 === 0) grid[10] = grid[10].map(c => (c === 's' ? 'h' : c)); // beard
  drawGrid(ctx, grid.map(r => r.join('')), 0, 0, { c: jersey, b: shade(jersey), s: skin, e: '#1d2b53', m: '#8b3a3a', h: hair, j: jersey, w: PAL.chalk, n: PAL.chalk });
  const url = cv.toDataURL(); cache.set(key, url); return url;
}
export function shade(hex: string, k = .7) { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.round(v * k).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); }
