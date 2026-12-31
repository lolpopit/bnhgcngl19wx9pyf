// 2027-01-01 2D Short "360 joints, 360 charities" (Sahih Muslim 1007a). Style: risograph (adapted from 12-30): flat spot inks, multiply, halftone skies, paper grain. Canvas2D, pure function of t. UPGRADE: faceless riso puppet with secondary motion (robe lag, breathing, arm overshoot) + particle sparks/dust; no prophet/companion shown.
// Faceless anonymous figures only.

import {clamp, lerp, seg, sm, eio, hash, W, H} from './lib';
export const DUR = 45.4;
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

export const SHOTS_T = [0, 2.3, 4.5, 8.0, 12.75, 14.95, 22.95, 27.1, 30.7, 37.4, 41.5, DUR];
const wake = (c: Ctx, t: number) => { // 0-4.5 morning room with window, a sleeper sits up and stands
  const pal = PALS.dawn; skyScreen(c, pal, t, 900, 760);
  ink(c, '#f2d6a0', 1); c.fillRect(0, 880, W, H - 880); houseR(c, 220, 880, 1.4, '#e8b36a', 1); houseR(c, 880, 900, 1.2, '#e49a6a', 1); tree(c, 560, 900, 1.2, t);
  ink(c, '#8a5a34', 1); c.fillRect(160, GR - 70, 540, 70); ink(c, TEAL, 1); c.fillRect(180, GR - 120, 500, 54); ink(c, CREAM, 1); c.beginPath(); c.roundRect(190, GR - 150, 130, 54, 20); c.fill();
  const up = spring(t, 1.1, 2.1); const st = sw(2.6, 3.7, t);
  if (st < 1) person(c, lerp(640, 780, st), GR - 70 * (1 - st) + 8 * st, 1.5, t, {walk: st > 0 && st < 1 ? t * 7 : 0, lean: lerp(-1.35, 0, up), robe: BR, armL: 0.2, armR: 0.2, breathe: 3});
  else person(c, 780, GR + 8, 1.5, t, {robe: BR, armL: 0.2, armR: 0.2});
  if (t < 1.4) { c.font = '900 90px Lilita'; ink(c, NAVY, 0.7); const k = (t * 0.8) % 1; c.fillText('z', 470 + k * 30, 940 - k * 160); c.fillText('Z', 520 + k * 40, 900 - k * 170); }
  counter(c, 'CHARITIES OWED', '360', spring(t, 3.0, 3.8), 560, BR); sparks(c, 540, 560, t, 12, 200, ORANGE, 0.9 * sw(3.0, 3.6, t)); };
const book = (c: Ctx, t: number) => { // 4.5-8 coin crossed out -> heart + hadith book
  skyScreen(c, PALS.day, t, 1000, 540); hills(c, t * 8, 1180, '#b9d0c4', 120, 2); hills(c, t * 14, 1260, TEAL, 90, 5, 0.9); ground(c, 1290);
  const a = seg(t, 4.55, 5.2); const coinS = 1 - 0.1 * Math.sin(t * 3);
  c.save(); c.translate(380, 760 + Math.sin(t * 2) * 12); c.scale(coinS * (1 - 0.4 * sw(6.0, 6.6, t)), coinS); ink(c, YEL, 1); c.beginPath(); c.arc(0, 0, 130, 0, 2 * PI); c.fill(); ink(c, ORANGE, 1); c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 100, 0, 2 * PI); c.stroke(); ink(c, ORANGE, 1); c.font = '900 120px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 8); c.restore(); c.textAlign = 'start';
  const x = sw(5.3, 5.8, t); if (x > 0) { ink(c, BR, 1); c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(250, 630); c.lineTo(250 + 260 * x, 630 + 260 * x); c.stroke(); c.beginPath(); c.moveTo(510, 630); c.lineTo(510 - 260 * x, 630 + 260 * x); c.stroke(); c.lineCap = 'butt'; }
  const hk = spring(t, 6.0, 6.9); heart(c, 720, 780 - 20 * Math.sin(t * 3), 120 * hk, BR); sparks(c, 720, 760, t, 10, 150, PINK, hk);
  const bk = spring(t, 6.9, 7.6); c.save(); c.translate(540, 1050); c.scale(bk, bk); ink(c, NAVY, 1); c.beginPath(); c.roundRect(-250, -120, 500, 240, 22); c.fill(); ink(c, CREAM, 1); c.beginPath(); c.moveTo(-8, -102); c.lineTo(-232, -102); c.lineTo(-232, 100); c.lineTo(-8, 100); c.closePath(); c.fill(); c.beginPath(); c.moveTo(8, -102); c.lineTo(232, -102); c.lineTo(232, 100); c.lineTo(8, 100); c.closePath(); c.fill(); ink(c, TEAL, 0.9); for (let i = 0; i < 5; i++) { c.fillRect(-210, -70 + i * 36, 180 - (i % 2) * 40, 12); c.fillRect(28, -70 + i * 36, 180 - (i % 3) * 40, 12); } c.restore(); };
const joints = (c: Ctx, t: number) => { // 8-12.7 body with glowing joints
  skyScreen(c, PALS.night, t, 1000, 760); stars(c, t, 40, 0.8); ground(c, 1300, '#5a6a8a');
  const k = 2.35; person(c, 540, 1280, k, t, {robe: TEAL, armL: 0.5 + 0.05 * Math.sin(t * 2), armR: 0.5 + 0.05 * Math.sin(t * 2 + 1)});
  const pts: [number, number][] = [[0, -222], [-52, -178], [52, -178], [-96, -160], [96, -160], [-130, -105], [130, -105], [-20, -108], [20, -108], [-14, -60], [14, -60], [-22, -10], [22, -10], [0, -140]];
  const on = Math.floor(seg(t, 8.6, 12.0) * 14) + 1;
  pts.forEach(([jx, jy], i) => { if (i >= on) return; const px = 540 + jx * k, py = 1280 + jy * k; const pu = 0.5 + 0.5 * Math.sin(t * 5 + i); ink(c, YEL, 0.45); c.beginPath(); c.arc(px, py, 38 + 8 * pu, 0, 2 * PI); c.fill(); ink(c, ORANGE, 1); c.beginPath(); c.arc(px, py, 17, 0, 2 * PI); c.fill(); ink(c, CREAM, 1); c.beginPath(); c.arc(px, py, 7, 0, 2 * PI); c.fill(); });
  counter(c, 'JOINTS', String(Math.min(360, Math.round(360 * sw(8.1, 11.6, t)))), sw(8.0, 8.5, t), 520); };
const gridQ = (c: Ctx, t: number) => { skyScreen(c, PALS.dusk, t, 1000, 540); ground(c, 1300); const lit = 0; dotsGrid(c, 540, 820, lit, t); const q = spring(t, 13.2, 14.0); c.save(); c.translate(540, 820); c.scale(q, q); c.font = '900 460px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, NAVY, 0.9); c.fillText('?', 0, 20); c.restore(); c.textAlign = 'start'; counter(c, 'EACH ONE OWES', '1', sw(12.8, 13.3, t), 470); };
const dhikr = (c: Ctx, t: number) => { skyScreen(c, PALS.day, t, 1000, 760); hills(c, t * 6, 1130, '#b9d0c4', 130, 3); ground(c, 1280); houseR(c, 880, 1280, 1.5, '#e49a6a'); tree(c, 160, 1280, 1.3, t);
  const T = [15.0, 16.85, 18.6, 20.5, 22.0]; const labels = ['ALLAHU AKBAR', 'ALHAMDULILLAH', 'LA ILAHA ILLALLAH', 'SUBHAN ALLAH', 'FORGIVE ME']; const cols = [TEAL, ORANGE, '#3a56c8', '#4a8a3a', '#8a3a7a'];
  const raise = sw(15.0, 15.6, t); person(c, 310, 1290, 1.9, t, {robe: BR, armL: lerp(0.15, 2.4, raise) + 0.06 * Math.sin(t * 3), armR: lerp(0.15, 2.4, raise) + 0.06 * Math.sin(t * 3 + 1), bow: -0.1 * raise});
  T.forEach((a, i) => { const k = (t - a) / 0.35; const out = t > (T[i + 1] ?? 22.9) - 0.1 ? sw((T[i + 1] ?? 22.9) - 0.1, (T[i + 1] ?? 22.9) + 0.2, t) : 0; if (k > 0 && out < 1) { bubble(c, 640 + 20 * (i % 2), 640 - 8 * Math.sin(t * 3), 560, 120, Math.min(1.2, k) * (1 - out), labels[i], cols[i], 1); sparks(c, 520, 700, t + i, 8, 120, YEL, 0.9 * (1 - out)); } });
  const paid = Math.min(5, T.filter((a) => t > a + 0.35).length); counter(c, 'PAID', paid + ' / 360', sw(14.95, 15.3, t), 430, TEAL); };
const path = (c: Ctx, t: number) => { const sc = (t - 22.95) * 140; skyScreen(c, PALS.day, t, 1000, 700); hills(c, sc * 0.2, 1120, '#b9d0c4', 140, 4); hills(c, sc * 0.5, 1210, TEAL, 100, 6, 0.9); ground(c, 1270);
  for (let i = 0; i < 6; i++) tree(c, ((i * 430 - sc * 0.9) % 2600 + 2600) % 2600 - 300, 1270, 1.1 + 0.15 * (i % 2), t);
  const items = [{k: 'stone', a: 23.1}, {k: 'thorn', a: 24.35}, {k: 'bone', a: 25.55}];
  ink(c, '#e8c88a', 1); c.fillRect(0, 1270, W, 70);
  items.forEach((it, i) => { const u = seg(t, it.a, it.a + 1.0); const ix = 700 - i * 0; const toss = sw(it.a + 0.45, it.a + 1.0, t); const px = lerp(ix, ix + 360, toss), py = 1300 - Math.sin(toss * PI) * 230 + toss * 30 + (u >= 1 ? 0 : 0);
    if (t > it.a + 1.0 + 0.3 && false) return; ink(c, '#6a6a70', 1); c.save(); c.translate(px, py); c.rotate(toss * 7);
    if (it.k === 'stone') { c.beginPath(); c.ellipse(0, -20, 54, 38, 0, 0, 2 * PI); c.fill(); ink(c, '#9a9aa0', 1); c.beginPath(); c.ellipse(-14, -30, 20, 12, 0, 0, 2 * PI); c.fill(); }
    else if (it.k === 'thorn') { ink(c, '#4a7a2a', 1); c.beginPath(); c.moveTo(-60, -10); c.lineTo(60, -10); c.lineTo(60, 0); c.lineTo(-60, 0); c.fill(); for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(q * 16 - 6, -10); c.lineTo(q * 16, -44); c.lineTo(q * 16 + 6, -10); c.fill(); } }
    else { ink(c, CREAM, 1); c.beginPath(); c.roundRect(-64, -24, 128, 20, 10); c.fill(); c.beginPath(); c.arc(-64, -26, 20, 0, 2 * PI); c.arc(-64, -6, 20, 0, 2 * PI); c.arc(64, -26, 20, 0, 2 * PI); c.arc(64, -6, 20, 0, 2 * PI); c.fill(); }
    c.restore(); if (toss > 0.9) sparks(c, px, py - 40, t + i, 6, 80, YEL, 0.9 * (1 - (toss - 0.9) * 10 > 0 ? 1 : 0)); });
  const idx = t < 24.35 ? 0 : t < 25.55 ? 1 : 2; const base = items[idx].a; const bend = Math.sin(clamp(seg(t, base + 0.1, base + 0.6)) * PI) * 1 + 0;
  person(c, 420, 1290, 1.9, t, {robe: BR, walk: 0, lean: 0.55 * (idx === 0 ? 0 : 0) + 0.35 * bend, armL: 0.2 + 1.2 * bend, armR: 0.2 + 1.5 * bend, bow: 0.3 * bend});
  counter(c, 'PAID', (5 + Math.min(3, Math.floor(seg(t, 23.5, 26.5) * 3 + 0.01))) + ' / 360', 1, 430, TEAL); };
const talk = (c: Ctx, t: number) => { skyScreen(c, PALS.dusk, t, 1000, 540); hills(c, t * 5, 1150, '#b9d0c4', 130, 8); ground(c, 1280); houseR(c, 900, 1280, 1.4, '#e8b36a'); tree(c, 120, 1280, 1.2, t);
  person(c, 330, 1290, 1.9, t, {robe: BR, armL: 0.3, armR: lerp(0.2, 1.8, sw(27.3, 27.8, t)) + 0.1 * Math.sin(t * 5)}); person(c, 690, 1290, 1.9, t, {robe: '#3a56c8', cap: ORANGE, armL: 0.15, armR: 0.15, bow: 0.12 * Math.sin(t * 2.4)});
  const g = (t - 27.35) / 0.35; if (g > 0 && t < 28.95) { bubble(c, 330, 700, 420, 120, Math.min(1.2, g), 'DO GOOD', '#4a8a3a', -1); heart(c, 330, 560, 40 * sw(27.9, 28.4, t), BR); }
  const s = (t - 29.0) / 0.35; if (s > 0) { c.save(); c.translate(690, 700); const k = Math.min(1.15, s); c.scale(k, k); ink(c, NAVY, 1); c.beginPath(); c.arc(0, 0, 150, 0, 2 * PI); c.fill(); ink(c, BR, 1); c.beginPath(); c.arc(0, 0, 134, 0, 2 * PI); c.fill(); ink(c, CREAM, 1); c.beginPath(); c.arc(0, 0, 96, 0, 2 * PI); c.fill(); ink(c, BR, 1); c.lineWidth = 26; c.beginPath(); c.moveTo(-68, 68); c.lineTo(68, -68); c.stroke(); c.restore(); bubble(c, 690, 520, 420, 100, Math.min(1.1, s), 'STOP WRONG', BR, 1); }
  counter(c, 'PAID', (8 + (t > 29.0 ? 1 : 0) + (t > 28.0 ? 1 : 0)) + ' / 360', 1, 430, TEAL); };
const fire = (c: Ctx, t: number) => { const sc = (t - 30.7) * 330; skyScreen(c, PALS.dusk, t, 1000, 700 + (t - 30.7) * 10); hills(c, sc * 0.15, 1120, '#b9d0c4', 140, 9); hills(c, sc * 0.45, 1210, TEAL, 100, 11, 0.9); ground(c, 1280); ink(c, '#e8c88a', 1); c.fillRect(0, 1280, W, 60);
  for (let i = 0; i < 5; i++) tree(c, ((i * 520 - sc * 0.85) % 2600 + 2600) % 2600 - 400, 1280, 1.2, t);
  // fire band recedes to the left as he walks away
  const fx = lerp(120, -420, sw(30.9, 36.5, t)); ink(c, BR, 0.9); c.beginPath(); c.rect(-700 + fx, 1000, 760, 440); c.fill(); for (let i = 0; i < 7; i++) flame(c, fx - 230 + i * 78, 1290, 1.7 + 0.3 * (i % 2), t, i);
  sparks(c, fx + 20, 1100, t, 16, 220, ORANGE, 0.9);
  person(c, 640, 1292, 2.0, t, {robe: BR, walk: t * 9.5, armL: 0.2, armR: 0.2, lag: 0.7});
  const trail = Math.floor(seg(t, 31.0, 36.0) * 40); for (let i = 0; i < trail; i++) { const k = (t * 0.9 + i * 0.13) % 1; ink(c, YEL, 0.8 * (1 - k)); c.beginPath(); c.arc(640 - 60 - k * 360, 1220 - 40 * Math.sin(i), 6 + 6 * hash(i), 0, 2 * PI); c.fill(); }
  const paid = Math.round(10 + 350 * sw(31.2, 36.3, t)); counter(c, 'PAID', Math.min(360, paid) + ' / 360', 1, 430, t > 36.3 ? '#4a8a3a' : TEAL); };
const total = (c: Ctx, t: number) => { skyScreen(c, PALS.dawn, t, 1000, 540); rays(c, 540, 820, 1500, 16, YEL, 0.28, t, 0.04); ground(c, 1300); dotsGrid(c, 540, 820, 360, t, 27, 24, 15, 1);
  const k = spring(t, 37.45, 38.3); c.save(); c.translate(540, 820); c.scale(k, k); ink(c, NAVY, 0.92); c.beginPath(); c.roundRect(-300, -170, 600, 340, 60); c.fill(); c.font = '900 270px Lilita'; c.textAlign = 'center'; c.textBaseline = 'middle'; ink(c, YEL, 1); c.fillText('360', 0, 10); c.restore(); c.textAlign = 'start';
  const ck = sw(39.0, 41.2, t); c.save(); c.translate(540, 1150); ink(c, NAVY, 1); c.beginPath(); c.arc(0, 0, 130, 0, 2 * PI); c.fill(); ink(c, CREAM, 1); c.beginPath(); c.arc(0, 0, 112, 0, 2 * PI); c.fill(); ink(c, NAVY, 1); c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(ck * 6) * 90, -Math.cos(ck * 6) * 90); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(ck * 0.5) * 60, -Math.cos(ck * 0.5) * 60); c.stroke(); c.restore(); c.lineCap = 'butt'; sparks(c, 540, 820, t, 16, 360, YEL, 0.8); };
const end = (c: Ctx, t: number) => { skyScreen(c, PALS.dawn, t, 1000, 540); hills(c, t * 6, 1130, '#b9d0c4', 130, 3); hills(c, t * 10, 1230, TEAL, 90, 5, 0.9); ground(c, 1300); tree(c, 160, 1300, 1.3, t); tree(c, 920, 1300, 1.2, t); person(c, 540, 1310, 1.9, t, {robe: BR, armL: 0.2, armR: 0.2}); sparks(c, 540, 900, t, 14, 300, YEL, 0.7); };
const SC = [wake, wake, book, joints, gridQ, dhikr, path, talk, fire, total, end];
export const renderFrame = (c: Ctx, t: number) => {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; SOLID = true;
  let i = SC.length - 1; for (let k = 0; k < SC.length; k++) if (t >= SHOTS_T[k] && t < SHOTS_T[k + 1]) { i = k; break; }
  const u = seg(t, SHOTS_T[i], SHOTS_T[i + 1]); const z = (i === 1 ? 1.38 : 1.0) + 0.06 * u; // slow push on every shot; shot 1 = punch-in cut at 2.3 s (first cut <= 3.4 s)
  c.save(); c.translate(i === 1 ? 700 : W / 2, i === 1 ? 980 : 800); c.scale(z, z); c.translate(i === 1 ? -700 : -W / 2, i === 1 ? -1050 : -800); SC[i](c, t); c.restore();
  // misregistered flash at cuts
  const dtc = SHOTS_T.reduce((m, s) => Math.min(m, Math.abs(t - s)), 9); if (dtc < 0.1 && t > 0.2) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = (0.1 - dtc) * 5; c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(getGrain(), 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
const stars = (c: Ctx, t: number, n: number, a: number) => { for (let i = 0; i < n; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); ink(c, YEL, a * tw); c.beginPath(); c.arc(hash(i) * W, hash(i + 50) * 800, 3 + 4 * hash(i * 3), 0, 2 * PI); c.fill(); } c.globalAlpha = 1; };
