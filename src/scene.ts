// 2026-12-24 ANTS Short "One ant bit a prophet" (Sahih al-Bukhari 3319, 3019; Sahih Muslim 2241). FORMAT: guess-the-ending.
// Look: lemo-opuscar/stained-glass adapted. Everything is cut glass: jittered-lattice glass cells with dark lead came lines,
// jewel colours lit from behind, bloom, glass mottle. The prophet is NEVER shown (only his bags, a cloak and a torch tip from above);
// the story is told at the ants' scale: an underground nation of lit chambers, a fire that runs down the tunnels, then the reveal.
import {W, H, clamp, lerp, seg, sm, eio, eout, hash, nz} from './lib';

export const DUR = 56.6;
type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;
const LEAD = '#120c18';
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
let S: {p: HTMLCanvasElement; mot: HTMLCanvasElement; bl: HTMLCanvasElement} | null = null;
const scratch = () => { if (S) return S; const mot = mk(); const t = mot.getContext('2d')!; const img = t.createImageData(W, H); const d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = nz('g', x / 160, y / 160) * 26 + nz('h', x / 40, y / 55) * 14 + (hash(x * 0.37 + y * 11.9) - 0.5) * 12; const v = 200 + n; d[i] = v; d[i + 1] = v - 4; d[i + 2] = v - 8; d[i + 3] = 255; }
  t.putImageData(img, 0, 0); const bl = mk(); bl.width = W / 4; bl.height = H / 4; S = {p: mk(), mot, bl}; return S; };
const AX = 540, AY = 700;
let CAM = {z: 1, x: 540, y: 700};
const setCam = (z: number, x: number, y: number) => { CAM = {z, x, y}; };
const cam = (c: Ctx, par = 1) => { const z = 1 + (CAM.z - 1) * par; const cx = CAM.x * par + (1 - par) * 540, cy = CAM.y * par + (1 - par) * 700; c.setTransform(z, 0, 0, z, AX - cx * z, AY - cy * z); };
// lead-came print: draw colour glass on a scratch canvas, stamp a dark 4-way outline
const came = (c: Ctx, draw: (p: Ctx) => void, o: {par?: number; line?: number} = {}) => {
  const {p} = scratch(); const pc = p.getContext('2d')!; pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, W, H); cam(pc, o.par ?? 1); draw(pc);
  c.setTransform(1, 0, 0, 1, 0, 0); const lw = (o.line ?? 3.2) * Math.max(0.9, 1 + (CAM.z - 1) * (o.par ?? 1) * 0.8);
  c.save(); c.filter = `drop-shadow(${lw}px 0 0 ${LEAD}) drop-shadow(-${lw}px 0 0 ${LEAD}) drop-shadow(0 ${lw}px 0 ${LEAD}) drop-shadow(0 -${lw}px 0 ${LEAD})`; c.drawImage(p, 0, 0); c.restore(); };
const flat = (c: Ctx, draw: (p: Ctx) => void, par = 1) => { c.save(); cam(c, par); draw(c); c.restore(); };
const add = (c: Ctx, draw: (p: Ctx) => void, par = 1, a = 1) => { c.save(); cam(c, par); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; draw(c); c.restore(); };
const rgb = (r: number, g: number, b: number) => `rgb(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))})`;
// ---------- glass cell field ----------
type Cell = {p: [number, number][]; cx: number; cy: number; h: number};
const CS = 104;
const CELLS: Cell[] = (() => { const out: Cell[] = []; const J = (i: number, j: number, k: number) => (hash(i * 13.7 + j * 71.3 + k * 5.1) - 0.5) * CS * 0.6;
  const pt = (i: number, j: number): [number, number] => [i * CS + J(i, j, 1), j * CS + J(i, j, 2)];
  for (let j = -30; j < 30; j++) for (let i = -4; i < 14; i++) { const a = pt(i, j), b = pt(i + 1, j), c2 = pt(i + 1, j + 1), d = pt(i, j + 1);
    const cx = (a[0] + b[0] + c2[0] + d[0]) / 4, cy = (a[1] + b[1] + c2[1] + d[1]) / 4;
    if (hash(i * 3.1 + j * 7.7) < 0.5) out.push({p: [a, b, c2], cx: (a[0] + b[0] + c2[0]) / 3, cy: (a[1] + b[1] + c2[1]) / 3, h: hash(i + j * 17.3)}), out.push({p: [a, c2, d], cx: (a[0] + c2[0] + d[0]) / 3, cy: (a[1] + c2[1] + d[1]) / 3, h: hash(i * 2.2 + j * 9.1)});
    else out.push({p: [a, b, d], cx: (a[0] + b[0] + d[0]) / 3, cy: (a[1] + b[1] + d[1]) / 3, h: hash(i * 1.3 + j * 5.7)}), out.push({p: [b, c2, d], cx: (b[0] + c2[0] + d[0]) / 3, cy: (b[1] + c2[1] + d[1]) / 3, h: hash(i * 4.4 + j * 2.9)});
    void cx; void cy; }
  return out; })();
// colour function per cell: palette by depth; light = additive brightness from glow points
type Glow = {x: number; y: number; r: number; k: number};
const earthCol = (cl: Cell, t: number, glows: Glow[], dark = 0) => {
  const base = cl.cy < 0 ? null : [[84, 40, 28], [112, 58, 30], [70, 34, 40], [96, 50, 22], [58, 40, 52], [124, 70, 34]][Math.floor(cl.h * 6) % 6];
  let L = 0; for (const g of glows) { const d = Math.hypot(cl.cx - g.x, cl.cy - g.y); L += g.k * Math.max(0, 1 - d / g.r) ** 1.5; }
  const b = base!; const dk = 1 - dark;
  return rgb((b[0] + 70 * L + 255 * L * L * 0.4) * dk, (b[1] + 38 * L + 120 * L * L * 0.3) * dk, (b[2] + 12 * L) * dk); };
const skyCol = (cl: Cell, top: number[], mid: number[], bot: number[]) => { const u = clamp((cl.cy + 1500) / 1550); const m = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k)); const c1 = u < 0.5 ? m(top, mid, u * 2) : m(mid, bot, (u - 0.5) * 2); const v = 0.88 + cl.h * 0.24; return rgb(c1[0] * v, c1[1] * v, c1[2] * v); };
const glassField = (c: Ctx, colf: (cl: Cell) => string | null, y0 = -9999, y1 = 9999, par = 1) => { c.save(); cam(c, par); c.lineJoin = 'round'; c.lineWidth = 4.2; c.strokeStyle = LEAD;
  for (const cl of CELLS) { if (cl.cy < y0 || cl.cy > y1) continue; const col = colf(cl); if (!col) continue; c.fillStyle = col; c.beginPath(); c.moveTo(cl.p[0][0], cl.p[0][1]); for (let i = 1; i < cl.p.length; i++) c.lineTo(cl.p[i][0], cl.p[i][1]); c.closePath(); c.fill(); c.stroke(); } c.restore(); };
// ---------- the nest ----------
const TUN: [number, number][] = [[700, -10], [700, 150], [650, 290], [600, 420], [545, 555], [620, 690], [760, 770], [705, 900], [565, 985], [470, 1100]];
const SIDE: [number, number][] = [[600, 420], [470, 400], [380, 450], [310, 540]];
const CH = [{x: 600, y: 420, rx: 120, ry: 78, n: 'nursery'}, {x: 770, y: 775, rx: 130, ry: 82, n: 'granary'}, {x: 460, y: 1105, rx: 170, ry: 105, n: 'queen'}, {x: 300, y: 545, rx: 90, ry: 60, n: 'side'}];
const cum = (P: [number, number][]) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };
const TL = cum(TUN); const TOT = TL[TL.length - 1];
const along = (d: number): [number, number, number] => { d = clamp(d, 0, TOT); for (let i = 1; i < TUN.length; i++) if (d <= TL[i]) { const u = (d - TL[i - 1]) / (TL[i] - TL[i - 1]); const a = TUN[i - 1], b = TUN[i]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]; } const l = TUN[TUN.length - 1]; return [l[0], l[1], 0]; };
const poly = (c: Ctx, P: [number, number][], w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.stroke(); };
// fire progress P (0..1) along the main tunnel; chambers ignite when the front passes
const burnAt = (P: number, d: number) => (P * TOT > d ? 1 : 0);
const cavity = (c: Ctx, t: number, P: number, soot: number) => {
  const warm = (x: number) => x; void warm;
  // tunnels: lead outline, amber interior, brighter core (glass lit from inside)
  c.save(); cam(c); poly(c, TUN, 78, LEAD); poly(c, SIDE, 66, LEAD); poly(c, TUN, 66, soot > 0.5 ? '#3a1d14' : '#c27a2e'); poly(c, SIDE, 54, soot > 0.5 ? '#3a1d14' : '#c27a2e'); poly(c, TUN, 34, soot > 0.5 ? '#552414' : '#f0b34a'); poly(c, SIDE, 26, soot > 0.5 ? '#552414' : '#f0b34a');
  for (const h of CH) { const burnt = P > 0 && P * TOT > (h.n === 'nursery' ? TL[3] : h.n === 'granary' ? TL[6] : h.n === 'queen' ? TL[9] : TL[3] + 60);
    c.fillStyle = LEAD; c.beginPath(); c.ellipse(h.x, h.y, h.rx + 9, h.ry + 9, 0, 0, 2 * PI); c.fill();
    // radial glass wedges
    const N = 10; for (let k = 0; k < N; k++) { const a0 = (k / N) * 2 * PI, a1 = ((k + 1) / N) * 2 * PI; const hh = hash(h.x + k * 3.1); c.fillStyle = burnt ? rgb(70 + hh * 50, 28 + hh * 20, 20) : rgb(206 + hh * 40, 128 + hh * 50, 40 + hh * 30);
      c.beginPath(); c.moveTo(h.x, h.y); c.ellipse(h.x, h.y, h.rx, h.ry, 0, a0, a1); c.closePath(); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 3.4; c.stroke(); }
    c.fillStyle = burnt ? '#2a1410' : '#ffd779'; c.beginPath(); c.ellipse(h.x, h.y, h.rx * 0.38, h.ry * 0.38, 0, 0, 2 * PI); c.fill(); c.stroke(); }
  // chamber life: larvae in the nursery, seed piles in the granary, the queen below
  for (const h of CH) { const burnt = P > 0 && P * TOT > (h.n === 'nursery' ? TL[3] : h.n === 'granary' ? TL[6] : h.n === 'queen' ? TL[9] : TL[3] + 60); const cs = burnt ? 0.25 : 1;
    if (h.n === 'nursery' || h.n === 'side') for (let i = 0; i < 9; i++) { const x = h.x - h.rx * 0.55 + (i % 5) * h.rx * 0.27, y = h.y + (Math.floor(i / 5) - 0.3) * 30 + Math.sin(t * 1.3 + i) * 2; c.fillStyle = burnt ? '#3a2a24' : `rgb(${240 * cs},${230 * cs},${200 * cs})`; c.beginPath(); c.ellipse(x, y, 17, 10 + Math.sin(t * 1.3 + i) * 1.2, 0.3 * (i % 3 - 1), 0, 2 * PI); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 2.6; c.stroke(); }
    if (h.n === 'granary') for (let i = 0; i < 16; i++) { const x = h.x - h.rx * 0.6 + (i % 8) * h.rx * 0.17, y = h.y + 8 + Math.floor(i / 8) * 22 - (i % 3) * 5; c.fillStyle = burnt ? '#2a1a14' : ['#c9a13a', '#6aa04a', '#d9622a'][i % 3]; c.beginPath(); c.ellipse(x, y, 13, 8, 0.4, 0, 2 * PI); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 2.4; c.stroke(); }
    if (h.n === 'queen') { c.save(); c.translate(h.x, h.y + 6); c.scale(1.7, 1.7); antBody(c, {ph: t * 0.8, alarm: burnt ? 1 : 0, mand: 0.1, wob: 12}); c.restore(); } }
  c.restore(); };
const flame = (c: Ctx, x: number, y: number, s: number, t: number, sd: number, up = 1) => { const sw = Math.sin(t * 9 + sd * 7) * 0.18, fl = 0.85 + 0.25 * Math.sin(t * 13 + sd * 3);
  const layer = (k: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 30 * s * k, y); c.bezierCurveTo(x - 40 * s * k, y - 40 * s * k * fl * up, x - 10 * s * k + sw * 50 * s, y - 60 * s * k * fl * up, x + sw * 70 * s * k, y - 120 * s * k * fl * up); c.bezierCurveTo(x + 20 * s * k + sw * 30 * s, y - 60 * s * k * fl * up, x + 44 * s * k, y - 40 * s * k * fl * up, x + 30 * s * k, y); c.closePath(); c.fill(); };
  layer(1, '#c8201a'); layer(0.74, '#ff6a14'); layer(0.46, '#ffc13a'); layer(0.2, '#fff2b0'); };
const fireOn = (c: Ctx, t: number, P: number) => { if (P <= 0) return; const front = P * TOT; c.save(); cam(c); c.lineJoin = 'round';
  for (let i = 0; i < 26; i++) { const d = front - i * 24; if (d < 0) break; const [x, y] = along(d); const fade = i > 14 ? Math.max(0, 1 - (i - 14) / 12) : 1; if (fade <= 0) continue; flame(c, x + Math.sin(i * 2.1 + t * 3) * 10, y + 30, 1.0 * fade + 0.2, t, i); }
  for (const h of CH) { const idx = h.n === 'nursery' ? 3 : h.n === 'granary' ? 6 : h.n === 'queen' ? 9 : 3; const d0 = TL[idx] + (h.n === 'side' ? 70 : 0); if (front > d0) { const k = clamp((front - d0) / 160); for (let j = 0; j < 5; j++) flame(c, h.x + (j - 2) * h.rx * 0.38, h.y + h.ry * 0.55 - (j % 2) * 20, (0.85 + 0.2 * (j % 3)) * k, t, j + h.x); } }
  c.restore(); };
// ---------- ants ----------
const antBody = (c: Ctx, o: {ph: number; alarm?: number; mand?: number; carry?: string; wob?: number}) => {
  const {ph, alarm = 0, mand = 0.3} = o; const hue = '#8a2c1c', hi = '#d9532a';
  // legs (tripod gait)
  c.lineCap = 'round'; c.lineJoin = 'round';
  const hips = [14, 3, -8]; const rest = [[26, 30], [4, 34], [-24, 30]];
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const p = ph + (((i + (sd > 0 ? 1 : 0)) % 2) * PI); const sw = Math.sin(p), lift = Math.max(0, Math.cos(p));
    const hx = hips[i], hy = sd * 7; const fx = hx + rest[i][0] * 0.5 + sw * 11, fy = sd * (rest[i][1] + lift * -6);
    const kx = hx + (fx - hx) * 0.45 + (i === 0 ? 8 : i === 2 ? -8 : 0), ky = sd * (22 + lift * 12);
    c.strokeStyle = LEAD; c.lineWidth = 8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
    c.strokeStyle = hue; c.lineWidth = 3.8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke(); }
  // antennae
  for (const sd of [-1, 1]) { const w = Math.sin(ph * 0.7 + sd) * 0.35 + alarm * Math.sin(ph * 2 + sd) * 0.5; c.strokeStyle = LEAD; c.lineWidth = 6.4; c.beginPath(); c.moveTo(40, sd * 5); c.quadraticCurveTo(58, sd * (14 + w * 10), 74 + w * 6, sd * (30 + w * 18)); c.stroke(); c.strokeStyle = hue; c.lineWidth = 3; c.stroke(); }
  // mandibles
  for (const sd of [-1, 1]) { c.strokeStyle = LEAD; c.lineWidth = 7; c.beginPath(); c.moveTo(48, sd * 6); c.quadraticCurveTo(62, sd * (10 + mand * 14), 66, sd * (2 + mand * 6)); c.stroke(); c.strokeStyle = '#f2b24a'; c.lineWidth = 3; c.stroke(); }
  // abdomen, thorax, head
  const ell = (x: number, y: number, rx: number, ry: number, col: string) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 2 * PI); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 3; c.stroke(); };
  ell(-34, 0, 29, 19 + (o.wob ?? 0), hue); ell(-38, -5, 14, 7, hi); ell(6, 0, 20, 12, '#a53a22'); ell(10, -4, 10, 4.5, hi); ell(34, 0, 15, 13, '#7a2416'); ell(38, -4, 6, 4, '#f2b24a');
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(41, -6, 2.4, 0, 2 * PI); c.fill(); c.beginPath(); c.arc(41, 6, 2.4, 0, 2 * PI); c.fill();
  if (o.carry) { c.fillStyle = o.carry; c.strokeStyle = LEAD; c.lineWidth = 3; c.beginPath(); c.ellipse(64, 0, 15, 9, 0, 0, 2 * PI); c.fill(); c.stroke(); } };
const ant = (c: Ctx, x: number, y: number, s: number, ang: number, o: {ph: number; alarm?: number; mand?: number; carry?: string; wob?: number}) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); antBody(c, o); c.restore(); };
// a column of ants walking along a polyline, each with its own phase; speed in px/s
const trail = (c: Ctx, P: [number, number][], t: number, n: number, sp: number, s: number, o: {carry?: boolean; alarm?: number; rev?: boolean; seedc?: number} = {}) => { const L = cum(P), T = L[L.length - 1];
  for (let i = 0; i < n; i++) { let d = ((t * sp + i * (T / n)) % T + T) % T; if (o.rev) d = T - d; let k = 1; while (k < L.length - 1 && L[k] < d) k++; const u = (d - L[k - 1]) / (L[k] - L[k - 1]); const a = P[k - 1], b = P[k]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (o.rev ? PI : 0);
    const cols = ['#e8b64a', '#c4452a', '#7bb36a', '#e8b64a']; ant(c, lerp(a[0], b[0], u), lerp(a[1], b[1], u), s, ang, {ph: d / 9 + i * 1.7, alarm: o.alarm ?? 0, carry: o.carry && i % 2 === 0 ? cols[i % 4] : undefined, mand: 0.2 + 0.2 * Math.sin(t * 3 + i)}); } };
// ---------- surface ----------
const SKY = {day: [[34, 74, 150], [236, 150, 70], [255, 214, 120]], dusk: [[30, 28, 84], [196, 70, 70], [255, 160, 70]], night: [[8, 8, 30], [30, 24, 70], [80, 50, 90]], dawn: [[120, 150, 210], [252, 196, 150], [255, 214, 140]]};
const sunRays = (c: Ctx, t: number, x: number, y: number, a: number, col: string) => { c.save(); cam(c, 0.4); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const ang = -PI / 2 + (i - 4) * 0.2 + Math.sin(t * 0.3 + i) * 0.02; const g = c.createLinearGradient(x, y, x + Math.cos(ang) * 1300, y + Math.sin(ang) * 1300); g.addColorStop(0, col.replace('A', String(a))); g.addColorStop(1, col.replace('A', '0')); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang - 0.045) * 1300, y + Math.sin(ang - 0.045) * 1300); c.lineTo(x + Math.cos(ang + 0.045) * 1300, y + Math.sin(ang + 0.045) * 1300); c.closePath(); c.fill(); } c.restore(); };
const tree = (c: Ctx, t: number, lightK = 1) => { const x = 330;
  // trunk glass strips + roots
  c.fillStyle = '#6a3a1e'; c.beginPath(); c.moveTo(x - 50, 0); c.bezierCurveTo(x - 46, -220, x - 34, -400, x - 24, -640); c.lineTo(x + 30, -640); c.bezierCurveTo(x + 36, -400, x + 52, -220, x + 66, 0); c.closePath(); c.fill();
  c.fillStyle = '#8a5028'; c.beginPath(); c.moveTo(x - 6, 0); c.bezierCurveTo(x - 4, -220, x + 2, -400, x + 4, -640); c.lineTo(x + 30, -640); c.bezierCurveTo(x + 36, -400, x + 52, -220, x + 66, 0); c.closePath(); c.fill();
  for (const [a, b, w] of [[-50, -140, 40], [66, 150, 38]]) { c.fillStyle = '#6a3a1e'; c.beginPath(); c.moveTo(x + a, 0); c.quadraticCurveTo(x + a + (b > 0 ? 20 : -20), 40, x + b, 90); c.lineTo(x + b + (b > 0 ? -16 : 16), 110); c.quadraticCurveTo(x + a + (b > 0 ? -4 : 4), 50, x + a + (b > 0 ? w : -w), 0); c.closePath(); c.fill(); }
  // crown: many lens-shaped leaves in jewel greens
  for (let i = 0; i < 70; i++) { const a = hash(i * 1.7) * 2 * PI, r = 60 + hash(i * 2.9) * 300; const lx = x + 10 + Math.cos(a) * r * 1.15, ly = -700 + Math.sin(a) * r * 0.62; const sw = Math.sin(t * 1.1 + i) * 5;
    const g = hash(i * 5.3); c.fillStyle = rgb(30 + g * 70, 120 + g * 90 + lightK * 20, 70 + g * 40); c.save(); c.translate(lx + sw, ly); c.rotate(a + 0.6 * Math.sin(t * 0.8 + i)); c.beginPath(); c.moveTo(-54, 0); c.quadraticCurveTo(0, -30, 54, 0); c.quadraticCurveTo(0, 30, -54, 0); c.fill(); c.restore(); } };
const bagsProp = (c: Ctx, x: number, y: number, rot = 0, s = 1) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const bag = (bx: number, col: string, col2: string) => { c.fillStyle = col; c.beginPath(); c.roundRect(bx, -92, 120, 92, 22); c.fill(); c.fillStyle = col2; for (let i = 0; i < 4; i++) c.fillRect(bx + 8 + i * 28, -88, 12, 84); c.fillStyle = '#e8b64a'; c.beginPath(); c.arc(bx + 60, -60, 9, 0, 2 * PI); c.fill(); };
  bag(-130, '#a02a2a', '#3a1d5a'); bag(10, '#1f7a7a', '#d9a23a');
  c.fillStyle = '#4a2a1a'; c.beginPath(); c.roundRect(-20, -112, 50, 40, 12); c.fill(); // strap saddle
  c.fillStyle = '#c9a15a'; c.beginPath(); c.roundRect(-70, -150, 150, 46, 22); c.fill(); c.fillStyle = '#a2292a'; for (let i = 0; i < 5; i++) c.fillRect(-56 + i * 28, -146, 10, 38); // rolled mat
  c.restore(); };
const cloak = (c: Ctx, x: number, y: number, t: number) => { c.fillStyle = '#2f5aa8'; c.beginPath(); c.moveTo(x - 220, y); c.bezierCurveTo(x - 190, y - 40 + Math.sin(t) * 2, x - 60, y - 54, x + 20, y - 36); c.bezierCurveTo(x + 120, y - 30, x + 190, y - 16, x + 250, y); c.closePath(); c.fill();
  c.fillStyle = '#e8b64a'; c.beginPath(); c.moveTo(x - 220, y); c.lineTo(x + 250, y); c.lineTo(x + 250, y - 10); c.lineTo(x - 220, y - 10); c.closePath(); c.fill(); };
const grassTufts = (c: Ctx, t: number) => { for (let i = 0; i < 70; i++) { const x = -300 + i * 24 + hash(i) * 12, h = 40 + hash(i * 2.3) * 60, sw = Math.sin(t * 1.6 + i) * 10; c.fillStyle = rgb(40 + hash(i * 3.1) * 60, 130 + hash(i * 1.1) * 70, 60); c.beginPath(); c.moveTo(x - 8, 6); c.quadraticCurveTo(x - 2 + sw * 0.4, -h * 0.6, x + sw, -h); c.quadraticCurveTo(x + 6 + sw * 0.4, -h * 0.5, x + 10, 6); c.fill(); } };
const surface = (c: Ctx, t: number, sky: number[][], glows: Glow[], withBags = true, lightK = 1) => {
  glassField(c, (cl) => cl.cy < 420 ? skyCol(cl, sky[0], sky[1], sky[2]) : null, -9999, 420, 0.6);
  flat(c, (p) => { const g = p.createRadialGradient(820, -700, 10, 820, -700, 260); g.addColorStop(0, '#fff6c0'); g.addColorStop(1, 'rgba(255,200,80,0)'); p.fillStyle = g; p.fillRect(400, -1100, 900, 800); p.fillStyle = '#fff0a8'; p.strokeStyle = LEAD; p.lineWidth = 5; p.beginPath(); p.arc(820, -700, 82, 0, 2 * PI); p.fill(); p.stroke(); }, 0.7);
  came(c, (p) => { p.fillStyle = '#2a5a6a'; p.beginPath(); p.moveTo(-600, 600); p.lineTo(-600, -120); for (let x = -600; x <= 1600; x += 100) p.lineTo(x, -190 - 120 * Math.abs(Math.sin(x / 260 + 1)) - 40 * Math.sin(x / 90)); p.lineTo(1600, 600); p.fill(); for (let i = 0; i < 14; i++) { p.fillStyle = 'rgba(255,255,255,0.12)'; const x = -500 + i * 150; p.beginPath(); p.moveTo(x, -220); p.lineTo(x + 70, -380 - hash(i) * 80); p.lineTo(x + 130, -220); p.fill(); } }, {par: 0.78});
  came(c, (p) => { p.fillStyle = '#3d7a4c'; p.beginPath(); p.moveTo(-600, 600); p.lineTo(-600, -40); for (let x = -600; x <= 1600; x += 80) p.lineTo(x, -110 - 70 * Math.abs(Math.sin(x / 190 + 3)) - 25 * Math.sin(x / 70)); p.lineTo(1600, 600); p.fill(); }, {par: 0.9});
  came(c, (p) => { p.save(); p.translate(330, 0); p.scale(1.35, 1.35); p.translate(-330, 0); tree(p, t, lightK); p.restore(); });
  void withBags;
  glassField(c, (cl) => cl.cy >= -14 && cl.cy < 36 ? rgb(50 + cl.h * 50, 130 + cl.h * 60, 60) : cl.cy >= 36 ? earthCol(cl, t, glows) : null, -14, 9999);
  came(c, (p) => grassTufts(p, t)); };
const flowers = (c: Ctx, t: number) => { for (let i = 0; i < 16; i++) { const x = -200 + i * 90 + hash(i) * 40, h = 60 + hash(i * 2.1) * 60, sw = Math.sin(t * 1.5 + i) * 8; c.strokeStyle = '#2f7a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + sw * 0.5, -h * 0.5, x + sw, -h); c.stroke();
    const pc = ['#e8584a', '#f2b83a', '#c46ad8', '#f08ab0'][i % 4]; for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI + t * 0.3; c.fillStyle = pc; c.beginPath(); c.ellipse(x + sw + Math.cos(a) * 15, -h + Math.sin(a) * 15, 13, 8, a, 0, 2 * PI); c.fill(); } c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x + sw, -h, 8, 0, 2 * PI); c.fill(); } };
const sparkles = (c: Ctx, t: number, n = 40) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const x = (hash(i * 3.3) * 1200 + Math.sin(t * 0.7 + i) * 50) % 1080, y = ((hash(i * 5.1) * 1900 - t * (20 + hash(i) * 30)) % 1900 + 1900) % 1900, r = 3 + hash(i * 9) * 6; const g = c.createRadialGradient(x, y, 0, x, y, r * 4); g.addColorStop(0, `rgba(255,235,170,${0.5 + 0.4 * Math.sin(t * 3 + i)})`); g.addColorStop(1, 'rgba(255,200,100,0)'); c.fillStyle = g; c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); } c.restore(); };
const arch = (c: Ctx, cx: number, top: number, bot: number, w: number) => { c.beginPath(); c.moveTo(cx - w, bot); c.lineTo(cx - w, top + w * 1.1); c.quadraticCurveTo(cx - w, top + w * 0.25, cx, top); c.quadraticCurveTo(cx + w, top + w * 0.25, cx + w, top + w * 1.1); c.lineTo(cx + w, bot); c.closePath(); };
// ---------- shot scenes ----------
type Shot = {a: number; b: number; draw: (c: Ctx, t: number, u: number) => void};
const NF = (t: number) => 0.9 + 0.1 * Math.sin(t * 11) + 0.06 * Math.sin(t * 17.3);
const nestBG = (c: Ctx, t: number, P: number, glows: Glow[], dark = 0, soot = 0) => { glassField(c, (cl) => cl.cy > 0 ? earthCol(cl, t, glows, dark) : null, 0, 9999); cavity(c, t, P, soot); };
const glowsFire = (t: number, P: number): Glow[] => { const out: Glow[] = []; if (P > 0) { const [x, y] = along(P * TOT); out.push({x, y, r: 360 * NF(t), k: 1.1}); for (const h of CH) if (P * TOT > TL[3]) out.push({x: h.x, y: h.y, r: 220, k: 0.35}); } return out; };
const quiet: Glow[] = [{x: 600, y: 420, r: 300, k: 0.5}, {x: 770, y: 775, r: 300, k: 0.5}, {x: 460, y: 1105, r: 340, k: 0.6}];
const fleeing = (c: Ctx, t: number, P: number, n = 14, s = 0.8) => { c.save(); cam(c); const front = P * TOT;
  for (let i = 0; i < n; i++) { const base = (hash(i * 3.7) * (TOT - 80)); const run = base < front + 200 ? 1 : 0; const d = clamp(base - (run ? (t * 120 + i * 40) % 600 * 0 : 0) - (run ? clamp((front + 160 - base) / 300) * 140 : 0) ); const [x, y, ang] = along(d); ant(c, x, y, s * 1.35 * (0.8 + hash(i) * 0.3), ang + (run ? PI : 0) * 0 + PI * (run ? 1 : 0), {ph: t * (run ? 16 : 9) + i, alarm: run, carry: i % 3 === 0 ? '#e8e0c8' : undefined}); } c.restore(); };
const SH: Shot[] = [
  // 1 hook, consequence first: one ant, huge, in front of firelight
  {a: 0, b: 2.1, draw: (c, t, u) => { setCam(lerp(1.0, 1.12, u), 540, 700); glassField(c, (cl) => rgb(60 + 80 * (cl.h * 0.8 + 0.2) * NF(t) * (1 - Math.abs(cl.cx - 540) / 900 * 0.4), 20 + 50 * cl.h, 14 + 10 * cl.h), -9999, 9999, 0);
    add(c, (p) => { const g = p.createRadialGradient(540, 900, 20, 540, 900, 760); g.addColorStop(0, 'rgba(255,150,40,0.85)'); g.addColorStop(1, 'rgba(255,60,10,0)'); p.fillStyle = g; p.fillRect(-400, 0, 1900, 1900); }, 0);
    came(c, (p) => { for (let i = 0; i < 7; i++) flame(p, -20 + i * 190 + Math.sin(i) * 40, 1500 + (i % 2) * 60, 2.8, t, i); }, {par: 0});
    came(c, (p) => ant(p, 540, 840, 6.0 + u * 0.5, -PI / 2 + 0.1 * Math.sin(t * 4), {ph: t * 7, alarm: 1, mand: 0.2 + 0.6 * Math.abs(Math.sin(t * 5))}), {par: 0, line: 4.5}); }},
  // 2 hook: the nation in flames
  {a: 2.1, b: 4.0, draw: (c, t, u) => { const P = lerp(0.35, 0.8, u); setCam(1.0, 600, lerp(520, 900, eio(u))); nestBG(c, t, P, glowsFire(t, P), 0, 0); came(c, (p) => fleeing(p, t, P, 18, 0.7)); add(c, (p) => fireOn(p, t, P) as any, 1, 0); came(c, (p) => fireOn(p, t, P)); }},
  // 3 surface: a prophet of old stopped to rest beneath a tree (golden evening). bags + cloak lie in the shade, nobody shown
  {a: 4.0, b: 7.1, draw: (c, t, u) => { setCam(lerp(1.0, 1.12, eio(u)), lerp(520, 400, eio(u)), lerp(-300, -330, eio(u))); surface(c, t, SKY.day, quiet);
    came(c, (p) => { cloak(p, 300, 6, t); bagsProp(p, 640, 14, 0, 1.5); }); sunRays(c, t, 820, -520, 0.16, 'rgba(255,224,140,A)'); }},
  // 4 descent through the roots into the nest
  {a: 7.1, b: 10.3, draw: (c, t, u) => { const k = eio(u); setCam(lerp(1.05, 0.95, k), lerp(430, 620, k), lerp(-120, 620, k)); surface(c, t, SKY.day, quiet); nestBG(c, t, 0, quiet);
    came(c, (p) => { cloak(p, 300, 6, t); bagsProp(p, 640, 14, 0, 1.5); });
    came(c, (p) => { trail(p, TUN, t, 9, 70, 0.85, {carry: true}); trail(p, SIDE, t + 2, 4, 60, 0.8, {rev: true}); }); }},
  // 5 ant trail tracking close, carrying seeds home
  {a: 10.3, b: 13.3, draw: (c, t, u) => { setCam(lerp(1.7, 1.45, u), lerp(660, 600, u), lerp(250, 420, u)); nestBG(c, t, 0, quiet);
    came(c, (p) => { trail(p, TUN.slice(0, 5), t, 6, 85, 1.5, {carry: true}); trail(p, TUN.slice(0, 5), t + 3, 3, 70, 1.4, {rev: true}); }); }},
  // 6 macro: one ant climbs the cloak edge and bites (flash)
  {a: 13.3, b: 15.0, draw: (c, t, u) => { setCam(1.0, 540, 700); const bite = t > 14.25 && t < 14.4; const sh = t > 14.25 && t < 14.6 ? Math.sin((t - 14.25) * 90) * 10 * (1 - (t - 14.25) / 0.35) : 0;
    glassField(c, (cl) => skyCol(cl, [255, 190, 90], [255, 150, 60], [214, 100, 40]), -9999, 9999, 0);
    came(c, (p) => { p.save(); p.translate(sh, 0); p.fillStyle = '#a02a2a'; p.beginPath(); p.moveTo(-100, 1100); p.bezierCurveTo(200, 830, 700, 880, 1200, 760); p.lineTo(1200, 1500); p.lineTo(-100, 1500); p.fill();
      for (let i = 0; i < 9; i++) { p.fillStyle = i % 2 ? '#3a1d5a' : '#d9a23a'; p.beginPath(); const x0 = -120 + i * 170; p.moveTo(x0, 1500); p.lineTo(x0 + 60, 1500); p.lineTo(x0 + 110 + i * 4, 800 + (8 - i) * 14); p.lineTo(x0 + 50 + i * 4, 800 + (8 - i) * 14); p.closePath(); p.fill(); }
      p.strokeStyle = '#e8b64a'; p.lineWidth = 16; p.beginPath(); p.moveTo(-100, 1100); p.bezierCurveTo(200, 830, 700, 880, 1200, 760); p.stroke();
      for (let i = 0; i < 12; i++) { p.strokeStyle = 'rgba(255,255,255,0.14)'; p.lineWidth = 5; p.beginPath(); p.moveTo(-100, 1150 + i * 38); p.lineTo(1200, 1020 + i * 34); p.stroke(); } p.restore(); }, {par: 0});
    const px = lerp(140, 640, eio(seg(t, 13.3, 14.25))), py = lerp(1110, 845, eio(seg(t, 13.3, 14.25))) - Math.abs(Math.sin(t * 9)) * 5;
    came(c, (p) => ant(p, px + sh, py, 3.4, lerp(-0.2, -0.35, u), {ph: t * 12 * (t < 14.25 ? 1 : 0.2), mand: t > 14.2 ? (t < 14.4 ? 0 : 1) : 0.5, alarm: 0}), {par: 0, line: 4.5});
    if (bite) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(255,250,220,0.55)'; c.fillRect(0, 0, W, H); } }},
  // 7 the bags are carried out from under the tree (pulled off to the right by a rope from outside the frame)
  {a: 15.0, b: 17.9, draw: (c, t, u) => { const k = eio(u); setCam(1.12, lerp(420, 760, k), -150); surface(c, t, SKY.day, quiet); const bx = lerp(520, 1250, k * k * 0.9 + k * 0.1);
    came(c, (p) => { cloak(p, 360, 6, t); bagsProp(p, bx, 12 - Math.abs(Math.sin(t * 14)) * 5 * (u > 0.1 ? 1 : 0), Math.sin(t * 13) * 0.03, 1.5); p.strokeStyle = '#5a3a1e'; p.lineWidth = 7; p.beginPath(); p.moveTo(bx + 160, -100); p.quadraticCurveTo(bx + 280, -110, bx + 520, -130); p.stroke(); });
    add(c, (p) => { for (let i = 0; i < 12; i++) { const dx = bx - 30 - i * 24, dy = 6 - ((t * 60 + i * 17) % 70); const g = p.createRadialGradient(dx, dy, 2, dx, dy, 30); g.addColorStop(0, 'rgba(230,180,110,0.22)'); g.addColorStop(1, 'rgba(230,180,110,0)'); p.fillStyle = g; p.fillRect(dx - 40, dy - 40, 80, 80); } }, 1, 1);
    came(c, (p) => { trail(p, [[560, 60], [640, 90], [700, 40], [740, 90]], t, 4, 25, 0.6, {alarm: 1}); }); }},
  // 8 a torch tip comes down from above (the hand stays out of frame) to the nest entrance; ants stop at the mouth
  {a: 17.9, b: 20.9, draw: (c, t, u) => { const k = eio(u); setCam(lerp(1.05, 1.4, k), 690, lerp(-80, 40, k)); surface(c, t, SKY.dusk, [{x: 700, y: 40, r: 360 * NF(t), k: 0.7 * k}]); nestBG(c, t, 0, [{x: 700, y: 40, r: 420 * NF(t), k: 0.9 * k}]);
    const ty = lerp(-700, -20, k), tx = lerp(900, 706, k);
    came(c, (p) => { p.strokeStyle = '#3a2210'; p.lineWidth = 22; p.lineCap = 'round'; p.beginPath(); p.moveTo(tx + 260, ty - 900); p.lineTo(tx, ty + 8); p.stroke(); p.strokeStyle = '#7a4a22'; p.lineWidth = 12; p.stroke(); flame(p, tx, ty + 4, 2.0, t, 2, 1); }, {par: 1});
    came(c, (p) => { for (let i = 0; i < 6; i++) { const x = 690 + i * 14 - 30, ang = PI / 2 + (i % 2 ? 0.35 : -0.35); ant(p, x, 60 + i * 40 + (i % 3) * 12, 0.5, ang - (i < 3 ? PI : 0) * 0, {ph: t * (u > 0.5 ? 18 : 6) + i, alarm: u > 0.35 ? 1 : 0}); } }); }},
  // 9 the fire pours down the shaft (camera follows the front)
  {a: 20.9, b: 23.5, draw: (c, t, u) => { const P = lerp(0.0, 0.5, eio(u)); const [fx, fy] = along(Math.max(P * TOT, 40)); setCam(1.35, fx - 30, fy + 60); nestBG(c, t, P, glowsFire(t, P), 0, 0); came(c, (p) => fleeing(p, t, P, 22, 0.8)); came(c, (p) => fireOn(p, t, P)); }},
  // 10 the chambers burn; ants carry the little ones; wide
  {a: 23.5, b: 25.9, draw: (c, t, u) => { const P = lerp(0.55, 1.0, u); setCam(lerp(1.05, 0.95, u), 560, lerp(700, 860, u)); nestBG(c, t, P, glowsFire(t, P), 0, u > 0.9 ? 0 : 0); came(c, (p) => fleeing(p, t, P, 24, 0.75)); came(c, (p) => fireOn(p, t, P)); }},
  // 11 silence: soot, embers, smoke; one ant remains
  {a: 25.9, b: 27.9, draw: (c, t, u) => { setCam(lerp(1.2, 1.05, u), 520, lerp(1000, 900, u)); nestBG(c, t, 1.0, [{x: 460, y: 1105, r: 260, k: 0.15 + 0.1 * Math.sin(t * 3)}], 0.35 + 0.35 * u, 1);
    add(c, (p) => { for (let i = 0; i < 26; i++) { const x = 300 + hash(i) * 500, y = 1150 - ((t * 40 + i * 53) % 700), r = 5 + hash(i * 2) * 8; const g = p.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, 'rgba(255,140,40,0.7)'); g.addColorStop(1, 'rgba(255,100,20,0)'); p.fillStyle = g; p.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); } }, 1, 1);
    came(c, (p) => ant(p, 560, 1130, 0.9, 0.4 + 0.2 * Math.sin(t * 0.8), {ph: t * 2.0, alarm: 0.2, mand: 0.1})); }},
  // 12 the question: stained-glass window of light grows above the ruined tree; countdown (DOM overlay draws 3-2-1)
  {a: 27.9, b: 31.0, draw: (c, t, u) => { setCam(lerp(1.0, 1.15, eio(u)), 480, lerp(-320, -520, eio(u))); surface(c, t, SKY.night, [{x: 700, y: 40, r: 240, k: 0.2}]);
    flat(c, (p) => { const cx = 820, cy = -760, R = 120 + 60 * sm(0, 3, t - 27.9); p.save(); p.globalCompositeOperation = 'lighter'; const g = p.createRadialGradient(cx, cy, 10, cx, cy, R * 3); g.addColorStop(0, 'rgba(255,220,140,0.8)'); g.addColorStop(1, 'rgba(255,160,60,0)'); p.fillStyle = g; p.fillRect(cx - R * 3, cy - R * 3, R * 6, R * 6); p.restore(); }, 0.5);
    came(c, (p) => { cloak(p, 300, 6, t); }); }},
  // 13 the revelation: light falls on the burnt nest
  {a: 31.0, b: 34.0, draw: (c, t, u) => { const k = eio(u); setCam(lerp(1.0, 1.3, k), 620, lerp(120, 540, k)); surface(c, t, SKY.dusk, [{x: 700, y: 40, r: 300, k: 0.6}]); nestBG(c, t, 1.0, [{x: 560, y: 360, r: 520 * (0.7 + k), k: 0.9}], 0.3, 1);
    add(c, (p) => { const g = p.createLinearGradient(640, -700, 600, 700); g.addColorStop(0, 'rgba(255,236,170,0.55)'); g.addColorStop(1, 'rgba(255,200,100,0)'); p.fillStyle = g; p.beginPath(); p.moveTo(520, -800); p.lineTo(760, -800); p.lineTo(900, 800); p.lineTo(300, 800); p.closePath(); p.fill(); }, 1, 1); }},
  // 14 a nation that glorifies: the surviving ants walk in a procession, each with a halo of glass light
  {a: 34.0, b: 37.0, draw: (c, t, u) => { setCam(lerp(1.3, 1.1, u), lerp(420, 620, u), lerp(240, 330, u)); nestBG(c, t, 0, [{x: 600, y: 420, r: 460, k: 0.9}, {x: 400, y: 380, r: 300, k: 0.6}]);
    add(c, (p) => { for (let i = 0; i < 10; i++) { const d = ((t * 60 + i * 120) % 1200); const [x, y] = along(d % TOT); const g = p.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, 'rgba(255,230,150,0.55)'); g.addColorStop(1, 'rgba(255,200,80,0)'); p.fillStyle = g; p.fillRect(x - 120, y - 120, 240, 240); } }, 1, 1);
    came(c, (p) => { trail(p, TUN.slice(0, 6), t, 9, 60, 1.1, {carry: true}); trail(p, SIDE, t + 2, 4, 50, 0.9); }); }},
  // 15 "wouldn't it have been enough to burn just one ant": one ant in a spotlight, a ruin behind
  {a: 37.0, b: 40.0, draw: (c, t, u) => { setCam(lerp(1.0, 1.15, u), 540, 700); glassField(c, (cl) => rgb(34 + 26 * cl.h, 18 + 12 * cl.h, 30 + 20 * cl.h), -9999, 9999, 0);
    add(c, (p) => { const g = p.createRadialGradient(540, 860, 20, 540, 860, 520); g.addColorStop(0, 'rgba(255,214,120,0.8)'); g.addColorStop(1, 'rgba(255,150,40,0)'); p.fillStyle = g; p.fillRect(-300, 0, 1700, 1900); }, 0, 1);
    came(c, (p) => ant(p, 540, 860, 2.6 + u * 0.3, -PI / 2 + 0.15 * Math.sin(t * 1.2), {ph: t * 4, alarm: 0, mand: 0.2 + 0.1 * Math.sin(t * 2)}), {par: 0, line: 4.5}); }},
  // 16 the grove at dawn; flowers and a whole nation alive on the ground (camera pushes in along them)
  {a: 40.0, b: 43.0, draw: (c, t, u) => { setCam(lerp(1.1, 1.8, eio(u)), lerp(300, 560, u), lerp(-40, 20, u)); surface(c, t, SKY.day, quiet); came(c, (p) => flowers(p, t)); came(c, (p) => { const P: [number, number][] = [[-100, 14], [200, -10], [420, 6], [800, -8], [1200, 14]]; trail(p, P, t, 9, 70, 0.9, {carry: true}); trail(p, P, t + 5, 5, 55, 0.8, {rev: true}); }); sunRays(c, t, 820, -520, 0.18, 'rgba(255,224,140,A)'); sparkles(c, t, 26); }},
  // 17 ants walking along a branch toward the sunrise
  {a: 43.0, b: 46.5, draw: (c, t, u) => { setCam(lerp(1.0, 1.25, eio(u)), 500, lerp(-300, -440, u)); surface(c, t, SKY.day, quiet);
    came(c, (p) => { p.fillStyle = '#6a3a1e'; p.beginPath(); p.moveTo(330, -420); p.bezierCurveTo(520, -440, 700, -480, 920, -410); p.lineTo(920, -380); p.bezierCurveTo(700, -450, 520, -410, 330, -380); p.fill(); trail(p, [[330, -426], [520, -444], [700, -472], [920, -432]], t, 7, 36, 0.62, {carry: false}); });
    sunRays(c, t, 820, -520, 0.2, 'rgba(255,224,140,A)'); }},
  // 18 the surviving ants in the light: "a nation that glorifies its Lord" (camera drifts, halo breathes, glass sparkles)
  {a: 46.5, b: 49.6, draw: (c, t, u) => { setCam(lerp(1.0, 1.15, u), 540, 700); glassField(c, (cl) => { const d = Math.hypot(cl.cx - 540, cl.cy - 640); const L = clamp(1 - d / (700 + 60 * Math.sin(t * 2))); return rgb(40 + 215 * L ** 1.2, 30 + 170 * L, 60 + 40 * (1 - L) + 20 * L); }, -9999, 9999, 0);
    add(c, (p) => { const g = p.createRadialGradient(540, 640, 10, 540, 640, 560); g.addColorStop(0, 'rgba(255,236,170,0.9)'); g.addColorStop(1, 'rgba(255,200,100,0)'); p.fillStyle = g; p.fillRect(-300, 0, 1700, 1700); }, 0, 1);
    came(c, (p) => { for (let i = 0; i < 6; i++) ant(p, 540 + (i - 2.5) * 140 + 30 * Math.sin(t + i), 780 + Math.abs(i - 2.5) * 40 - 60 - 40 * u, 1.1 - Math.abs(i - 2.5) * 0.12, -PI / 2 + (i - 2.5) * 0.14, {ph: t * 7 + i * 2, alarm: 0}); }, {par: 0}); sparkles(c, t, 34); }},
  // 19 a leaf bridge at sunrise: the nation walks on (parallax branch, dawn glass sky, sparkles)
  {a: 49.6, b: 52.6, draw: (c, t, u) => { setCam(lerp(1.0, 1.3, eio(u)), lerp(420, 640, u), lerp(-420, -400, u)); surface(c, t, SKY.dawn, quiet);
    came(c, (p) => { p.fillStyle = '#6a3a1e'; p.beginPath(); p.moveTo(-200, -430); p.bezierCurveTo(200, -470, 600, -520, 1200, -400); p.lineTo(1200, -360); p.bezierCurveTo(600, -480, 200, -430, -200, -390); p.fill();
      for (let i = 0; i < 9; i++) { const x = 40 + i * 130, sw = Math.sin(t * 1.3 + i) * 6; p.fillStyle = rgb(40 + hash(i) * 60, 140 + hash(i * 2) * 70, 70); p.save(); p.translate(x, -440 + 40 * Math.sin(x / 300)); p.rotate(0.9 + sw * 0.02 + (i % 2) * 1.6); p.beginPath(); p.moveTo(0, 0); p.quadraticCurveTo(60, -40, 140, 0); p.quadraticCurveTo(60, 40, 0, 0); p.fill(); p.restore(); }
      trail(p, [[-100, -444], [300, -476], [700, -496], [1100, -440]], t, 9, 60, 0.7, {carry: true}); });
    sunRays(c, t, 820, -520, 0.22, 'rgba(255,224,140,A)'); sparkles(c, t, 36); }},
  // 20 the stained-glass window: one ant in a pointed arch of gold light, pulling back
  {a: 52.6, b: 55.45, draw: (c, t, u) => { setCam(1, 540, 700); const z = lerp(1.22, 1.0, eio(u)); glassField(c, (cl) => rgb(16 + 14 * cl.h, 14 + 10 * cl.h, 44 + 30 * cl.h), -9999, 9999, 0);
    c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.translate(540, 760); c.scale(z, z); c.translate(-540, -760); arch(c, 540, 330, 1240, 330); c.save(); c.clip();
    glassField(c, (cl) => { const d = Math.hypot(cl.cx - 540, cl.cy - 800); const L = clamp(1 - d / 640); return rgb(60 + 195 * L ** 1.1, 40 + 160 * L, 70 + 20 * (1 - L)); }, -9999, 9999, 0);
    c.setTransform(z, 0, 0, z, 540 - 540 * z, 760 - 760 * z); for (let i = 0; i < 12; i++) { const a0 = (i / 12) * 2 * PI + t * 0.1; c.strokeStyle = 'rgba(255,240,180,0.22)'; c.lineWidth = 36; c.beginPath(); c.moveTo(540, 800); c.lineTo(540 + Math.cos(a0) * 900, 800 + Math.sin(a0) * 900); c.stroke(); }
    ant(c, 540, 830, 4.6, -PI / 2 + 0.05 * Math.sin(t * 1.5), {ph: t * 4, alarm: 0, mand: 0.2 + 0.1 * Math.sin(t * 2)}); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.translate(540, 760); c.scale(z, z); c.translate(-540, -760); arch(c, 540, 330, 1240, 330); c.strokeStyle = LEAD; c.lineWidth = 20; c.stroke(); arch(c, 540, 350, 1240, 300); c.strokeStyle = '#e8b64a'; c.lineWidth = 5; c.stroke(); c.restore(); c.restore(); sparkles(c, t, 40); }},
  // 21 end-card ground: deep glass, breathing gold light
  {a: 55.45, b: DUR, draw: (c, t, u) => { setCam(1, 540, 700); glassField(c, (cl) => { const d = Math.hypot(cl.cx - 540, cl.cy - 900); const L = clamp(1 - d / (800 + 40 * Math.sin(t * 2))); return rgb(30 + 120 * L, 20 + 90 * L, 56 + 30 * (1 - L)); }, -9999, 9999, 0); sparkles(c, t, 40); }},
];
export const renderFrame = (c: Ctx, t: number) => {
  const sh = SH.find((s) => t >= s.a && t < s.b) ?? SH[SH.length - 1]; const u = clamp((t - sh.a) / (sh.b - sh.a));
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#120c18'; c.fillRect(0, 0, W, H); sh.draw(c, t, u);
  c.setTransform(1, 0, 0, 1, 0, 0);
  // bloom (glass lit from behind): blurred copy screened over itself
  const {bl, mot} = scratch(); const bc = bl.getContext('2d')!; bc.setTransform(1, 0, 0, 1, 0, 0); bc.filter = 'none'; bc.clearRect(0, 0, bl.width, bl.height); bc.drawImage(c.canvas, 0, 0, bl.width, bl.height);
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5; c.filter = 'blur(14px)'; c.drawImage(bl, 0, 0, W, H); c.restore();
  // glass mottle
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(mot, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(540, 860, 520, 540, 960, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,14,0.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  const since = t - sh.a; if (sh.a > 0 && since < 0.1) { c.fillStyle = `rgba(255,230,180,${0.3 * (1 - since / 0.1)})`; c.fillRect(0, 0, W, H); }
};
