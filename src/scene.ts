// 2026-12-24 GARDEN Short "The owner of the two gardens" (Qur'an 18:32-44). FORMAT: what would you say?
// Look: lemo-opuscar/watercolor adapted: Canvas2D washes (soft blur + pigment-pooled dark rims), granulating paper, drifting blooms,
// a perspective valley: a river runs from the horizon to the viewer, two gardens of grape arbors + palms + wheat on its banks.
// The same valley is shown lush, in a storm, and in ruin (arbors fall, leaves brown, water goes muddy). Two anonymous faceless men.
import {W, H, clamp, lerp, seg, sm, eio, eout, hash, nz} from './lib';
import {drawFigure, Pose} from './rig';

export const DUR = 68.8;
type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;
const INK = '#2a1f33';
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
let S: {p: HTMLCanvasElement; paper: HTMLCanvasElement} | null = null;
const scratch = () => { if (S) return S; const paper = mk(); const t = paper.getContext('2d')!; const img = t.createImageData(W, H); const d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = nz('pp', x / 120, y / 120) * 14 + nz('pq', x / 3, y / 3) * 10 + nz('pr', x / 28, y / 28) * 8 + (hash(x * 0.7 + y * 13.1) - 0.5) * 12; const v = 236 + n; d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 7; d[i + 3] = 255; }
  t.putImageData(img, 0, 0); S = {p: mk(), paper}; return S; };
const AX = 540, AY = 700;
let CAM = {z: 1, x: 540, y: 1000};
const setCam = (z: number, x: number, y: number) => { CAM = {z, x, y}; };
const cam = (c: Ctx, par = 1) => { const z = 1 + (CAM.z - 1) * par; const cx = CAM.x * par + (1 - par) * 540, cy = CAM.y * par + (1 - par) * 1000; c.setTransform(z, 0, 0, z, AX - cx * z, AY - cy * z); };
// wash: draw on a scratch canvas, composite with a soft blur and a pooled dark rim (pigment gathers at the edge)
const wc = (c: Ctx, draw: (p: Ctx) => void, o: {par?: number; blur?: number; rim?: number; alpha?: number; fog?: string; fogA?: number; halo?: number} = {}) => {
  const {p} = scratch(); const pc = p.getContext('2d')!; pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, W, H); cam(pc, o.par ?? 1); draw(pc);
  if (o.fog) { pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'source-atop'; pc.globalAlpha = o.fogA ?? 0.3; pc.fillStyle = o.fog; pc.fillRect(0, 0, W, H); pc.globalAlpha = 1; pc.globalCompositeOperation = 'source-over'; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.globalAlpha = o.alpha ?? 0.94; const hl = o.halo ?? 0; c.filter = `blur(${o.blur ?? 1.1}px)` + (hl ? ` drop-shadow(${hl}px 0 0 #fff2d8) drop-shadow(-${hl}px 0 0 #fff2d8) drop-shadow(0 ${hl}px 0 #fff2d8) drop-shadow(0 -${hl}px 0 #fff2d8)` : '') + ` drop-shadow(0 0 1.6px rgba(42,31,51,${o.rim ?? 0.5}))`; c.drawImage(p, 0, 0); c.restore(); };
const rgb = (r: number, g: number, b: number) => `rgb(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))})`;
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));
const col = (a: number[]) => rgb(a[0], a[1], a[2]);
// ---------- valley geometry ----------
const HOR = 600, CX = 540, K = 900;
const yAt = (s: number) => HOR + K * s;
const SX = (L: number, s: number) => CX + L * s;
const ROWS = [0.13, 0.19, 0.27, 0.37, 0.49, 0.64, 0.83, 1.08];
type St = {ruin: number; fall: number; storm: number; t: number; wind: number};
const PAL = {leaf: [[70, 150, 70], [120, 180, 80], [48, 118, 62]], leafR: [[150, 130, 96], [170, 150, 100], [120, 100, 80]], wheat: [226, 184, 74], wheatR: [150, 134, 100], water: [74, 160, 200], waterR: [132, 148, 150]};
// ---------- elements ----------
const leafCluster = (p: Ctx, x: number, y: number, r: number, t: number, sd: number, st: St) => { const k = st.ruin; const sw = Math.sin(t * (1.4 + st.wind) + sd) * 3 * r * 0.05 * (1 + st.wind * 2);
  for (let i = 0; i < 3; i++) { const h = hash(sd * 3.1 + i); const base = mix(PAL.leaf[i % 3], PAL.leafR[i % 3], clamp(k * 1.6 - h * 0.4)); p.fillStyle = col(base.map((v) => v * (0.92 + h * 0.16))); p.beginPath(); p.ellipse(x + sw + (i - 1) * r * 0.55, y + (i % 2) * r * 0.3, r * 0.75, r * 0.5, 0.5 * (i - 1) + sw * 0.02, 0, 2 * PI); p.fill(); } };
const grapes = (p: Ctx, x: number, y: number, r: number, t: number, sd: number) => { const sw = Math.sin(t * 1.6 + sd) * r * 0.25; p.fillStyle = '#6a3a8a'; for (let i = 0; i < 7; i++) { const a = (i % 3 - 1) * r * 0.32, b = Math.floor(i / 3) * r * 0.42; p.beginPath(); p.arc(x + a + sw * (b / r), y + b, r * 0.3, 0, 2 * PI); p.fill(); }
  p.fillStyle = 'rgba(255,255,255,0.28)'; p.beginPath(); p.arc(x - r * 0.1 + sw * 0.2, y + r * 0.1, r * 0.1, 0, 2 * PI); p.fill(); };
const arbor = (p: Ctx, bx: number, s: number, st: St, sd: number, side = 1) => { const by = yAt(s); const hP = 330 * s, wP = 128 * s; const fl = st.fall * (0.6 + hash(sd) * 0.8);
  const a1 = fl * 0.55 * (hash(sd * 2) > 0.5 ? 1 : -1), a2 = fl * 0.8 * (hash(sd * 3) > 0.4 ? 1 : -1);
  const top = (px: number, a: number): [number, number] => [px + Math.sin(a) * hP, by - Math.cos(a) * hP * (1 - fl * 0.3)];
  const t1 = top(bx - wP, a1), t2 = top(bx + wP, a2); p.strokeStyle = '#6b4a32'; p.lineWidth = 15 * s; p.lineCap = 'round';
  p.beginPath(); p.moveTo(bx - wP, by); p.lineTo(t1[0], t1[1]); p.stroke(); p.beginPath(); p.moveTo(bx + wP, by); p.lineTo(t2[0], t2[1]); p.stroke();
  const peak = Math.min(t1[1], t2[1]) - 70 * s * (1 - fl); p.lineWidth = 11 * s; p.beginPath(); p.moveTo(t1[0], t1[1]); p.quadraticCurveTo((t1[0] + t2[0]) / 2, peak - 30 * s * (1 - fl) + fl * 90 * s, t2[0], t2[1]); p.stroke();
  const n = 15; for (let i = 0; i <= n; i++) { const u = i / n; const q = (1 - u) * (1 - u), r2 = 2 * (1 - u) * u, w = u * u; const px = q * t1[0] + r2 * (t1[0] + t2[0]) / 2 + w * t2[0]; const py = q * t1[1] + r2 * (peak - 30 * s * (1 - fl) + fl * 90 * s) + w * t2[1];
    const h = hash(sd * 7.7 + i); const drop = fl * (60 + h * 120) * s; if (st.ruin > 0.5 && h < st.ruin * (st.fall > 0.3 ? 0.62 : 0.6)) continue; leafCluster(p, px, py + drop, 40 * s * (0.8 + h * 0.5), st.t, sd + i, st);
    if (i % 3 === 1 && st.ruin < 0.45) grapes(p, px + (h - 0.5) * 20 * s, py + 62 * s + drop, 36 * s, st.t, sd + i); }
  for (const [px, a] of [[bx - wP, a1], [bx + wP, a2]] as [number, number][]) for (let j = 1; j < 4; j++) { const h = hash(sd + j * 5.1 + px); if (st.ruin > 0.5 && h < st.ruin * 0.75) continue; leafCluster(p, px + Math.sin(a) * hP * j / 4, by - Math.cos(a) * hP * j / 4 + fl * 20 * s, 34 * s, st.t, sd + j, st); }
  void side; };
const palm = (p: Ctx, bx: number, s: number, st: St, sd: number) => { const by = yAt(s); const h = 760 * s; const lean = (hash(sd) - 0.5) * 120 * s + Math.sin(st.t * 0.8 + sd) * 6 * s * (1 + st.wind * 3) + st.fall * (hash(sd * 2) - 0.5) * 300 * s;
  p.strokeStyle = col(mix([104, 76, 52], [86, 74, 66], st.ruin)); p.lineWidth = 34 * s; p.lineCap = 'round'; p.beginPath(); p.moveTo(bx, by); p.quadraticCurveTo(bx + lean * 0.2, by - h * 0.5, bx + lean, by - h); p.stroke();
  p.lineWidth = 6 * s; p.strokeStyle = 'rgba(40,30,20,0.35)'; for (let i = 1; i < 9; i++) { const u = i / 9; p.beginPath(); p.moveTo(bx + lean * u * u - 17 * s, by - h * u); p.lineTo(bx + lean * u * u + 17 * s, by - h * u - 8 * s); p.stroke(); }
  const tx = bx + lean, ty = by - h; const nF = 9; for (let i = 0; i < nF; i++) { const a = -PI + (i / (nF - 1)) * PI; const sw = Math.sin(st.t * (1.2 + st.wind * 2) + i + sd) * 0.08 * (1 + st.wind * 2); const L = 270 * s * (0.8 + hash(sd + i) * 0.4) * (st.ruin > 0.5 ? 0.8 : 1);
    const ex = tx + Math.cos(a + sw) * L, ey = ty + Math.sin(a + sw) * L * 0.55 + L * 0.28 + st.ruin * 60 * s; const c1x = tx + Math.cos(a + sw) * L * 0.5, c1y = ty + Math.sin(a + sw) * L * 0.55 - 50 * s;
    p.fillStyle = col(mix(PAL.leaf[i % 3], PAL.leafR[i % 3], st.ruin * 1.2)); p.beginPath(); p.moveTo(tx, ty); p.quadraticCurveTo(c1x, c1y - 24 * s, ex, ey); p.quadraticCurveTo(c1x, c1y + 22 * s, tx, ty); p.fill(); }
  if (st.ruin < 0.5) { p.fillStyle = '#c0762a'; for (let i = 0; i < 6; i++) { p.beginPath(); p.ellipse(tx + (i - 2.5) * 11 * s, ty + 28 * s + (i % 2) * 8 * s, 9 * s, 14 * s, 0, 0, 2 * PI); p.fill(); } } };
const wheat = (p: Ctx, bx: number, s: number, st: St, sd: number) => { const by = yAt(s); for (let i = 0; i < 6; i++) { const x = bx + (i - 2.5) * 34 * s + (hash(sd + i) - 0.5) * 20 * s; const hh = (110 + hash(sd * 2 + i) * 40) * s; const sw = Math.sin(st.t * (1.6 + st.wind * 2) + i * 0.8 + sd) * 14 * s * (1 + st.wind * 2) + st.ruin * 40 * s;
    p.strokeStyle = col(mix([160, 150, 70], [130, 120, 96], st.ruin)); p.lineWidth = 5 * s; p.beginPath(); p.moveTo(x, by); p.quadraticCurveTo(x + sw * 0.3, by - hh * 0.6, x + sw, by - hh); p.stroke();
    p.fillStyle = col(mix(PAL.wheat, PAL.wheatR, st.ruin)); for (let j = 0; j < 5; j++) { p.beginPath(); p.ellipse(x + sw + (j % 2 ? 4 : -4) * s, by - hh - j * 10 * s + 8 * s, 6 * s, 12 * s, (j % 2 ? 0.3 : -0.3) + sw * 0.01, 0, 2 * PI); p.fill(); } } };
const reed = (p: Ctx, x: number, y: number, s: number, t: number, sd: number) => { for (let i = 0; i < 5; i++) { const sw = Math.sin(t * 1.5 + sd + i) * 12 * s; p.strokeStyle = rgb(70 + hash(sd + i) * 40, 130 + hash(sd * 2 + i) * 40, 70); p.lineWidth = 8 * s; p.lineCap = 'round'; p.beginPath(); p.moveTo(x + i * 14 * s, y); p.quadraticCurveTo(x + i * 14 * s + sw * 0.3, y - 80 * s, x + i * 14 * s + sw, y - (130 + hash(sd + i) * 90) * s); p.stroke(); } };
const river = (p: Ctx, st: St) => { const k = st.ruin; const c1 = col(mix(PAL.water, PAL.waterR, k)), c2 = col(mix([170, 220, 240], [190, 170, 140], k));
  p.fillStyle = c1; p.beginPath(); p.moveTo(CX - 12, HOR); p.lineTo(CX + 12, HOR); p.lineTo(CX + 330, yAt(2.6)); p.lineTo(CX - 330, yAt(2.6)); p.closePath(); p.fill();
  p.strokeStyle = c2; p.lineCap = 'round'; for (let i = 0; i < 26; i++) { const ph = (st.t * 0.22 + hash(i) ) % 1; const s = 0.08 + ph * 1.1; const L = (hash(i * 3.3) - 0.5) * 150; const x = SX(L, s), y = yAt(s); p.lineWidth = 5 * s + 1; p.globalAlpha = Math.sin(ph * PI) * (0.8 - k * 0.5); p.beginPath(); p.moveTo(x - 40 * s, y); p.quadraticCurveTo(x, y - 7 * s, x + 40 * s, y); p.stroke(); } p.globalAlpha = 1; };
const bridge = (p: Ctx, s: number) => { const y = yAt(s); p.fillStyle = '#9a7048'; p.beginPath(); p.moveTo(CX - 170 * s, y - 6 * s); p.lineTo(CX + 170 * s, y - 6 * s); p.lineTo(CX + 190 * s, y + 18 * s); p.lineTo(CX - 190 * s, y + 18 * s); p.closePath(); p.fill(); p.strokeStyle = 'rgba(60,40,25,0.5)'; p.lineWidth = 3 * s; for (let i = -6; i <= 6; i++) { p.beginPath(); p.moveTo(CX + i * 28 * s, y - 6 * s); p.lineTo(CX + i * 28 * s + 4 * s, y + 18 * s); p.stroke(); } };
// ---------- sky + backdrop ----------
const SKY = {lush: [[116, 184, 226], [252, 226, 176], [252, 214, 160]], storm: [[26, 30, 58], [58, 62, 96], [96, 90, 110]], ruin: [[150, 150, 160], [214, 200, 186], [226, 208, 184]], dawn: [[120, 150, 210], [252, 196, 150], [255, 214, 140]]};
const sky = (c: Ctx, A: number[][], t: number, cloudsK = 1) => { c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(0, 0, 0, HOR + 120); g.addColorStop(0, col(A[0])); g.addColorStop(0.55, col(A[1])); g.addColorStop(1, col(A[2])); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.filter = 'blur(14px)'; for (let i = 0; i < 9; i++) { const x = ((i * 290 + t * (10 + i * 2)) % 1700) - 300, y = 150 + (i % 4) * 110; c.fillStyle = `rgba(255,255,255,${0.5 * cloudsK})`; c.beginPath(); c.ellipse(x, y, 190, 36, 0, 0, 2 * PI); c.ellipse(x + 90, y - 20, 130, 36, 0, 0, 2 * PI); c.fill(); } c.restore(); };
const hills = (c: Ctx, st: St, A: number[][]) => { const far = mix([150, 180, 200], [170, 168, 170], st.ruin), near = mix([120, 170, 150], [150, 146, 128], st.ruin);
  wc(c, (p) => { p.fillStyle = col(far); p.beginPath(); p.moveTo(-800, HOR + 50); for (let x = -800; x <= 1900; x += 90) p.lineTo(x, HOR - 80 - 70 * Math.abs(Math.sin(x / 300 + 1)) - 24 * Math.sin(x / 80)); p.lineTo(1900, HOR + 50); p.fill(); }, {par: 0.85, blur: 5, rim: 0.2});
  wc(c, (p) => { p.fillStyle = col(near); p.beginPath(); p.moveTo(-800, HOR + 60); for (let x = -800; x <= 1900; x += 70) p.lineTo(x, HOR - 20 - 50 * Math.abs(Math.sin(x / 220 + 3)) - 16 * Math.sin(x / 60)); p.lineTo(1900, HOR + 60); p.fill(); }, {par: 0.92, blur: 3, rim: 0.25}); void A; };
const groundWash = (c: Ctx, st: St) => { const g1 = mix([132, 184, 98], [158, 144, 112], st.ruin), g2 = mix([86, 140, 74], [120, 108, 88], st.ruin);
  wc(c, (p) => { const g = p.createLinearGradient(0, HOR, 0, yAt(1.5)); g.addColorStop(0, col(g1)); g.addColorStop(1, col(g2)); p.fillStyle = g; p.fillRect(-900, HOR, 2900, 3600); }, {blur: 2, rim: 0.1});
  wc(c, (p) => { p.fillStyle = 'rgba(214,176,120,0.85)'; const y = yAt(0.72); p.fillRect(-900, y - 14, 2900, 44); }, {blur: 2, rim: 0.12}); };
// ---------- characters ----------
const man = (x: number, s: number, face: number, t: number, ex: Partial<Pose> = {}): Pose => ({x, y: yAt(s), s: 440 * s, face, lean: 0.04, hip: 0, head: 0.04, aF: 0.2, eF: 0.4, aN: 0.15, eN: 0.5, breath: Math.sin(t * 1.7 + x), wear: 'kuf', tail: 0.3 * Math.sin(t * 1.3), hem: 0.005 * Math.sin(t * 1.1), detail: 2, build: 1.05, ...ex});
const RICH = {body: '#c8792a', rim: '#f0b658'}, FRIEND = {body: '#3a4f9a', rim: '#8aa0e0'};
const drawM = (p: Ctx, pose: Pose, pt: {body: string; rim: string}) => drawFigure(p, pose, {body: pt.body, rim: pt.rim, rimW: 2});
type Item = {s: number; draw: (p: Ctx) => void};
// the valley: rows painted far -> near, items (characters) inserted by depth
const valley = (c: Ctx, st: St, A: number[][], items: Item[] = []) => {
  sky(c, A, st.t, 1 - st.ruin * 0.4 - st.storm * 0.7); hills(c, st, A); groundWash(c, st);
  wc(c, (p) => river(p, st), {blur: 1.2, rim: 0.25});
  const pending = items.slice().sort((a, b) => a.s - b.s); const fogC = col(mix([250, 230, 190], [200, 190, 190], st.ruin + st.storm));
  ROWS.forEach((s, ri) => { const fogA = clamp(0.62 - s * 0.6) * (1 - st.ruin * 0.6);
    while (pending.length && pending[0].s <= s) { const it = pending.shift()!; wc(c, it.draw, {blur: 0.7, rim: 0.7, halo: 4}); }
    if (Math.abs(s - 0.64) < 0.01) wc(c, (p) => bridge(p, 0.72), {blur: 1, rim: 0.4});
    wc(c, (p) => { for (const L of [-1000, 1000]) if (ri % 2 === 0 || s < 0.3) palm(p, SX(L * (1 - (ri % 3) * 0.08), s), s, st, ri * 3 + L);
      for (const L of [-300, 300, -640, 640]) arbor(p, SX(L, s), s, st, ri * 11 + L * 0.01, Math.sign(L));
      for (const L of [-170, 170]) wheat(p, SX(L, s), s, st, ri * 5 + L);
    }, {blur: 1 + (1 - s) * 1.4, rim: 0.4, fog: fogC, fogA}); });
  for (const it of pending) wc(c, it.draw, {blur: 0.7, rim: 0.7, halo: 4}); };
// fx
const rain = (c: Ctx, t: number, k: number) => { c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = `rgba(210,225,255,${0.55 * k})`; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 160; i++) { const x = (hash(i * 1.3) * 1400 - 150 + t * 260) % 1300 - 100, y = ((hash(i * 2.7) * 2200 + t * 1500) % 2200) - 150; c.moveTo(x, y); c.lineTo(x - 26, y + 90); } c.stroke(); };
const motes = (c: Ctx, t: number, col2: string, n = 40, up = 1) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col2; for (let i = 0; i < n; i++) { const x = (hash(i * 3.3) * 1200 + Math.sin(t * 0.6 + i) * 40 + t * 12) % 1160 - 40, y = ((hash(i * 5.1) * 1800 - t * 24 * up) % 1800 + 1800) % 1800; c.globalAlpha = 0.3 + 0.4 * hash(i); c.beginPath(); c.arc(x, y, 2 + hash(i * 9) * 4, 0, 2 * PI); c.fill(); } c.globalAlpha = 1; };
const rays = (c: Ctx, t: number, a: number, k = 1) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 7; i++) { const x0 = 120 + i * 150 + Math.sin(t * 0.3 + i) * 20; const g = c.createLinearGradient(x0, 0, x0 + 220, 1100); g.addColorStop(0, `rgba(255,236,170,${0.28 * a * k})`); g.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 90, 0); c.lineTo(x0 + 420, 1200); c.lineTo(x0 + 180, 1200); c.closePath(); c.fill(); } c.restore(); };
const fgLeaves = (c: Ctx, t: number, st: St, a = 1) => { wc(c, (p) => { p.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1; const x = side > 0 ? 1100 - (i * 26) : -20 + i * 26, y = 80 + i * 90 + Math.sin(t * 1.2 + i) * 14; const r = 150 + hash(i) * 70; p.fillStyle = col(mix(PAL.leaf[i % 3], PAL.leafR[i % 3], st.ruin)); p.globalAlpha = 0.9 * a; p.beginPath(); p.ellipse(x, y, r, r * 0.38, side * (0.5 + Math.sin(t + i) * 0.06), 0, 2 * PI); p.fill(); } p.globalAlpha = 1; }, {par: 0, blur: 5, rim: 0.2, alpha: 0.9}); };
const ST = (t: number, o: Partial<St> = {}): St => ({ruin: 0, fall: 0, storm: 0, t, wind: 0, ...o});
// ---------- shots ----------
type Shot = {a: number; b: number; draw: (c: Ctx, t: number, u: number) => void};
const walkPhase = (x: number) => x / 26;
const SH: Shot[] = [
  // 1 hook: dolly forward through the arbor corridor beside the river, grapes swaying
  {a: 0, b: 2.2, draw: (c, t, u) => { setCam(lerp(1.15, 2.1, eio(u)), 540, lerp(980, 920, u)); valley(c, ST(t), SKY.lush); rays(c, t, 1); fgLeaves(c, t, ST(t)); motes(c, t, 'rgba(255,240,190,1)', 30); }},
  // 2 hook: rise to the whole valley in golden light
  {a: 2.2, b: 5.1, draw: (c, t, u) => { setCam(lerp(1.0, 1.0, u), 540, lerp(1200, 880, eio(u))); valley(c, ST(t), SKY.lush); rays(c, t, 0.8); motes(c, t, 'rgba(255,240,190,1)', 30); }},
  // 3 grape bunches close
  {a: 5.1, b: 8.0, draw: (c, t, u) => { setCam(lerp(2.6, 2.9, u), lerp(300, 440, eio(u)), lerp(1120, 1060, u)); valley(c, ST(t), SKY.lush); fgLeaves(c, t, ST(t), 0.8); }},
  // 4 palms circling the gardens: pan
  {a: 8.0, b: 10.8, draw: (c, t, u) => { setCam(1.5, lerp(180, 900, eio(u)), lerp(760, 700, u)); valley(c, ST(t, {wind: 0.1}), SKY.lush); motes(c, t, 'rgba(255,255,255,1)', 18); }},
  // 5 crops between
  {a: 10.8, b: 13.0, draw: (c, t, u) => { setCam(lerp(2.0, 2.4, u), lerp(470, 610, u), 1260); valley(c, ST(t, {wind: 0.15}), SKY.lush); }},
  // 6 the river flows between them (low, moving forward)
  {a: 13.0, b: 14.8, draw: (c, t, u) => { setCam(lerp(1.6, 2.2, eio(u)), 540, lerp(1330, 1180, u)); valley(c, ST(t), SKY.lush); wc(c, (p) => { reed(p, 300, 1500, 1, t, 1); reed(p, 700, 1500, 1, t, 2); }, {blur: 1.2}); }},
  // 7 two men walk across the bridge, talking (profile tracking)
  {a: 14.8, b: 17.3, draw: (c, t, u) => { const x = lerp(220, 640, u); setCam(1.8, x + 80, 1000); const s = 0.72; const it: Item[] = [
      {s: 0.71, draw: (p) => drawM(p, man(x - 110, s, 1, t, {walk: walkPhase(x), wamt: 1, aN: 0.5 * Math.sin(t * 4), eN: 0.5, aF: 1.0, eF: 0.4, hN: 'open'}), FRIEND)},
      {s: 0.72, draw: (p) => drawM(p, man(x + 70, s, 1, t, {walk: walkPhase(x) + 1.3, wamt: 1, aN: 1.1 + 0.2 * Math.sin(t * 3), eN: 0.3, aF: 0.4, eF: 0.4, lean: -0.03, wear: 'tur'}), RICH)}];
    valley(c, ST(t), SKY.lush, it); }},
  // 8 the boast: he spreads his arms to the gardens (close)
  {a: 17.3, b: 20.1, draw: (c, t, u) => { setCam(lerp(1.9, 2.2, eio(u)), 520, 1000); const open = sm(0, 0.6, u); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(500, 0.72, 1, t, {wear: 'tur', lean: -0.05 - 0.04 * open, head: -0.1 * open, aN: lerp(0.2, 2.4, open), eN: lerp(0.5, 0.15, open), aF: lerp(0.2, 2.2, open), eF: 0.2, hN: 'open', hF: 'open'}), RICH)},
      {s: 0.7, draw: (p) => drawM(p, man(310, 0.7, 1, t, {aN: 0.15, eN: 0.5, head: 0.08}), FRIEND)}]; valley(c, ST(t), SKY.lush, it); }},
  // 9 he walks to the arbor gate, head high
  {a: 20.1, b: 22.6, draw: (c, t, u) => { const x = lerp(160, 700, eio(u)); setCam(1.9, x + 60, 1000); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(x, 0.72, 1, t, {wear: 'tur', walk: walkPhase(x), wamt: 1, lean: -0.06, head: -0.12, aN: 0.5 * Math.sin(t * 4.4), eN: 0.3, aF: -0.5 * Math.sin(t * 4.4), eF: 0.3}), RICH)}]; valley(c, ST(t), SKY.lush, it); fgLeaves(c, t, ST(t), 0.7); }},
  // 10 he stands under the arbor, arms wide; low angle: "I do not think this will ever perish"
  {a: 22.6, b: 25.6, draw: (c, t, u) => { setCam(lerp(1.7, 2.0, u), 540, lerp(1100, 1000, u)); const it: Item[] = [{s: 0.86, draw: (p) => drawM(p, man(540, 0.86, 1, t, {wear: 'tur', lean: -0.07, head: -0.16, aN: 2.5, eN: 0.1, aF: 2.3, eF: 0.15, hN: 'open', hF: 'open'}), RICH)}]; valley(c, ST(t, {wind: 0.05}), SKY.lush, it); rays(c, t, 1, 0.9); motes(c, t, 'rgba(255,240,190,1)', 24); }},
  // 11 the friend, calm, hand raised
  {a: 25.6, b: 28.7, draw: (c, t, u) => { setCam(lerp(2.1, 2.3, u), 480, 1020); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(470, 0.72, -1, t, {aN: lerp(0.4, 1.5, sm(0, 0.4, u)), eN: 0.7, hN: 'point', head: 0.02, aF: 0.2, eF: 0.5}), FRIEND)}]; valley(c, ST(t), SKY.lush, it); }},
  // 12 the rich man listens, turning away
  {a: 28.7, b: 31.5, draw: (c, t, u) => { setCam(lerp(2.2, 2.0, u), 600, 1010); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(600, 0.72, 1, t, {wear: 'tur', lean: -0.04, head: -0.1 + 0.2 * u, aN: 0.3, eN: 0.9, aF: 0.2, eF: 0.8}), RICH)}]; valley(c, ST(t), SKY.lush, it); }},
  // 13 both: the friend points to the garden, then opens his palm
  {a: 31.5, b: 34.5, draw: (c, t, u) => { setCam(lerp(1.35, 1.55, u), 540, 1010); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(400, 0.72, 1, t, {aN: lerp(0.5, 1.7, sm(0, 0.5, u)), eN: 0.4, hN: lerp(0, 1, u) < 0.5 ? 'point' : 'open', aF: 0.3, eF: 0.4}), FRIEND)},
      {s: 0.72, draw: (p) => drawM(p, man(690, 0.72, -1, t, {wear: 'tur', head: 0.1, aN: 0.2, eN: 0.5}), RICH)}]; valley(c, ST(t), SKY.lush, it); }},
  // 14 "Ma sha Allah" glowing over the garden (overlay text); the valley blooms with light
  {a: 34.5, b: 38.9, draw: (c, t, u) => { setCam(lerp(1.0, 1.25, eio(u)), 540, lerp(960, 900, u)); valley(c, ST(t), SKY.dawn); rays(c, t, 1.2, 1); motes(c, t, 'rgba(255,250,210,1)', 50); const g = c.createRadialGradient(540, 760, 20, 540, 760, 640); g.addColorStop(0, 'rgba(255,240,190,0.55)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = g; c.fillRect(0, 0, W, H); }},
  // 15 the two men at the river, quiet sunset: "there is no power except with Allah"
  {a: 38.9, b: 43.6, draw: (c, t, u) => { setCam(lerp(1.15, 1.3, u), 540, 1010); const it: Item[] = [{s: 0.72, draw: (p) => drawM(p, man(400, 0.72, 1, t, {aN: 0.2, eN: 0.5}), FRIEND)}, {s: 0.72, draw: (p) => drawM(p, man(640, 0.72, -1, t, {wear: 'tur', head: 0.12, aN: 0.15, eN: 0.5}), RICH)}]; valley(c, ST(t), SKY.dawn, it); rays(c, t, 0.7); }},
  // 16 night: the storm breaks over the valley (short: the calamity of the night)
  {a: 43.6, b: 44.9, draw: (c, t, u) => { const fl = (t > 43.9 && t < 44.05) || (t > 44.5 && t < 44.6) ? 1 : 0; setCam(lerp(1.0, 1.12, u), 540, 880); valley(c, ST(t, {storm: 1, wind: 1.2, fall: 0.25 * u}), SKY.storm); rain(c, t, 1); if (fl) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(235,240,255,0.7)'; c.fillRect(0, 0, W, H); } }},
  // 17a grey dawn: the gardens in ruin (wide, "then came the morning")
  {a: 44.9, b: 47.2, draw: (c, t, u) => { setCam(lerp(1.0, 1.15, eio(u)), lerp(700, 520, u), 900); valley(c, ST(t, {ruin: 1, fall: 1, wind: 0.2}), SKY.ruin); motes(c, t, 'rgba(120,110,100,1)', 30, -0.4); wc(c, (p) => { for (let i = 0; i < 5; i++) { const x = ((t * 80 + i * 260) % 1500) - 200, y = 420 + i * 40 + Math.sin(t * 2 + i) * 12; p.fillStyle = INK; p.beginPath(); p.ellipse(x, y, 16, 6, 0, 0, 2 * PI); p.fill(); p.beginPath(); p.moveTo(x - 4, y); p.quadraticCurveTo(x - 20, y - 18 * Math.sin(t * 14 + i), x - 36, y - 6); p.quadraticCurveTo(x - 20, y, x - 4, y); p.fill(); } }, {par: 0, blur: 0.5}); }},
  // 17b close sweep over the fallen trellises
  {a: 47.2, b: 49.7, draw: (c, t, u) => { setCam(lerp(1.7, 1.45, u), lerp(300, 700, eio(u)), 1180); valley(c, ST(t, {ruin: 1, fall: 1, wind: 0.3}), SKY.ruin); motes(c, t, 'rgba(120,110,100,1)', 30, -0.4); }},
  // 18 he kneels in the ruined garden among fallen trellises
  {a: 49.7, b: 52.5, draw: (c, t, u) => { setCam(lerp(1.7, 2.0, u), 540, 1060); const it: Item[] = [{s: 0.8, draw: (p) => drawM(p, man(540, 0.8, 1, t, {wear: 'tur', hip: 1, lean: 0.35, head: 0.25, aN: 1.1, eN: 1.5, aF: 1.0, eF: 1.5, hN: 'fist', hF: 'fist'}), {body: '#7a4a28', rim: '#c9955a'})}]; valley(c, ST(t, {ruin: 1, fall: 1}), SKY.ruin, it); motes(c, t, 'rgba(120,110,100,1)', 20, -0.4); }},
  // 19 close: wringing his hands (arms rub together)
  {a: 52.5, b: 55.7, draw: (c, t, u) => { setCam(lerp(2.6, 3.0, u), 540, 1050); const w = Math.sin(t * 7) * 0.12; const it: Item[] = [{s: 0.8, draw: (p) => drawM(p, man(540, 0.8, 1, t, {wear: 'tur', hip: 1, lean: 0.3, head: 0.3, aN: 1.3 + w, eN: 1.7, aF: 1.25 - w, eF: 1.7, hN: 'fist', hF: 'fist'}), {body: '#7a4a28', rim: '#c9955a'})}]; valley(c, ST(t, {ruin: 1, fall: 1}), SKY.ruin, it); }},
  // 20 pull back: a small figure alone in the huge ruin
  {a: 55.7, b: 58.3, draw: (c, t, u) => { setCam(lerp(1.5, 0.95, eio(u)), 540, lerp(1100, 960, u)); const it: Item[] = [{s: 0.66, draw: (p) => drawM(p, man(540, 0.66, 1, t, {wear: 'tur', hip: 1, lean: 0.3, head: 0.3, aN: 1.3, eN: 1.7, aF: 1.2, eF: 1.7, hN: 'fist', hF: 'fist'}), {body: '#7a4a28', rim: '#c9955a'})}]; valley(c, ST(t, {ruin: 1, fall: 1}), SKY.ruin, it); }},
  // 21 the empty path, wind and dust
  {a: 58.3, b: 60.6, draw: (c, t, u) => { setCam(lerp(1.3, 1.1, u), 540, lerp(1250, 1100, u)); valley(c, ST(t, {ruin: 1, fall: 1, wind: 0.6}), SKY.ruin); motes(c, t, 'rgba(130,115,100,1)', 40, -0.3); }},
  // 22 answer: the garden alive again at sunrise (rhymes with the opening)
  {a: 60.6, b: 64.2, draw: (c, t, u) => { setCam(lerp(1.1, 1.9, eio(u)), 540, lerp(960, 920, u)); valley(c, ST(t), SKY.dawn); rays(c, t, 1.1); fgLeaves(c, t, ST(t), 0.8); motes(c, t, 'rgba(255,245,200,1)', 40); }},
  // 23 slow pull back over the lush valley
  {a: 64.2, b: DUR, draw: (c, t, u) => { setCam(lerp(1.5, 1.0, eio(u)), 540, lerp(900, 880, u)); valley(c, ST(t), SKY.dawn); rays(c, t, 1, 1); motes(c, t, 'rgba(255,245,200,1)', 50); }},
];
export const renderFrame = (c: Ctx, t: number) => {
  const sh = SH.find((s) => t >= s.a && t < s.b) ?? (t < SH[0].b ? SH[0] : t < SH[2].a ? SH[1] : SH[SH.length - 1]); const u = clamp((t - sh.a) / (sh.b - sh.a));
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#f4ecdc'; c.fillRect(0, 0, W, H); sh.draw(c, t, u);
  c.setTransform(1, 0, 0, 1, 0, 0);
  // paper granulation + soft pigment blooms + vignette
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.6; c.drawImage(scratch().paper, 0, 0); c.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const x = hash(i * 7.1) * W, y = hash(i * 3.3) * H, r = 260 + hash(i) * 260; const g = c.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, 'rgba(120,150,190,0.10)'); g.addColorStop(1, 'rgba(120,150,190,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(540, 860, 560, 540, 960, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(36,24,44,0.34)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  const since = t - sh.a; if (sh.a > 0 && since < 0.1) { c.fillStyle = `rgba(255,248,230,${0.3 * (1 - since / 0.1)})`; c.fillRect(0, 0, W, H); }
};
void seg; void eout;
