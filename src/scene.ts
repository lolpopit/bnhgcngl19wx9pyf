// 2026-12-25 2D Short "Companions of the Elephant" (Quran 105), QUIZ format. Style: lemo-opuscar/risograph (adapted): flat spot inks
// (teal / orange / yellow / navy) printed with MULTIPLY on cream paper, halftone-dot skies, slight misregistration of the orange plate, paper grain.
// Canvas2D, every frame a pure function of t. No prophet or companion is shown; soldiers are anonymous silhouettes.
import {clamp, lerp, seg, sm, eio, hash, W, H} from './lib';
export const DUR = 55.0;
type Ctx = CanvasRenderingContext2D;
const PAPER = '#f3e8cf', TEAL = '#1d6a72', ORANGE = '#ff6a3d', YEL = '#ffc83d', NAVY = '#1b2a45', PINK = '#ef6f86', CREAM = '#fff4dc';
const PI = Math.PI;
let grain: HTMLCanvasElement | null = null;
const getGrain = () => { if (grain) return grain; grain = document.createElement('canvas'); grain.width = 540; grain.height = 960; const g = grain.getContext('2d')!; const id = g.createImageData(540, 960);
  for (let i = 0; i < id.data.length; i += 4) { const n = hash(i * 0.37) ; const v = 255 - (n > 0.82 ? 60 * n : 0) - 10 * hash(i * 1.7); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); return grain; };
const ink = (c: Ctx, col: string, a = 1) => { c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.strokeStyle = col; c.globalAlpha = a; };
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
  dawn: {sky: PINK, sky2: YEL, sun: ORANGE, far: TEAL, mid: '#e8b9a0', ground: '#f6d9a0', dots: 1, sunY: 0.55},
};
const GY = 1240; // ground line (world y = 0 at GY in screen space at zoom 1)
const mountainPath = (c: Ctx, seed: number, x0: number, x1: number, base: number, amp: number, step = 90) => { c.beginPath(); c.moveTo(x0, base + 400); for (let x = x0; x <= x1; x += step) c.lineTo(x, base - amp * (0.4 + 0.6 * hash(Math.floor(x / step) + seed)) - amp * 0.35 * Math.sin(x * 0.004 + seed)); c.lineTo(x1, base + 400); c.closePath(); };
// ---------------------------------------------------------------- drawables (world units, y up = negative, ground y=0)
const elephant = (c: Ctx, x: number, y: number, s: number, face: number, t: number, ph: number, o: {tilt?: number; kneel?: number; fade?: number; walk?: number} = {}) => {
  c.save(); c.translate(x, y); c.scale(s * face, s); c.rotate((o.tilt ?? 0) * face); const wk = o.walk ?? 1; const sw = Math.sin(t * 4.2 + ph) * wk, kn = o.kneel ?? 0; const fade = o.fade ?? 1;
  const body = (dx: number, dy: number, col: string, a: number) => { ink(c, col, a * fade);
    // legs
    for (let k = 0; k < 4; k++) { const lx = [-96, -48, 62, 112][k]; const sp = Math.sin(t * 4.2 + ph + (k % 2 ? PI : 0)) * 26 * wk; const lift = Math.max(0, Math.sin(t * 4.2 + ph + (k % 2 ? PI : 0))) * 16 * wk; const hh = 140 - kn * (k > 1 ? 70 : 40);
      c.beginPath(); c.roundRect(dx + lx - 24 + sp * 0.6, dy - hh - 40 + 40, 50, hh + lift * 0 - lift, 20); c.fill(); c.beginPath(); c.ellipse(dx + lx + sp * 0.6, dy - lift + 2, 31, 12, 0, 0, 2 * PI); c.fill(); }
    c.beginPath(); c.ellipse(dx, dy - 190 + kn * 50, 158, 108, 0, 0, 2 * PI); c.fill();                                   // body
    c.beginPath(); c.arc(dx + 150, dy - 218 + kn * 60, 74, 0, 2 * PI); c.fill();                                          // head
    const tr = Math.sin(t * 2.4 + ph) * 26 + (kn ? 30 : 0); c.lineWidth = 46; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx + 205, dy - 205 + kn * 60); c.bezierCurveTo(dx + 262, dy - 160 + kn * 60, dx + 262 + tr, dy - 70 + kn * 40, dx + 232 + tr * 1.4, dy - 8); c.stroke();   // trunk
    c.beginPath(); c.moveTo(dx - 150, dy - 215); c.quadraticCurveTo(dx - 205, dy - 190 + sw * 10, dx - 192, dy - 120); c.lineWidth = 14; c.stroke(); };                    // tail
  body(0, 0, '#3d9aa2', 1);
  // ear (flaps), tusk, blanket, howdah in other inks
  ink(c, ORANGE, 0.95 * fade); c.beginPath(); c.ellipse(112, -218 + kn * 60, 50, 72, 0.25 + Math.sin(t * 3.1 + ph) * 0.1, 0, 2 * PI); c.fill();
  ink(c, YEL, fade); c.beginPath(); c.moveTo(200, -176 + kn * 60); c.quadraticCurveTo(262, -150 + kn * 60, 276, -96 + kn * 50); c.lineTo(262, -100 + kn * 50); c.quadraticCurveTo(246, -140 + kn * 60, 196, -158 + kn * 60); c.fill();
  ink(c, ORANGE, 0.9 * fade); c.beginPath(); c.moveTo(-100, -290 + kn * 50); c.lineTo(100, -290 + kn * 50); c.lineTo(112, -170 + kn * 50); c.lineTo(-112, -170 + kn * 50); c.closePath(); c.fill();
  ink(c, NAVY, fade); c.beginPath(); c.roundRect(-58, -372 + kn * 50, 116, 84, 8); c.fill(); c.beginPath(); c.moveTo(-72, -372 + kn * 50); c.lineTo(0, -430 + kn * 50); c.lineTo(72, -372 + kn * 50); c.closePath(); c.fill();
  ink(c, YEL, fade); for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(-80 + k * 54, -236 + kn * 50, 11, 0, 2 * PI); c.fill(); }
  // misregistered orange outline of the whole body (riso plate offset)
  ink(c, ORANGE, 0.55 * fade); c.lineWidth = 4; c.beginPath(); c.ellipse(5, -187 + kn * 50, 158, 108, 0, 0, 2 * PI); c.stroke();
  c.restore(); c.globalAlpha = 1;
};
const soldier = (c: Ctx, x: number, y: number, s: number, face: number, t: number, ph: number, o: {down?: number; fade?: number; spear?: number} = {}) => {
  const d = o.down ?? 0, fade = o.fade ?? 1; if (fade <= 0.01) return; c.save(); c.translate(x, y); c.scale(s * face, s); c.rotate(d * 1.45); c.translate(0, d * 14); const sw = Math.sin(t * 7 + ph) * (1 - d);
  ink(c, NAVY, fade); c.beginPath(); c.arc(0, -96, 11, 0, 2 * PI); c.fill(); c.beginPath(); c.moveTo(-14, -84); c.lineTo(14, -84); c.lineTo(10, -44); c.lineTo(-10, -44); c.closePath(); c.fill();
  c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -44); c.lineTo(-4 + sw * 14, -2); c.moveTo(4, -44); c.lineTo(4 - sw * 14, -2); c.stroke();
  ink(c, ORANGE, 0.9 * fade); c.beginPath(); c.arc(16, -62, 15, 0, 2 * PI); c.fill();                                   // shield
  ink(c, TEAL, fade); c.lineWidth = 4; c.beginPath(); c.moveTo(22 + sw * 3, -4); c.lineTo(30 - sw * 3, -128 + (o.spear ?? 0)); c.stroke();                      // spear
  c.restore(); c.globalAlpha = 1;
};
const bird = (c: Ctx, x: number, y: number, s: number, t: number, ph: number, col = ORANGE, a = 1) => { c.save(); c.translate(x, y); c.scale(s, s); const f = Math.sin(t * 13 + ph); ink(c, col, a);
  c.beginPath(); c.ellipse(0, 0, 22, 9, 0, 0, 2 * PI); c.fill(); c.beginPath(); c.arc(21, -3, 7, 0, 2 * PI); c.fill(); c.beginPath(); c.moveTo(27, -3); c.lineTo(38, 0); c.lineTo(27, 1); c.fill();
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-14, -46 * f * sd + 0, -34, -38 * f + (sd > 0 ? 6 : -6)); c.quadraticCurveTo(-12, -10 * f, 8, 0); c.fill(); }
  c.restore(); c.globalAlpha = 1; };
const kaaba = (c: Ctx, x: number, y: number, s: number, glow = 0) => { c.save(); c.translate(x, y); c.scale(s, s);
  ink(c, NAVY, 1); c.beginPath(); c.rect(-120, -250, 240, 250); c.fill(); c.beginPath(); c.moveTo(-120, -250); c.lineTo(-70, -290); c.lineTo(170, -290); c.lineTo(120, -250); c.closePath(); c.fill();
  ink(c, YEL, 0.95); c.beginPath(); c.rect(-120, -205, 240, 26); c.fill(); ink(c, ORANGE, 0.95); c.beginPath(); c.roundRect(-26, -150, 52, 100, [24, 24, 0, 0]); c.fill();
  ink(c, TEAL, 0.5); c.beginPath(); c.moveTo(120, -250); c.lineTo(170, -290); c.lineTo(170, -40); c.lineTo(120, 0); c.closePath(); c.fill();
  if (glow > 0) { ink(c, YEL, 0.5 * glow); for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI; c.beginPath(); c.moveTo(0, -170); c.lineTo(Math.cos(a - 0.05) * 520, -170 + Math.sin(a - 0.05) * 520); c.lineTo(Math.cos(a + 0.05) * 520, -170 + Math.sin(a + 0.05) * 520); c.fill(); } }
  c.restore(); c.globalAlpha = 1; };
const hall = (c: Ctx, x: number, y: number, s: number, t: number) => { c.save(); c.translate(x, y); c.scale(s, s);
  ink(c, TEAL, 1); c.beginPath(); c.rect(-300, -260, 600, 260); c.fill(); c.beginPath(); c.arc(0, -260, 150, PI, 0); c.fill(); c.beginPath(); c.rect(-26, -470, 52, 120); c.fill(); c.beginPath(); c.arc(0, -480, 30, PI, 0); c.fill();
  ink(c, YEL, 0.95); for (let k = 0; k < 5; k++) { c.beginPath(); c.roundRect(-250 + k * 110, -210, 70, 210, [35, 35, 0, 0]); c.fill(); }
  ink(c, ORANGE, 0.9); c.beginPath(); c.roundRect(-40, -180, 80, 180, [40, 40, 0, 0]); c.fill(); for (let k = 0; k < 7; k++) { const fl = 0.7 + 0.3 * Math.sin(t * 9 + k * 1.7); ink(c, YEL, fl); c.beginPath(); c.arc(-270 + k * 90, -280, 12, 0, 2 * PI); c.fill(); }
  ink(c, ORANGE, 0.5); c.lineWidth = 5; c.beginPath(); c.rect(-296, -258, 600, 260); c.stroke(); c.restore(); c.globalAlpha = 1; };
// ---------------------------------------------------------------- backdrop
const backdrop = (c: Ctx, pal: Pal, cx: number, t: number, zoom: number, hills = 1, night = 0) => {
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(-W, -H * 2, W * 4, H * 5);
  // sky: two overlapping halftone plates (screen-space dots drawn in world via inverse transform is costly; draw in screen space before camera)
};
const skyScreen = (c: Ctx, pal: Pal, t: number, horizon: number, sunX: number) => {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  halftone(c, pal.sky, 0, horizon, (y) => clamp(0.95 - (y / horizon) * 0.65, 0, 1) * pal.dots, 30, 0, 0.95);
  halftone(c, pal.sky2, horizon * 0.3, horizon, (y) => clamp((y - horizon * 0.3) / (horizon * 0.7), 0, 1) * 0.9 * pal.dots, 30, 0, 0.92);
  ink(c, pal.sun, 0.96); c.beginPath(); c.arc(sunX, horizon * pal.sunY + 40, 150, 0, 2 * PI); c.fill();
  ink(c, ORANGE, 0.35); c.lineWidth = 5; c.beginPath(); c.arc(sunX + 6, horizon * pal.sunY + 44, 150, 0, 2 * PI); c.stroke();
  c.restore(); };
// ---------------------------------------------------------------- shots
type Shot = {a: number; b: number; pal: string; cam: (u: number) => {x: number; y: number; z: number}; draw: (c: Ctx, t: number, u: number, pal: Pal) => void};
const cam = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => (u: number) => { const k = eio(u); return {x: lerp(x0, x1, k), y: lerp(y0, y1, k), z: lerp(z0, z1, k)}; };
const ground = (c: Ctx, pal: Pal, cx: number, far = true) => {
  c.globalCompositeOperation = 'multiply';
  if (far) { c.save(); c.translate(cx * 0.8, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; mountainPath(c, 3, -2600, 4200, -110, 360); c.fill(); ink(c, pal.far, 0.85); mountainPath(c, 3, -2600, 4200, -110, 360); c.fill(); ink(c, ORANGE, 0.25); c.translate(6, 3); mountainPath(c, 3, -2600, 4200, -110, 360); c.lineWidth = 3; c.stroke(); c.restore(); }
  c.save(); c.translate(cx * 0.45, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; mountainPath(c, 11, -2600, 4200, -40, 170, 140); c.fill(); ink(c, pal.mid, 0.95); mountainPath(c, 11, -2600, 4200, -40, 170, 140); c.fill(); c.restore();
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(-3000, 0, 8000, 1600); ink(c, pal.ground, 1); c.fillRect(-3000, 0, 8000, 1600);
  // ground dunes strokes
  ink(c, ORANGE, 0.22); for (let k = 0; k < 36; k++) { const x = -2400 + k * 190 + hash(k) * 80; c.beginPath(); c.ellipse(x, 40 + hash(k + 9) * 360, 120 + hash(k + 3) * 90, 6, 0, 0, 2 * PI); c.fill(); } c.globalAlpha = 1;
  // foreground rocks and dry tufts (parallax 1.35, navy plate) for depth
  c.save(); c.translate(cx * -0.35, 0); for (let k = 0; k < 26; k++) { const x = -1800 + k * 230 + hash(k * 5) * 120, y = 190 + hash(k + 20) * 150, r = 40 + hash(k + 7) * 70; ink(c, NAVY, 0.92); c.beginPath(); c.ellipse(x, y, r * 1.5, r * 0.6, 0, PI, 2 * PI); c.fill(); if (k % 2) { ink(c, ORANGE, 0.7); c.lineWidth = 6; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(x + 60 + q * 8, y); c.lineTo(x + 50 + q * 18, y - 60 - q * 6); c.stroke(); } } } c.restore(); c.globalAlpha = 1; };
const armyAt = (c: Ctx, t: number, ax: number, o: {face?: number; scatter?: number; down?: (i: number) => number; fade?: (i: number) => number; tiltE?: number; sc?: number; walk?: number; kneelE?: number} = {}) => {
  const face = o.face ?? 1; const sc = o.sc ?? 1; const sg = (o.scatter ?? 0);
  // rows back to front
  const list: {z: number; draw: () => void}[] = [];
  for (let i = 0; i < 44; i++) { const row = i % 3; const dx = -Math.floor(i / 3) * 95 - row * 28; const z = row; const sx = ax + dx * face; const flee = sg * (120 + hash(i) * 380) * (hash(i * 3) > 0.5 ? -1 : 1) * 0.0 + sg * (i % 2 ? 1 : -1) * 160;
    list.push({z, draw: () => { const sY = -row * 26 + (hash(i) - 0.5) * 18; soldier(c, sx + flee * 0.3 * face, sY, (0.9 + row * 0.05) * sc, face, t, i * 0.7, {down: o.down ? o.down(i) : 0, fade: o.fade ? o.fade(i) : 1, spear: Math.sin(t * 3 + i) * 3}); }}); }
  list.sort((a, b) => a.z - b.z).forEach((l) => l.draw());
  const E = [[260, 0.0], [-330, 1.9], [-860, 3.3]];
  E.forEach(([dx, ph], k) => { const ef = o.fade ? o.fade(k * 7 + 1) : 1; elephant(c, ax + dx * face * sc, 30 - k * 4, 0.95 * sc, face, t, ph, {tilt: o.tiltE ? o.tiltE * (k % 2 ? 1 : -1) : 0, kneel: o.kneelE ?? 0, fade: ef, walk: o.walk ?? 1}); });
};
const flock = (c: Ctx, t: number, x0: number, y0: number, n: number, spread: number, s: number, vx = 0) => { for (let i = 0; i < n; i++) { const r = hash(i + 5), q = hash(i * 7); const row = Math.floor(i / 4); bird(c, x0 + (i % 4) * 90 * spread - row * 70 * spread + vx * t + Math.sin(t * 1.7 + i) * 14, y0 - row * 55 * spread + (i % 4) * 40 * spread + Math.sin(t * 2.3 + i * 2) * 12 + r * 20, s * (0.8 + q * 0.4), t, i * 1.3); } };
const people = (c: Ctx, x: number, y: number, n: number, s: number, t: number) => { for (let i = 0; i < n; i++) { const px = x + i * 46 * s + hash(i) * 20, py = y - i * 22 * s; ink(c, NAVY, 1); c.save(); c.translate(px, py); c.scale(s, s); c.beginPath(); c.arc(0, -64, 9, 0, 2 * PI); c.fill(); c.beginPath(); c.moveTo(-11, -54); c.lineTo(11, -54); c.lineTo(8, -8); c.lineTo(-8, -8); c.closePath(); c.fill(); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(7, -50); c.lineTo(14 + Math.sin(t * 2 + i) * 2, -70 - (i % 3 === 0 ? 6 : 0)); c.stroke(); c.restore(); } };
const mount = (c: Ctx, x: number, w: number, h: number, col: string, seed: number) => { ink(c, col, 1); c.beginPath(); c.moveTo(x - w / 2, 120); c.lineTo(x - w * 0.12, -h); c.lineTo(x + w * 0.05, -h * 0.92); c.lineTo(x + w / 2, 120); c.closePath(); c.fill(); ink(c, ORANGE, 0.4); c.beginPath(); c.moveTo(x - w * 0.12, -h); c.lineTo(x + w * 0.05, -h * 0.92); c.lineTo(x + w * 0.5, 120); c.lineTo(x + w * 0.1, 120); c.closePath(); c.fill(); void seed; };
// stones: k-th stone from the flock hits soldier index tgt at time th
const STONES = Array.from({length: 46}, (_, i) => ({th: 34.4 + i * 0.105 + hash(i) * 0.05, tgt: (i * 7) % 44, bx: hash(i + 40)}));
const SHOTS: Shot[] = [
  {a: 0, b: 2.5, pal: 'dusk', cam: cam(800, -300, 1.5, 1000, -300, 1.6), draw: (c, t) => { ground(c, PALS.dusk, 0); armyAt(c, t, 700 + t * 90, {face: 1}); }},
  {a: 2.5, b: 5.2, pal: 'dusk', cam: cam(1600, -290, 1.3, 1760, -290, 1.4), draw: (c, t) => { ground(c, PALS.dusk, 0); kaaba(c, 2150, 20, 1.3); armyAt(c, t, 1300 + t * 90, {face: 1}); }},
  {a: 5.2, b: 12.9, pal: 'dusk', cam: cam(1010, -300, 1.5, 1700, -300, 1.5), draw: (c, t) => { ground(c, PALS.dusk, 0); armyAt(c, t, 420 + t * 90, {face: 1, sc: 1}); }},
  {a: 12.9, b: 15.65, pal: 'dawn', cam: cam(300, -560, 1.4, 380, -640, 1.5), draw: (c, t) => { ground(c, PALS.dawn, 0); flock(c, t, 200 + (t - 12.9) * 300, -520, 16, 1.0, 1.2, 0); flock(c, t + 1.1, 120 + (t - 12.9) * 260, -760, 12, 0.9, 0.9, 0); }},
  {a: 15.65, b: 19.95, pal: 'day', cam: cam(0, -330, 1.2, 60, -360, 1.35), draw: (c, t) => { ground(c, PALS.day, 0); hall(c, 100, 10, 1.25, t); }},
  {a: 19.95, b: 24.8, pal: 'dusk', cam: cam(430, -300, 1.5, 1050, -300, 1.5), draw: (c, t) => { ground(c, PALS.dusk, 0); armyAt(c, t, 300 + (t - 19.95) * 130, {face: 1, sc: 1.1}); }},
  {a: 24.8, b: 28.0, pal: 'dusk', cam: cam(1100, -330, 1.1, 1200, -300, 1.25), draw: (c, t) => { ground(c, PALS.dusk, 0); kaaba(c, 1400, 20, 1.45); mount(c, 800, 900, 560, TEAL, 1); mount(c, 2050, 900, 500, NAVY, 2); people(c, 700, -80, 7, 0.9, t); armyAt(c, t, -300 + (t - 24.8) * 70, {face: 1, sc: 0.6}); }},
  {a: 28.0, b: 31.3, pal: 'dusk', cam: cam(700, -450, 1.0, 640, -560, 1.15), draw: (c, t) => { ground(c, PALS.dusk, 0); mount(c, 760, 1100, 680, TEAL, 1); mount(c, 1900, 900, 640, NAVY, 2); people(c, 420, -150, 12, 1.0, t); people(c, 840, -300, 8, 0.9, t); kaaba(c, 1300, 20, 0.7); }},
  {a: 31.3, b: 34.4, pal: 'storm', cam: cam(720, -420, 1.2, 880, -420, 1.2), draw: (c, t) => { ground(c, PALS.storm, 0); armyAt(c, t, 600 + (t - 31.3) * 70, {face: 1, sc: 0.95}); const k = sm(31.3, 33.2, t); flock(c, t, -500 + k * 1700, -820, 22, 1.2, 1.5, 0); flock(c, t + 0.6, -900 + k * 1900, -1000, 18, 1.1, 1.2, 0); flock(c, t + 1.3, -1200 + k * 2000, -640, 16, 1.0, 1.7, 0); }},
  {a: 34.4, b: 36.9, pal: 'storm', cam: cam(1450, -300, 1.35, 1350, -300, 1.45), draw: (c, t) => { ground(c, PALS.storm, 0); stones(c, t); }},
  {a: 36.9, b: 39.3, pal: 'storm', cam: cam(1500, -260, 1.5, 1300, -260, 1.4), draw: (c, t) => { ground(c, PALS.storm, 0); stones(c, t); }},
  {a: 39.3, b: 43.9, pal: 'storm', cam: cam(1000, -300, 1.3, 400, -300, 1.4), draw: (c, t) => { ground(c, PALS.storm, 0); const k = sm(39.3, 43.5, t); armyAt(c, t, 1100 - k * 900, {face: -1, sc: 0.95, scatter: k * 2, down: () => 0, walk: 1.8}); flock(c, t, 100 + (t - 39.3) * 80, -760, 14, 1.0, 1.0, 0); }},
  {a: 43.9, b: 46.9, pal: 'dawn', cam: cam(1000, -220, 1.3, 1150, -200, 1.5), draw: (c, t) => { ground(c, PALS.dawn, 0); straw(c, t); }},
  {a: 46.9, b: 56, pal: 'dawn', cam: cam(1450, -330, 1.1, 1450, -400, 1.25), draw: (c, t) => { ground(c, PALS.dawn, 0); kaaba(c, 1450, 20, 1.5, sm(46.9, 49.5, t)); mount(c, 650, 900, 480, TEAL, 1); mount(c, 2300, 800, 440, NAVY, 2); flock(c, t, 200 + (t - 46.9) * 50, -720, 12, 1.0, 1.0, 0); flock(c, t + 2, 400 + (t - 46.9) * 40, -900, 9, 0.9, 0.8, 0); }},
];
function stones(c: Ctx, t: number) {
  const hitDown = (i: number) => { const s = STONES.find((q) => q.tgt === i); return s ? sm(s.th + 0.45, s.th + 0.9, t) : 0; };
  const ax = 1000; armyAt(c, t, ax + 400, {face: 1, sc: 1.0, walk: 1 - sm(36.5, 38.5, t), down: hitDown, tiltE: sm(36.0, 38.0, t) * 0.12, kneelE: sm(36.4, 38.0, t), fade: () => 1});
  // flock above
  flock(c, t, 300 + Math.sin(t) * 40, -820, 22, 1.4, 1.6, 20); flock(c, t + 0.8, 150, -1000, 16, 1.3, 1.3, 20);
  STONES.forEach((s, i) => { if (t < s.th - 0.6 || t > s.th + 0.9) return; const u = clamp((t - (s.th - 0.6)) / 0.6); const tx = ax + 400 - Math.floor(s.tgt / 3) * 95 - (s.tgt % 3) * 28 + 10, ty = -60 - (s.tgt % 3) * 26; const sx = tx - 520 + s.bx * 300 + 260, sy = -860;
    const x = lerp(sx, tx, u), y = lerp(sy, ty, u * u);
    if (u < 1) { ink(c, NAVY, 1); c.beginPath(); c.arc(x, y, 9, 0, 2 * PI); c.fill(); ink(c, ORANGE, 0.5); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(lerp(sx, tx, Math.max(0, u - 0.15)), lerp(sy, ty, Math.max(0, u - 0.15) ** 2)); c.stroke(); }
    else { const k = (t - s.th) / 0.9; ink(c, YEL, 0.9 * (1 - k)); c.beginPath(); c.arc(tx, ty, 14 + k * 70, 0, 2 * PI); c.fill(); ink(c, ORANGE, 0.8 * (1 - k)); c.lineWidth = 5; c.beginPath(); c.arc(tx, ty, 10 + k * 90, 0, 2 * PI); c.stroke(); } });
}
function straw(c: Ctx, t: number) {
  const k = sm(44.2, 45.9, t); const ax = 1000;
  armyAt(c, t, ax + 400, {face: 1, walk: 0, down: () => 1, fade: () => 1 - k, tiltE: 0.12, kneelE: 1});
  // straw stalks: bundles where the army was, swaying and blowing right
  for (let i = 0; i < 160; i++) { const x = ax - 900 + i * 13 + hash(i) * 30, y = -hash(i + 3) * 90 - 6; const wind = Math.sin(t * 2.2 + i * 0.4) * 10 + (t - 43.9) * 12; ink(c, YEL, 0.95 * k); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + wind * 0.4, y * 0.6, x + wind + (t - 43.9) * 18 * hash(i + 7), y - 30 - hash(i + 9) * 40); c.stroke(); ink(c, ORANGE, 0.55 * k); c.beginPath(); c.moveTo(x + 3, -4); c.lineTo(x + 3 + wind, y - 20); c.stroke(); }
  for (let i = 0; i < 40; i++) { const u = ((t * 0.3 + hash(i)) % 1); ink(c, YEL, 0.9 * k * (1 - u)); c.lineWidth = 4; c.beginPath(); const x = ax - 800 + hash(i + 2) * 1400 + u * 500, y = -40 - hash(i + 4) * 280 - u * 80; c.moveTo(x, y); c.lineTo(x + 26, y - 8); c.stroke(); }
}
export const shotAt = (t: number) => { let i = SHOTS.findIndex((s) => t >= s.a && t < s.b); if (i < 0) i = SHOTS.length - 1; return {i, s: SHOTS[i], u: clamp((t - SHOTS[i].a) / (SHOTS[i].b - SHOTS[i].a))}; };
export const renderFrame = (c: Ctx, t: number) => {
  const {s, u} = shotAt(t); const pal = PALS[s.pal]; const cm = s.cam(u);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const hz = GY + 20 - (cm.y + 300) * 0.0 + (cm.z - 1) * 120; skyScreen(c, pal, t, GY - 30, 700 - cm.x * 0.06);
  c.save(); c.translate(W / 2, 790); c.scale(cm.z, cm.z); c.translate(-cm.x, -cm.y);
  // camera y: world y of the screen centre line; ground sits at GY when cm.y=-330 (scale 1)
  c.translate(0, 0); s.draw(c, t, u, pal); c.restore(); void hz;
  // paper grain over everything + vignette-less riso noise
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(getGrain(), 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
