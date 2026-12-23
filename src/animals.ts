// 2026-12-22 own 2D quadruped rig (cat, cow, wolf, sheep) for Noor Shorts. Side view, faces +1 (right) or -1.
// Units: body length L = 1 (scaled by s px). Ground at y = 0, up = negative. Diagonal-pair gait driven by a phase that the
// caller derives from distance travelled (no foot sliding), tapered two-segment legs that fold for sit / lie, spring tail and
// head angle (turn back to look at a rider), breathing, thinness (cat starving), and a chest-heave for speech.
import {clamp, lerp} from './lib';
export type Kind = 'cat' | 'cow' | 'wolf' | 'sheep';
export type Beast = {
  kind: Kind; x: number; y: number; s: number; face: number;
  walk?: number; wamt?: number;        // gait phase (rad) and stride 0..1 (1 = trot / run)
  run?: number;                        // 0..1 gallop stretch (wolf leap)
  sit?: number; lie?: number;          // 0..1
  head?: number;                       // head pitch (+ down) rad
  look?: number;                       // 0..1 head turned back over the shoulder
  tail?: number;                       // tail swing -1..1
  breath?: number; thin?: number;      // -1..1 ; 0..1
  speak?: number;                      // 0..1 jaw / chest pulse
  carry?: boolean;                     // wolf carrying a sheep in its jaws (drawn by caller at mouthPt)
};
type V = [number, number];
const CFG: Record<Kind, {leg: number; rx: number; ry: number; neck: V; head: number; snout: number; tailL: number; legW: number; hoof: boolean}> = {
  cat: {leg: 0.27, rx: 0.4, ry: 0.15, neck: [0.36, -0.12], head: 0.15, snout: 0.05, tailL: 0.75, legW: 0.045, hoof: false},
  cow: {leg: 0.42, rx: 0.52, ry: 0.25, neck: [0.48, -0.05], head: 0.15, snout: 0.16, tailL: 0.55, legW: 0.07, hoof: true},
  wolf: {leg: 0.4, rx: 0.45, ry: 0.17, neck: [0.42, -0.1], head: 0.13, snout: 0.17, tailL: 0.5, legW: 0.05, hoof: false},
  sheep: {leg: 0.26, rx: 0.4, ry: 0.22, neck: [0.38, -0.08], head: 0.1, snout: 0.09, tailL: 0.12, legW: 0.035, hoof: true},
};
const ell = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), a, 0, Math.PI * 2); c.fill(); };
const seg2 = (c: CanvasRenderingContext2D, a: V, b: V, w0: number, w1: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1e-4; const nx = -dy / d, ny = dx / d;
  c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0); c.lineTo(b[0] + nx * w1, b[1] + ny * w1); c.lineTo(b[0] - nx * w1, b[1] - ny * w1); c.lineTo(a[0] - nx * w0, a[1] - ny * w0); c.closePath(); c.fill();
  ell(c, a[0], a[1], w0, w0); ell(c, b[0], b[1], w1, w1);
};
export const beastPts = (b: Beast) => {
  const k = CFG[b.kind]; const sit = clamp(b.sit ?? 0), lie = clamp(b.lie ?? 0); const br = b.breath ?? 0; const run = clamp(b.run ?? 0);
  const bodyY = -(k.leg * (1 - 0.75 * lie) + k.ry * (1 - 0.35 * lie)) - 0.006 * br;
  const tilt = -0.45 * sit * (1 - lie) + 0.05 * run * Math.sin((b.walk ?? 0) * 2);
  const head: V = [k.neck[0] + k.head * 0.6, bodyY + k.neck[1] - k.head * 0.9 + 0.1 * lie];
  return {k, bodyY, tilt, head, sit, lie, run};
};
export const mouthPt = (b: Beast): V => { const p = beastPts(b); const lk = clamp(b.look ?? 0); const hx = lerp(p.head[0], p.head[0] - 0.12, lk); return [b.x + (hx + p.k.snout * 0.9 * (1 - 2 * lk)) * b.s * b.face, b.y + (p.head[1] + 0.05) * b.s]; };
export const drawBeast = (c: CanvasRenderingContext2D, b: Beast, body: string, dark: string, accent?: string) => {
  const p = beastPts(b); const k = p.k; const br = b.breath ?? 0; const ph = b.walk ?? 0, wa = clamp(b.wamt ?? 0) * (1 - p.lie) * (1 - p.sit); const th = b.thin ?? 0;
  c.save(); c.translate(b.x, b.y); c.scale(b.s * b.face, b.s);
  const legs: {hip: V; ph: number; front: boolean; far: boolean}[] = [
    {hip: [k.rx * 0.62, p.bodyY + k.ry * 0.3], ph: ph, front: true, far: true},
    {hip: [-k.rx * 0.62, p.bodyY + k.ry * 0.3], ph: ph + Math.PI, front: false, far: true},
    {hip: [k.rx * 0.62, p.bodyY + k.ry * 0.3], ph: ph + Math.PI, front: true, far: false},
    {hip: [-k.rx * 0.62, p.bodyY + k.ry * 0.3], ph: ph, front: false, far: false},
  ];
  const rot = (v: V): V => { const a = p.tilt, cx = 0, cy = p.bodyY; const x = v[0] - cx, y = v[1] - cy; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; };
  const leg = (L: typeof legs[0], col: string) => {
    c.fillStyle = col; const hip = rot(L.hip);
    const sw = Math.sin(L.ph) * (0.32 + 0.35 * p.run) * wa; const lift = Math.max(0, Math.cos(L.ph)) * 0.09 * wa;
    let foot: V = [hip[0] + Math.sin(sw) * k.leg, -lift];
    if (!L.front && p.sit > 0) foot = [lerp(foot[0], hip[0] + 0.12, p.sit), lerp(foot[1], 0, p.sit)];
    if (p.lie > 0) foot = [lerp(foot[0], hip[0] + (L.front ? 0.22 : 0.1), p.lie), lerp(foot[1], 0, p.lie)];
    const d = Math.hypot(foot[0] - hip[0], foot[1] - hip[1]); const half = k.leg * 0.52; const bend = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
    const mx = (hip[0] + foot[0]) / 2, my = (hip[1] + foot[1]) / 2; const nx = -(foot[1] - hip[1]) / (d || 1), ny = (foot[0] - hip[0]) / (d || 1);
    const dirK = L.front ? 1 : -1; const knee: V = [mx + nx * bend * dirK, my + ny * bend * dirK];
    seg2(c, hip, knee, k.legW * 1.25, k.legW * 0.8); seg2(c, knee, foot, k.legW * 0.8, k.legW * 0.6);
    if (k.hoof) { c.fillStyle = dark; ell(c, foot[0] + 0.01, foot[1] - 0.01, k.legW * 0.75, k.legW * 0.55); } else ell(c, foot[0] + 0.02, foot[1] - 0.012, k.legW * 0.9, k.legW * 0.5);
  };
  legs.filter((l) => l.far).forEach((l) => leg(l, dark));
  // tail (spring-swung)
  const tw = b.tail ?? 0; c.strokeStyle = body; c.lineCap = 'round';
  const t0 = rot([-k.rx * 0.95, p.bodyY - k.ry * 0.4]);
  if (b.kind === 'cat') { c.lineWidth = 0.05; c.beginPath(); c.moveTo(t0[0], t0[1]); c.bezierCurveTo(t0[0] - 0.35, t0[1] + 0.05 - 0.1 * tw, t0[0] - 0.45 + 0.15 * tw, t0[1] - 0.45, t0[0] - 0.3 + 0.2 * tw, t0[1] - 0.62 + 0.1 * Math.abs(tw)); c.stroke(); }
  else if (b.kind === 'wolf') { c.fillStyle = body; c.beginPath(); c.moveTo(t0[0], t0[1] - 0.04); c.quadraticCurveTo(t0[0] - 0.3, t0[1] + 0.02 + 0.1 * tw, t0[0] - 0.45, t0[1] + 0.25 + 0.12 * tw - 0.25 * p.run); c.quadraticCurveTo(t0[0] - 0.2, t0[1] + 0.16, t0[0], t0[1] + 0.06); c.fill(); }
  else if (b.kind === 'cow') { c.lineWidth = 0.025; c.beginPath(); c.moveTo(t0[0], t0[1]); c.quadraticCurveTo(t0[0] - 0.12 - 0.1 * tw, t0[1] + 0.2, t0[0] - 0.08 - 0.12 * tw, t0[1] + 0.48); c.stroke(); c.fillStyle = dark; ell(c, t0[0] - 0.08 - 0.12 * tw, t0[1] + 0.5, 0.035, 0.06); }
  else { c.fillStyle = body; ell(c, t0[0] - 0.02, t0[1] + 0.06, 0.06, 0.08); }
  // body
  c.fillStyle = body; c.save(); c.translate(0, p.bodyY); c.rotate(p.tilt);
  const ry = k.ry * (1 - 0.3 * th) * (1 + 0.03 * br);
  if (b.kind === 'sheep') { for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; ell(c, Math.cos(a) * k.rx * 0.82, Math.sin(a) * ry * 0.82, 0.12, 0.11); } ell(c, 0, 0, k.rx * 0.85, ry * 0.9); }
  else if (b.kind === 'cow') { ell(c, 0, 0, k.rx, ry); ell(c, k.rx * 0.55, -ry * 0.25, 0.2, ry * 0.95); ell(c, -k.rx * 0.6, -ry * 0.1, 0.2, ry * 0.9); c.fillStyle = dark; ell(c, -0.12, ry * 0.85, 0.08, 0.05); c.fillStyle = body; }
  else if (b.kind === 'wolf') { ell(c, 0, 0, k.rx, ry); ell(c, k.rx * 0.5, -ry * 0.15, 0.2, ry * 1.25); // ruff
    c.beginPath(); c.moveTo(k.rx * 0.3, -ry * 1.1); for (let i = 0; i < 6; i++) c.lineTo(k.rx * (0.35 - i * 0.12), -ry * (1.05 + (i % 2) * 0.18)); c.lineTo(-k.rx * 0.5, -ry * 0.6); c.closePath(); c.fill(); }
  else { ell(c, 0, 0, k.rx, ry); ell(c, k.rx * 0.6, -ry * 0.2, 0.14, ry * 1.05); if (th > 0.2) { c.fillStyle = dark; c.globalAlpha = th * 0.5; for (let i = 0; i < 4; i++) { c.fillRect(-0.05 + i * 0.07, -ry * 0.6, 0.018, ry * 1.1); } c.globalAlpha = 1; c.fillStyle = body; } }
  c.restore();
  // neck + head
  const lk = clamp(b.look ?? 0); const hp = b.head ?? 0; const sp = b.speak ?? 0;
  const nb = rot([k.neck[0] - 0.05, p.bodyY + k.neck[1] * 0.3]);
  const hx = lerp(p.head[0], p.head[0] - 0.12, lk), hy = p.head[1] + hp * 0.12 + (b.kind === 'cow' ? 0.07 : 0);
  c.fillStyle = body; seg2(c, nb, [hx, hy], k.ry * 0.75, k.head * 0.7);
  c.save(); c.translate(hx, hy); c.scale(1 - 2 * lk, 1); c.rotate(hp * 0.8);
  ell(c, 0, 0, k.head, k.head * 0.88);
  // snout / muzzle with a jaw that opens on speech
  if (k.snout > 0.06) { c.beginPath(); c.moveTo(0.02, -k.head * 0.55); c.quadraticCurveTo(k.head + k.snout * 0.9, -k.head * 0.25, k.head + k.snout, k.head * 0.05); c.lineTo(k.head * 0.5, k.head * 0.55); c.closePath(); c.fill();
    c.save(); c.translate(k.head * 0.4, k.head * 0.4); c.rotate(0.35 * sp); c.beginPath(); c.moveTo(0, -0.02); c.lineTo(k.snout * 1.05, 0.0); c.lineTo(0, 0.05); c.closePath(); c.fill(); c.restore();
    if (b.kind === 'cow') { c.fillStyle = dark; ell(c, k.head + k.snout * 0.75, k.head * 0.05, 0.06, 0.055); c.fillStyle = body; } }
  else { ell(c, k.head * 0.85, k.head * 0.2, k.snout * 1.4, k.snout); }
  // ears / horns
  if (b.kind === 'cat' || b.kind === 'wolf') { for (const e of [-0.35, 0.25]) { c.beginPath(); c.moveTo(k.head * (e - 0.25), -k.head * 0.6); c.lineTo(k.head * (e + 0.05), -k.head * (b.kind === 'cat' ? 1.55 : 1.75)); c.lineTo(k.head * (e + 0.45), -k.head * 0.65); c.closePath(); c.fill(); } }
  if (b.kind === 'cow') { c.strokeStyle = accent ?? '#efe2c0'; c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.02, -k.head * 0.7); c.quadraticCurveTo(-0.12, -k.head * 1.5, 0.05, -k.head * 1.8); c.stroke(); ell(c, -0.12, -k.head * 0.35, 0.09, 0.04, -0.5); }
  if (b.kind === 'sheep') { c.fillStyle = dark; ell(c, -0.02, -k.head * 0.1, k.head * 1.0, k.head * 0.85); ell(c, -0.1, 0.0, 0.07, 0.03, 0.6); c.fillStyle = body; ell(c, -0.02, -k.head * 0.9, k.head * 0.8, k.head * 0.5); }
  // punched eye (a light hole in the puppet; no human face anywhere)
  c.fillStyle = accent ?? 'rgba(255,240,200,0.9)'; ell(c, k.head * 0.35, -k.head * 0.2, k.head * 0.13, k.head * (b.kind === 'cat' ? 0.16 : 0.11));
  c.restore();
  legs.filter((l) => !l.far).forEach((l) => leg(l, body));
  c.restore();
};
