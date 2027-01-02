// 2027-01-03 2D Short "Three deeds that never stop" (Sahih Muslim 1631). Risograph. UPGRADE: reward COUNTER that keeps ticking after the man is gone (+1 hearts fly into a lantern), light-chain of lit lamps for knowledge, rope+bucket well physics, springy pop-ins. Faceless figures only.
// Faceless anonymous figures only.

import {clamp, lerp, seg, sm, eio, hash, W, H} from './lib';
export const DUR = 44.0;
type Ctx = CanvasRenderingContext2D;
const PAPER = '#f3e8cf', TEAL = '#1d6a72', ORANGE = '#ff6a3d', YEL = '#ffc83d', NAVY = '#1b2a45', PINK = '#ef6f86', CREAM = '#fff4dc';
const PI = Math.PI;
let grain: HTMLCanvasElement | null = null;
const getGrain = () => { if (grain) return grain; grain = document.createElement('canvas'); grain.width = 540; grain.height = 960; const g = grain.getContext('2d')!; const id = g.createImageData(540, 960);
  for (let i = 0; i < id.data.length; i += 4) { const n = hash(i * 0.37) ; const v = 255 - (n > 0.82 ? 60 * n : 0) - 10 * hash(i * 1.7); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); return grain; };
let SOLID = false;
const S = <F extends (...a: any[]) => void>(f: F): F => ((...a: any[]) => { const p = SOLID; SOLID = true; try { f(...a); } finally { SOLID = p; } }) as F;
const ink = (c: Ctx, col: string, a = 1) => { c.globalCompositeOperation = SOLID ? 'source-over' : 'multiply'; c.fillStyle = col; c.strokeStyle = col; c.globalAlpha = a; };
// halftone dots: grid of dots whose radius follows f(y) (0..1); colour = ink
const halftone = (c: Ctx, col: string, y0: number, y1: number, f: (y: number) => number, cell = 26, ang = 0.4, a = 1) => {
  ink(c, col, a); c.save(); c.rotate(ang); const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let v = -W; v < H * 1.4; v += cell) for (let u = -W * 0.5; u < W * 1.6; u += cell) { const x = u * ca + v * sa * -1 + 0, y = u * sa + v * ca; void x; void y; }
  c.restore();
  // axis-aligned staggered grid rotated by hand (cheap): 
  for (let j = 0; j * cell * 0.87 < y1 - y0; j++) { const y = y0 + j * cell * 0.87; const r = f(y) * cell * 0.62; if (r < 0.7) continue; for (let i = -1; i * cell < W + cell; i++) { const x = i * cell + (j % 2 ? cell / 2 : 0); c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); } } };
type Pal = {sky: string; sky2: string; sun: string; far: string; mid: string; ground: string; dots: number; sunY: number};
const PALS: Record<string, Pal> = {
  dusk: {sky: YEL, sky2: ORANGE, sun: ORANGE, far: TEAL, mid: '#b9d0c4', ground: YEL, dots: 1, sunY: 0.5},
  day: {sky: '#7fc4cc', sky2: YEL, sun: YEL, far: TEAL, mid: '#d9c98a', ground: '#f0d58a', dots: 0.8, sunY: 0.2},
  storm: {sky: NAVY, sky2: TEAL, sun: PINK, far: NAVY, mid: TEAL, ground: '#d9a460', dots: 1.2, sunY: 0.7},
  night: {sky: NAVY, sky2: TEAL, sun: YEL, far: NAVY, mid: '#2f5a78', ground: '#5a6a8a', dots: 1.2, sunY: 0.35},
  dawn: {sky: PINK, sky2: YEL, sun: ORANGE, far: TEAL, mid: '#e8b9a0', ground: '#f6d9a0', dots: 1, sunY: 0.55},
};
const GY = 1240; // ground line (world y = 0 at GY in screen space at zoom 1)
const mountainPath = (c: Ctx, seed: number, x0: number, x1: number, base: number, amp: number, step = 90) => { c.beginPath(); c.moveTo(x0, base + 400); for (let x = x0; x <= x1; x += step) c.lineTo(x, base - amp * (0.4 + 0.6 * hash(Math.floor(x / step) + seed)) - amp * 0.35 * Math.sin(x * 0.004 + seed)); c.lineTo(x1, base + 400); c.closePath(); };
const skyScreen = (c: Ctx, pal: Pal, t: number, horizon: number, sunX: number) => {
  SOLID = false; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  halftone(c, pal.sky, 0, horizon, (y) => clamp(0.95 - (y / horizon) * 0.65, 0, 1) * pal.dots, 30, 0, 0.95);
  halftone(c, pal.sky2, horizon * 0.3, horizon, (y) => clamp((y - horizon * 0.3) / (horizon * 0.7), 0, 1) * 0.9 * pal.dots, 30, 0, 0.92);
  rays(c, sunX, horizon * pal.sunY + 40, 1500, 18, YEL, 0.2, t, 0.045);
  ink(c, pal.sun, 0.96); c.beginPath(); c.arc(sunX, horizon * pal.sunY + 40, 150, 0, 2 * PI); c.fill();
  ink(c, ORANGE, 0.35); c.lineWidth = 5; c.beginPath(); c.arc(sunX + 6, horizon * pal.sunY + 44, 150, 0, 2 * PI); c.stroke();
  c.restore(); SOLID = true; };
// ---------------------------------------------------------------- shots
type Shot = {a: number; b: number; pal: string; cam: (u: number) => {x: number; y: number; z: number}; draw: (c: Ctx, t: number, u: number, pal: Pal) => void};
const rays = (c: Ctx, x: number, y: number, r: number, n: number, col: string, a: number, t: number, w = 0.05) => { ink(c, col, a); for (let k = 0; k < n; k++) { const an = (k / n) * 2 * PI + t * 0.12; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an - w) * r, y + Math.sin(an - w) * r); c.lineTo(x + Math.cos(an + w) * r, y + Math.sin(an + w) * r); c.closePath(); c.fill(); } c.globalAlpha = 1; };

const BR = '#c8402a';
const sw = (a: number, b: number, t: number) => sm(a, b, t);
const spring = (t: number, a: number, b: number) => { const u = seg(t, a, b); return u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(11 * u); };
// ---------- faceless riso puppet: robe with lag, breathing, overshoot arms. arms are [angle(rad from down), len] ; pose.walk = phase
type PP = {walk?: number; armL?: number; armR?: number; robe?: string; cap?: string; skin?: string; lean?: number; lag?: number; bow?: number; breathe?: number};
const person = (c: Ctx, x: number, y: number, s: number, t: number, p: PP = {}) => {
  const robe = p.robe ?? TEAL, cap = p.cap ?? YEL, skin = p.skin ?? '#d9a070'; const wk = p.walk ?? 0; const br = Math.sin(t * 2.2 + x * 0.01) * 0.012 * (p.breathe ?? 1);
  const lean = (p.lean ?? 0) + (wk ? 0.07 : 0); const lag = (p.lag ?? 0) * 40;
  c.save(); c.translate(x, y); c.scale(s, s);
  const bob = wk ? Math.abs(Math.sin(wk)) * -9 : 0; c.translate(0, bob);
  // legs
  ink(c, NAVY, 1); c.lineCap = 'round'; c.lineWidth = 17;
  for (const sd of [-1, 1]) { const ph = wk + (sd > 0 ? PI : 0); const fx = sd * 14 + (wk ? Math.sin(ph) * 38 : 0), fy = wk ? -Math.max(0, Math.cos(ph)) * 22 : 0; c.beginPath(); c.moveTo(sd * 12, -72); c.lineTo(fx, fy - 6); c.stroke(); ink(c, '#4a2a1a', 1); c.beginPath(); c.ellipse(fx + 5, fy - 3, 15, 7, 0, 0, 2 * PI); c.fill(); ink(c, NAVY, 1); }
  c.save(); c.rotate(lean); c.scale(1 + br, 1 + br * 1.5);
  const bw = 50, top = -200, hem = -42;
  const flare = (wk ? Math.sin(wk * 2) * 6 : 0) + lag;
  // robe
  ink(c, robe, 1); c.beginPath(); c.moveTo(-bw * 0.62, top + 10); c.quadraticCurveTo(-bw * 0.5, top - 6, 0, top - 6); c.quadraticCurveTo(bw * 0.5, top - 6, bw * 0.62, top + 10); c.lineTo(bw * 0.95 - flare * 0.5, hem); c.quadraticCurveTo(0, hem + 12 + Math.sin(t * 3 + x) * 3, -bw * 0.95 - flare, hem); c.closePath(); c.fill();
  ink(c, ORANGE, 0.9); c.beginPath(); c.rect(-bw * 0.8, -112, bw * 1.6, 12); c.fill();
  ink(c, NAVY, 0.25); c.beginPath(); c.moveTo(-6, top + 8); c.lineTo(-14 - flare * 0.3, hem); c.lineTo(-2 - flare * 0.3, hem); c.closePath(); c.fill();
  // arms
  const arm = (sd: number, ang: number) => { const sx = sd * bw * 0.55, sy = top + 22; const ex = sx + Math.sin(ang * sd) * 62 * -sd * -1, ey = sy + Math.cos(ang) * 62; const hx = ex + Math.sin(ang * sd + 0.4 * sd) * 52 * sd * -sd * -1, hy = ey + Math.cos(ang + 0.3) * 44;
    ink(c, robe, 1); c.lineWidth = 19; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke(); ink(c, skin, 1); c.beginPath(); c.arc(hx, hy, 11, 0, 2 * PI); c.fill(); };
  const aw = wk ? Math.sin(wk) * 0.45 : 0;
  arm(-1, p.armL ?? 0.12 + aw); arm(1, p.armR ?? 0.12 - aw);
  // neck, head (no face), cap/turban
  ink(c, skin, 1); c.beginPath(); c.rect(-9, top - 20, 18, 22); c.fill();
  const hb = (p.bow ?? 0); c.save(); c.translate(0, top - 30); c.rotate(hb + Math.sin(t * 1.3 + x) * 0.03);
  ink(c, skin, 1); c.beginPath(); c.arc(0, -16, 27, 0, 2 * PI); c.fill();
  ink(c, cap, 1); c.beginPath(); c.arc(0, -22, 30, PI * 1.02, PI * 1.98); c.lineTo(28, -26); c.quadraticCurveTo(0, -12, -28, -26); c.closePath(); c.fill();
  ink(c, ORANGE, 0.9); c.beginPath(); c.rect(-29, -30, 58, 6); c.fill();
  c.restore(); c.restore(); c.restore(); c.lineCap = 'butt'; };
const heart = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => { ink(c, col, a); c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9); c.fill(); };
const bubble = (c: Ctx, x: number, y: number, w: number, h: number, k: number, label: string, col: string, tail = -1) => { if (k <= 0) return; c.save(); c.translate(x, y); const s = 0.6 + 0.4 * Math.min(1, k) + Math.max(0, k - 1) * 0.0; c.scale(s, s); c.globalAlpha = Math.min(1, k * 2);
  ink(c, NAVY, 1); c.beginPath(); c.roundRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14 + 8, 34); c.fill(); ink(c, col, 1); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 28); c.fill();
  ink(c, NAVY, 1); c.beginPath(); c.moveTo(-30 * tail, h / 2 - 4); c.lineTo(-62 * tail, h / 2 + 56); c.lineTo(0, h / 2 - 2); c.closePath(); c.fill(); ink(c, col, 1); c.beginPath(); c.moveTo(-26 * tail, h / 2 - 8); c.lineTo(-52 * tail, h / 2 + 42); c.lineTo(-4, h / 2 - 8); c.closePath(); c.fill();
  c.font = '900 64px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, CREAM, 1); c.fillText(label, 0, 2); c.restore(); c.textAlign = 'start'; c.globalAlpha = 1; };
const sparks = (c: Ctx, x: number, y: number, t: number, n = 14, r = 120, col = YEL, a = 0.9) => { for (let i = 0; i < n; i++) { const k = (t * 0.7 + hash(i)) % 1; const an = hash(i * 3) * 2 * PI; ink(c, i % 3 ? col : ORANGE, a * (1 - k)); c.beginPath(); c.arc(x + Math.cos(an) * r * k, y + Math.sin(an) * r * k - k * 40, 5 + 5 * hash(i * 7) * (1 - k), 0, 2 * PI); c.fill(); } c.globalAlpha = 1; };
const dotsGrid = (c: Ctx, cx: number, cy: number, lit: number, t: number, cell = 27, cols = 24, rows = 15, pulse = 0) => { const w0 = cx - (cols - 1) * cell / 2, h0 = cy - (rows - 1) * cell / 2;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const i = r * cols + q; const on = i < lit; const pop = on ? Math.min(1, (lit - i) / 6) : 0; ink(c, on ? (i % 2 ? ORANGE : YEL) : '#c9bfa8', on ? 1 : 0.7); c.beginPath(); c.arc(w0 + q * cell, h0 + r * cell, (on ? 9 + 4 * pop + pulse * Math.sin(t * 6 + i * 0.3) * 2 : 5.5), 0, 2 * PI); c.fill(); } };
const counter = (c: Ctx, label: string, big: string, k = 1, y = 470, col = NAVY) => { if (k <= 0) return; c.save(); c.translate(W / 2, y); c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); c.globalAlpha = Math.min(1, k * 2); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-250, -92, 500, 184, 40); c.fill(); ink(c, '#fff4dc', 1); c.beginPath(); c.roundRect(-242, -84, 484, 168, 34); c.fill();
  c.font = '900 40px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, TEAL, 1); c.fillText(label, 0, -46); c.font = '900 108px Lilita'; ink(c, col, 1); c.fillText(big, 0, 24); c.restore(); c.textAlign = 'start'; c.globalAlpha = 1; };
const hills = (c: Ctx, scroll: number, base: number, col: string, amp: number, seed: number, a = 1) => { ink(c, col, a); c.beginPath(); c.moveTo(-50, H); for (let x = -50; x <= W + 50; x += 60) c.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin((x + scroll) * 0.006 + seed)) - amp * 0.4 * Math.sin((x + scroll) * 0.017 + seed * 2)); c.lineTo(W + 50, H); c.closePath(); c.fill(); };
const tree = (c: Ctx, x: number, y: number, s: number, t: number, col = TEAL) => { c.save(); c.translate(x, y); c.scale(s, s); ink(c, '#7a4a2a', 1); c.fillRect(-9, -120, 18, 120); ink(c, col, 1); const sway = Math.sin(t * 1.4 + x) * 5; c.beginPath(); c.ellipse(sway, -170, 74, 66, 0, 0, 2 * PI); c.fill(); ink(c, '#2f8f8a', 0.9); c.beginPath(); c.ellipse(sway - 20, -184, 36, 30, 0, 0, 2 * PI); c.fill(); c.restore(); };
const houseR = (c: Ctx, x: number, y: number, s: number, col: string, lit = 1) => { c.save(); c.translate(x, y); c.scale(s, s); ink(c, col, 1); c.fillRect(-120, -190, 240, 190); ink(c, '#f4e2b0', 1); c.fillRect(-140, -206, 280, 22); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-34, -118, 68, 118, [34, 34, 0, 0]); c.fill(); ink(c, YEL, 0.95 * lit); c.fillRect(60, -150, 38, 50); c.fillRect(-98, -150, 38, 50); c.restore(); };
const ground = (c: Ctx, y: number, col = '#f0d58a') => { ink(c, col, 1); c.fillRect(0, y, W, H - y); ink(c, '#d9b06a', 0.9); for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(hash(i) * W, y + 20 + hash(i + 9) * (H - y - 40), 5 + hash(i * 3) * 8, 0, 2 * PI); c.fill(); } };
const flame = (c: Ctx, x: number, y: number, s: number, t: number, i: number) => { c.save(); c.translate(x, y); c.scale(s, s * (0.9 + 0.2 * Math.sin(t * 9 + i * 2))); ink(c, ORANGE, 0.95); c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-40 + 6 * Math.sin(t * 7 + i), -90, 0, -170 - 20 * Math.sin(t * 8 + i)); c.quadraticCurveTo(44, -90, 34, 0); c.closePath(); c.fill(); ink(c, YEL, 0.95); c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-20, -50, 2, -100); c.quadraticCurveTo(24, -50, 18, 0); c.closePath(); c.fill(); c.restore(); };
const PX = (t: number, a: number, b: number, x0: number, x1: number) => lerp(x0, x1, eio(seg(t, a, b)));
const GR = 1260;


const PURP = '#6a3a8a';
// ledger counter bar at top-centre (shows reward total)
const total = (c: Ctx, v: number, k: number, frozen = false) => { if (k <= 0) return; c.save(); c.translate(W / 2, 640); c.scale(0.8 + 0.2 * Math.min(1, k), 0.8 + 0.2 * Math.min(1, k)); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-250, -80, 500, 160, 40); c.fill(); ink(c, frozen ? '#c9bfa8' : CREAM, 1); c.beginPath(); c.roundRect(-242, -72, 484, 144, 34); c.fill();
  c.font = '900 36px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, frozen ? '#7a7a7a' : TEAL, 1); c.fillText(frozen ? 'REWARD · STOPPED' : 'REWARD', 0, -40); c.font = '900 92px Lilita'; ink(c, frozen ? '#7a7a7a' : ORANGE, 1); c.fillText(String(Math.floor(v)), 0, 22); c.restore(); c.textAlign = 'start'; };
const lantern = (c: Ctx, x: number, y: number, s: number, t: number, on = 1) => { c.save(); c.translate(x, y); c.scale(s, s); ink(c, NAVY, 1); c.fillRect(-4, -110, 8, 40); if (on > 0) { ink(c, YEL, 0.28 * on); c.beginPath(); c.arc(0, 0, 120 + 8 * Math.sin(t * 5), 0, 2 * PI); c.fill(); } ink(c, on > 0 ? YEL : '#b9a989', 1); c.beginPath(); c.roundRect(-36, -70, 72, 100, 22); c.fill(); ink(c, NAVY, 1); c.fillRect(-42, -78, 84, 12); c.fillRect(-42, 24, 84, 12); if (on > 0) { ink(c, ORANGE, 1); c.beginPath(); c.ellipse(0, -16, 12, 24 * (0.9 + 0.1 * Math.sin(t * 9)), 0, 0, 2 * PI); c.fill(); } c.restore(); };
const heartFly = (c: Ctx, fx: number, fy: number, tx: number, ty: number, u: number, col = PINK) => { if (u <= 0 || u >= 1) return; const e = eio(u); heart(c, lerp(fx, tx, e) + Math.sin(u * 9) * 24, lerp(fy, ty, e) - Math.sin(u * PI) * 160, 26 * (1 - 0.4 * u), col, 1 - 0.3 * u); };
const well = (c: Ctx, x: number, y: number, s: number, t: number, bk = 0) => { c.save(); c.translate(x, y); c.scale(s, s); ink(c, '#9aa0a8', 1); c.beginPath(); c.roundRect(-110, -110, 220, 110, 16); c.fill(); ink(c, '#7a8088', 1); for (let i = 0; i < 4; i++) c.fillRect(-110, -95 + i * 26, 220, 4); ink(c, '#1d3a5a', 1); c.beginPath(); c.ellipse(0, -110, 100, 26, 0, 0, 2 * PI); c.fill();
  ink(c, '#7a4a2a', 1); c.fillRect(-120, -260, 18, 160); c.fillRect(102, -260, 18, 160); ink(c, BR, 1); c.beginPath(); c.moveTo(-160, -250); c.lineTo(0, -330); c.lineTo(160, -250); c.closePath(); c.fill(); const by = -120 + 100 * bk + Math.sin(t * 2) * 4; ink(c, NAVY, 1); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -270); c.lineTo(0, by); c.stroke(); ink(c, '#a8683a', 1); c.beginPath(); c.roundRect(-26, by, 52, 44, 8); c.fill(); c.restore(); };
const book = (c: Ctx, x: number, y: number, s: number, t: number, open = 1) => { c.save(); c.translate(x, y); c.scale(s, s); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-190, -20, 380, 40, 10); c.fill(); for (const sd of [-1, 1]) { ink(c, CREAM, 1); c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(sd * 100, -70 * open - 14, sd * 180, -30 * open); c.lineTo(sd * 180, 6); c.lineTo(0, 12); c.closePath(); c.fill(); ink(c, TEAL, 0.7); for (let k = 0; k < 4; k++) { c.fillRect(sd * 30 + (sd < 0 ? -120 : 0), -26 * open - 2 + k * 9 - 20 * open * 0, 120, 3); } } c.restore(); };
const bgDay = (c: Ctx, t: number, pal = 'day', sx = 700) => { skyScreen(c, PALS[pal], t, 1000, sx); hills(c, t * 5, 1150, '#b9d0c4', 120, 3); ground(c, 1290, pal === 'night' ? '#5a6a8a' : '#f0d58a'); };
const s_die = (c: Ctx, t: number) => { bgDay(c, t, 'day', 760); const gone = sw(2.6, 3.0, t); const x = lerp(-80, 560, Math.min(1, t / 2.8)); const v = 1 + Math.floor(Math.min(t, 2.8) * 2.5);
  tree(c, 880, 1296, 1.0, t); if (gone < 1) person(c, x, 1294, 1.9, t, {robe: '#3a56c8', walk: t < 2.8 ? t * 6 : 0, armL: 0.2, armR: 0.2, breathe: 2});
  if (t > 2.6) sparks(c, x, 1000, t - 2.6, 24, 260, YEL, 1 - sw(3.4, 4.4, t)); if (t < 2.8) for (let k = 0; k < 3; k++) { const u = ((t * 1.3 + k / 3) % 1); heart(c, x + 20, 980 - u * 260, 22, PINK, 1 - u); }
  total(c, t < 2.8 ? v : v - 0.0, spring(t, 0.05, 0.5), t > 3.0); const st = spring(t, 3.9, 4.4); if (st > 0) { c.save(); c.translate(W / 2, 760); c.rotate(-0.08); c.scale(st, st); ink(c, ORANGE, 1); c.beginPath(); c.roundRect(-280, -76, 560, 152, 24); c.fill(); c.font = '900 110px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, CREAM, 1); c.fillText('EXCEPT 3', 0, 6); c.restore(); c.textAlign = 'start'; } };
const s_three = (c: Ctx, t: number) => { skyScreen(c, PALS.night, t, 1000, 700); stars(c, t, 50, 0.9); ground(c, 1300, '#5a6a8a');
  const items: [number, string, number][] = [[160, 'WELL', 9.3], [540, 'BOOK', 9.3], [920, 'CHILD', 9.3]]; void items;
  book(c, 540, 1010, 1.3, t, 1); const k = spring(t, 6.4, 7.0); for (let i = 0; i < 3; i++) { const kk = spring(t, 6.6 + i * 0.5, 7.2 + i * 0.5); lantern(c, 190 + i * 350, 620 + 20 * Math.sin(t * 2 + i), 1.5 * kk, t, kk); }
  const n = spring(t, 5.5, 6.1); c.save(); c.translate(540, 1300); c.scale(0.001 + n, 0.001 + n); c.font = '900 380px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, YEL, 0.95); c.fillText('3', 0, -80); c.restore(); c.textAlign = 'start'; };
const s_charity = (c: Ctx, t: number) => { bgDay(c, t, 'dusk', 620); const tr = sw(13.4, 16.2, t); tree(c, 880, 1296, 0.2 + 0.95 * tr, t); houseR(c, 170, 1296, 1.0, '#c8a070', 1); ink(c, NAVY, 1); c.fillRect(120, 1010, 90, 8);
  const dip = Math.max(0, Math.sin((t - 11.5) * 2.2)) * (t > 11.6 ? 1 : 0); well(c, 540, 1296, 1.75, t, dip); const cnt = Math.floor(sw(12.0, 17.8, t) * 9);
  const tv: [number, number][] = [[15.2, 0], [16.2, 1], [17.2, 2]]; for (const [a, i] of tv) { const u = sw(a - 1.6, a, t); if (u <= 0) continue; const x = lerp(i % 2 ? 1180 : -120, 330 + i * 120, u); person(c, x, 1300, 1.5, t + i, {robe: [BR, '#4a8a3a', ORANGE][i], walk: u < 1 ? t * 6 : 0, armR: u >= 1 ? 1.3 : 0.2, armL: 0.2}); if (u >= 1) heartFly(c, x, 1000, 540, 540, seg(t, a, a + 1.0)); }
  sparks(c, 880, 1000, t, 10, 200, YEL, 0.7 * tr); total(c, 7 + cnt, spring(t, 9.4, 9.9)); const n = spring(t, 9.3, 9.9); c.save(); c.translate(120, 720); c.scale(n, n); c.font = '900 120px Lilita'; ink(c, NAVY, 0.9); c.fillText('1', 0, 0); c.restore(); };
const s_know = (c: Ctx, t: number) => { bgDay(c, t, 'dawn', 640); const lit = (a: number) => sw(a, a + 0.5, t); book(c, 540, 1040, 1.5, t, 0.9 + 0.1 * Math.sin(t * 3)); ink(c, YEL, 0.3 * sw(20, 21, t)); c.beginPath(); c.arc(540, 960, 260 + 20 * Math.sin(t * 4), 0, 2 * PI); c.fill();
  const P: [number, number, number, string][] = [[180, 1300, 21.8, '#3a56c8'], [540, 1300, 22.8, '#4a8a3a'], [900, 1300, 23.8, ORANGE]]; P.forEach(([x, y, a, col], i) => { const k = spring(t, a - 0.6, a); if (k <= 0) return; person(c, x, y, 1.7 * k, t + i, {robe: col, armR: 1.2 * lit(a) + 0.2, armL: 0.2}); lantern(c, x + 70, 880 + 10 * Math.sin(t * 3 + i), 0.9 * k, t, lit(a)); if (lit(a) > 0) heartFly(c, 540, 980, x, 840, seg(t, a - 0.2, a + 0.9), YEL); });
  for (let i = 0; i < 8; i++) { const u = (t * 0.5 + i / 8) % 1; if (t < 21.6) continue; ink(c, CREAM, 0.9 * (1 - u)); c.save(); c.translate(540 + Math.cos(i * 1.2) * 300 * u, 940 - u * 380); c.rotate(u * 5 + i); c.fillRect(-18, -24, 36, 48); c.restore(); }
  total(c, 7 + 9 + Math.floor(sw(19.4, 25.6, t) * 12), spring(t, 18.9, 19.4)); const n = spring(t, 18.9, 19.5); c.save(); c.translate(120, 720); c.scale(n, n); c.font = '900 120px Lilita'; ink(c, NAVY, 0.9); c.fillText('2', 0, 0); c.restore(); };
const s_child = (c: Ctx, t: number) => { bgDay(c, t, 'dusk', 600); rays(c, 540, 700, 1500, 16, YEL, 0.16, t, 0.04); const k = spring(t, 26.6, 27.3);
  person(c, 540, 1300, 1.25 * k, t, {robe: ORANGE, cap: '#fff4dc', armL: 2.4 + 0.08 * Math.sin(t * 3), armR: 2.4 + 0.08 * Math.sin(t * 3 + 1), bow: -0.2, breathe: 2}); for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1; if (t > 27.2) heart(c, 540 + Math.sin(i * 2 + t) * 120, 900 - u * 420, 24, PINK, 1 - u); }
  total(c, 25 + Math.floor(sw(28.2, 29.8, t) * 14), spring(t, 26.6, 27.1)); const n = spring(t, 26.5, 27.0); c.save(); c.translate(120, 720); c.scale(n, n); c.font = '900 120px Lilita'; ink(c, NAVY, 0.9); c.fillText('3', 0, 0); c.restore(); };
const s_close = (c: Ctx, t: number) => { skyScreen(c, PALS.night, t, 1000, 700); stars(c, t, 50, 0.9); ground(c, 1300, '#5a6a8a'); const cl = sw(30.0, 30.6, t);
  c.save(); c.translate(540, 760); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-330, -170, 660, 340, 36); c.fill(); ink(c, cl > 0.5 ? '#c9bfa8' : CREAM, 1); c.beginPath(); c.roundRect(-318, -158, 636, 316, 30); c.fill(); c.font = '900 54px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, TEAL, 1); c.fillText('YOUR ACCOUNT', 0, -80);
  ink(c, cl > 0.5 ? '#7a7a7a' : ORANGE, 1); c.font = '900 120px Lilita'; c.fillText(cl > 0.5 ? 'CLOSED' : 'OPEN', 0, 30); c.restore(); c.textAlign = 'start';
  if (cl > 0.5) { const u = spring(t, 30.7, 31.2); c.save(); c.translate(540, 760); c.rotate(-0.12); c.scale(u, u); ink(c, BR, 0.95); c.lineWidth = 16; c.beginPath(); c.roundRect(-250, -60, 500, 120, 20); c.stroke(); c.restore(); }
  for (let i = 0; i < 3; i++) { const o = sw(31.5 + i * 0.35, 32.0 + i * 0.35, t); lantern(c, 190 + i * 350, 1130, 1.3, t, o); c.font = '900 40px Lilita'; c.textAlign = 'center'; ink(c, o > 0 ? YEL : '#9aa0b8', 1); c.fillText(['WELL', 'BOOK', 'CHILD'][i], 190 + i * 350, 1250); c.textAlign = 'start'; } };
const s_act = (c: Ctx, t: number) => { bgDay(c, t, 'day', 640); const ph = t < 34.2 ? 0 : t < 35.5 ? 1 : 2; void ph;
  // three vignettes in a row that pop in on their own words
  const a1 = spring(t, 33.4, 34.0), a2 = spring(t, 34.4, 35.0), a3 = spring(t, 35.5, 36.1);
  c.save(); c.translate(180, 1296); c.scale(a1 + 0.001, a1 + 0.001); const d = Math.abs(Math.sin(t * 5)); ink(c, '#7a4a2a', 1); c.fillRect(-60, -30, 120, 30); person(c, -40, 0, 1.15, t, {robe: '#3a56c8', armL: 0.6 + d * 0.8, armR: 0.6 + d * 0.8, lean: 0.25}); ink(c, '#9aa0a8', 1); c.beginPath(); c.ellipse(90, -18, 60 * Math.min(1, sw(33.6, 36.5, t) + 0.3), 20, 0, 0, 2 * PI); c.fill(); c.restore();
  c.save(); c.translate(540, 1296); c.scale(a2 + 0.001, a2 + 0.001); ink(c, '#2f5a48', 1); c.beginPath(); c.roundRect(-130, -420, 260, 190, 10); c.fill(); ink(c, CREAM, 1); c.font = '900 64px Lilita'; c.textAlign = 'center'; const ch = 'A  B  C'; c.fillText(ch.slice(0, Math.floor(sw(34.6, 35.4, t) * 7)), 0, -300); c.textAlign = 'start'; person(c, 0, 0, 1.15, t, {robe: '#4a8a3a', armR: 1.3 + 0.3 * Math.sin(t * 6), armL: 0.2}); c.restore();
  c.save(); c.translate(900, 1296); c.scale(a3 + 0.001, a3 + 0.001); person(c, -50, 0, 1.15, t, {robe: ORANGE, armL: 0.2, armR: 0.2}); person(c, 50, 0, 0.7, t + 1, {robe: '#c04aa8', cap: '#fff4dc', armL: 2.4, armR: 2.4}); for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; if (t > 36.2) heart(c, 50, 800 - u * 220, 16, PINK, 1 - u); } c.restore();
  const cnt = 45 + Math.floor(sw(33.4, 39.4, t) * 90); total(c, cnt, spring(t, 33.3, 33.8)); };
const s_end = (c: Ctx, t: number) => { skyScreen(c, PALS.dawn, t, 1000, 620); rays(c, 540, 700, 1600, 18, YEL, 0.24, t, 0.04); hills(c, t * 6, 1150, '#b9d0c4', 110, 3); ground(c, 1300); tree(c, 860, 1300, 1.15, t); well(c, 300, 1300, 1.5, t, 0.3 + 0.3 * Math.sin(t * 2));
  const cols = [BR, '#3a56c8', '#4a8a3a']; for (let i = 0; i < 3; i++) { const u = sw(37.4 + i * 0.3, 38.4 + i * 0.3, t); const x = lerp(1200, 560 + i * 110, u); person(c, x, 1304, 1.3, t + i, {robe: cols[i], walk: u < 1 ? t * 6 : 0, armL: 0.2, armR: 0.2}); }
  for (let i = 0; i < 8; i++) { const u = (t * 0.5 + i / 8) % 1; heart(c, 200 + i * 100, 1000 - u * 420, 22, PINK, 1 - u); } if (t < 40.1) total(c, 135 + Math.floor((t - 39.4) * 40), 1); sparks(c, 540, 700, t, 16, 320, YEL, 0.7); };
export const SHOTS_T = [0, 5.4, 9.2, 18.9, 26.4, 29.8, 33.3, 40.0, DUR];
const SC = [s_die, s_three, s_charity, s_know, s_child, s_close, s_act, s_end];
export const renderFrame = (c: Ctx, t: number) => {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; SOLID = true;
  let i = SC.length - 1; for (let k = 0; k < SC.length; k++) if (t >= SHOTS_T[k] && t < SHOTS_T[k + 1]) { i = k; break; }
  const u = seg(t, SHOTS_T[i], SHOTS_T[i + 1]); const z = 1.0 + 0.07 * u + (t < 1.6 ? 0.22 * (1 - t / 1.6) : 0) + (t >= 2.6 && t < 5.4 ? 0.22 * (1 - Math.exp(-(t - 2.6) * 14)) : 0);
  c.save(); c.translate(0, -170); c.translate(W / 2, 900); c.scale(z, z); c.translate(-W / 2, -900); SC[i](c, t); c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(c.canvas, 0, H - 176, W, 2, 0, H - 168, W, 168);
  { SOLID = true; const g = c.createLinearGradient(0, 1150, 0, H); g.addColorStop(0, 'rgba(27,42,69,0)'); g.addColorStop(1, 'rgba(27,42,69,0.28)'); c.fillStyle = g; c.fillRect(0, 1150, W, H - 1150);
    for (let k = 0; k < 16; k++) { const x = hash(k * 3 + 1) * W, y = 1330 + hash(k * 5) * 520, sc = 0.7 + hash(k * 7) * 0.9, sway = Math.sin(t * 1.6 + k) * 7 * sc; ink(c, k % 3 ? '#2f8f8a' : '#1d6a72', 0.9); for (let b = -1; b <= 1; b++) { c.beginPath(); c.moveTo(x + b * 14 * sc - 9, y); c.quadraticCurveTo(x + b * 20 * sc, y - 30 * sc, x + b * 30 * sc + sway, y - 70 * sc); c.quadraticCurveTo(x + b * 16 * sc + 5, y - 28 * sc, x + b * 14 * sc + 9, y); c.fill(); } }
    for (let k = 0; k < 24; k++) { ink(c, '#b98e52', 0.75); c.beginPath(); c.ellipse(hash(k * 11) * W, 1320 + hash(k * 13) * 560, 16 + hash(k) * 24, 7 + hash(k * 2) * 8, 0, 0, 2 * PI); c.fill(); } c.globalAlpha = 1; }
  const dtc = [...SHOTS_T, 2.6].reduce((m, s) => Math.min(m, Math.abs(t - s)), 9); if (dtc < 0.1 && t > 0.2) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = (0.1 - dtc) * 5; c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(getGrain(), 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
const stars = (c: Ctx, t: number, n: number, a: number) => { for (let i = 0; i < n; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); ink(c, YEL, a * tw); c.beginPath(); c.arc(hash(i) * W, hash(i + 50) * 800, 3 + 4 * hash(i * 3), 0, 2 * PI); c.fill(); } c.globalAlpha = 1; };
