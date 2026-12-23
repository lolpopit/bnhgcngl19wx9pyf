// 2026-12-16 2D paper-lantern rig: faceless cut-paper silhouettes.
// Limbs are single tapered hulls through shoulder -> elbow -> wrist (no jointed rectangles), sleeves flare over the wrist,
// the shoulder girdle lifts with the arm, robe = smooth hull of the skeleton, feet are auto-grounded (no sliding: walk phase comes
// from distance travelled), headcloth tail + hem are spring-lagged by the caller. Units: figure height = 1, y up = negative.
import {clamp, lerp, hash} from './lib';

export type Hand = 'open' | 'fist' | 'point' | 'cup' | 'flat';
export type Pose = {
  x: number; y: number; s: number; face: number;        // ground point (world px), height in px, facing (+1 right / -1 left)
  lean: number; hip: number; head: number;               // torso lean (+ forward bow), 0 stand .. 1 kneel on heels, head tilt (+ down)
  aF: number; eF: number; aN: number; eN: number;        // far / near arm: upper-arm angle from down (+ forward), elbow flex (+ forward)
  rF?: number; rN?: number;                              // extra shoulder raise 0..1
  walk?: number; wamt?: number;                          // gait phase (rad) and stride amount 0..1
  breath?: number;                                       // breathing value -1..1 (caller computes per-figure seeded)
  hF?: Hand; hN?: Hand; hRot?: number;                   // hand shapes, extra wrist rotation
  wear?: 'kuf' | 'tur' | 'khi' | 'cap';
  tail?: number; hem?: number;                           // spring outputs: headcloth tail swing, hem flare
  build?: number;                                        // 0.85..1.2 body width
  detail?: number;                                       // 0 crowd, 1 normal, 2 close-up (fingers)
  prop?: 'book' | 'staff' | 'jar' | null; propGlow?: number;
};
export type Paint = {body: string; rim?: string; rimW?: number; alpha?: number};
type V = [number, number];
const dir = (th: number): V => [Math.sin(th), Math.cos(th)];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const rot = (v: V, th: number): V => [v[0] * Math.cos(th) - v[1] * Math.sin(th), v[0] * Math.sin(th) + v[1] * Math.cos(th)];
// closed Catmull-Rom through points
const crPath = (ctx: CanvasRenderingContext2D, P: V[], closed = true, ten = 0.5) => {
  const n = P.length; const g = (i: number) => P[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  ctx.moveTo(P[0][0], P[0][1]);
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1: V = [p1[0] + (p2[0] - p0[0]) * ten / 3, p1[1] + (p2[1] - p0[1]) * ten / 3];
    const c2: V = [p2[0] - (p3[0] - p1[0]) * ten / 3, p2[1] - (p3[1] - p1[1]) * ten / 3];
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
};
// tapered limb hull along a polyline with per-point half widths; elbow corner smoothed (chaikin) so it bends as a curve
const limb = (ctx: CanvasRenderingContext2D, pts: V[], ws: number[]) => {
  // chaikin twice
  let P = pts, Wd = ws;
  for (let it = 0; it < 2; it++) {
    const np: V[] = [P[0]], nw = [Wd[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      np.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      nw.push(Wd[i] * 0.75 + Wd[i + 1] * 0.25, Wd[i] * 0.25 + Wd[i + 1] * 0.75);
    }
    np.push(P[P.length - 1]); nw.push(Wd[Wd.length - 1]); P = np; Wd = nw;
  }
  const L: V[] = [], R: V[] = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    L.push([P[i][0] - dy * Wd[i], P[i][1] + dx * Wd[i]]); R.push([P[i][0] + dy * Wd[i], P[i][1] - dx * Wd[i]]);
  }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (const p of L) ctx.lineTo(p[0], p[1]);
  const e = P[P.length - 1]; const we = Wd[Wd.length - 1];
  ctx.arc(e[0], e[1], we, Math.atan2(L[L.length - 1][1] - e[1], L[L.length - 1][0] - e[0]), Math.atan2(R[R.length - 1][1] - e[1], R[R.length - 1][0] - e[0]), true);
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  const s = P[0]; ctx.arc(s[0], s[1], Wd[0], Math.atan2(R[0][1] - s[1], R[0][0] - s[0]), Math.atan2(L[0][1] - s[1], L[0][0] - s[0]), true);
  ctx.closePath(); ctx.fill();
};
const ell = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), a, 0, Math.PI * 2); ctx.fill(); };
const hand = (ctx: CanvasRenderingContext2D, wr: V, th: number, shape: Hand, detail: number, mirror: number) => {
  // th = forearm direction angle (dir()), hand continues along it
  ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(-th); // local: +y along the forearm
  const L = 0.05;
  if (shape === 'fist') { ell(ctx, 0, L * 0.45, 0.026, 0.03); }
  else if (shape === 'point') { ell(ctx, 0, L * 0.35, 0.022, 0.026); ctx.beginPath(); ctx.ellipse(0.004, L * 0.95, 0.007, 0.03, 0, 0, Math.PI * 2); ctx.fill(); ell(ctx, 0.018 * mirror, L * 0.35, 0.008, 0.016, -0.6 * mirror); }
  else {
    const cup = shape === 'cup' ? 1 : 0; const flat = shape === 'flat' ? 1 : 0;
    ell(ctx, 0, L * 0.42, 0.022 + cup * 0.004, 0.028);
    if (detail >= 2) {
      for (let i = 0; i < 4; i++) {
        const fx = (-0.013 + i * 0.009); const fl = [0.032, 0.036, 0.034, 0.027][i] * (1 - cup * 0.35);
        const fa = (i - 1.5) * (flat ? 0.05 : 0.12) + cup * 0.5 * mirror;
        ctx.save(); ctx.translate(fx, L * 0.62); ctx.rotate(fa); ctx.beginPath(); ctx.ellipse(0, fl * 0.5, 0.0045, fl * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.save(); ctx.translate(0.019 * mirror, L * 0.3); ctx.rotate(-0.75 * mirror); ctx.beginPath(); ctx.ellipse(0, 0.016, 0.0055, 0.02, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else {
      ell(ctx, 0, L * 0.8, 0.019, 0.022 * (1 - cup * 0.3));
      ell(ctx, 0.018 * mirror, L * 0.35, 0.008, 0.017, -0.7 * mirror);
    }
  }
  ctx.restore();
};
export type Skel = ReturnType<typeof skeleton>;
export const skeleton = (p: Pose) => {
  const hip = clamp(p.hip), wamt = (p.wamt ?? 0) * (1 - hip), ph = p.walk ?? 0, br = p.breath ?? 0;
  const build = p.build ?? 1;
  // legs: standing (with gait) vs kneeling on heels
  const hipStand = 0.50, hipKneel = 0.235;
  const hy = -lerp(hipStand, hipKneel, hip);
  const P: V = [0, hy];
  const legs: {k: V; a: V}[] = [];
  for (const sgn of [1, -1]) { // near leg phase 0, far leg phase pi
    const phi = ph + (sgn > 0 ? 0 : Math.PI);
    const thA = 0.3 * wamt * Math.sin(phi);
    const kb = wamt * (0.15 + 0.55 * Math.max(0, Math.cos(phi + 0.6)));
    const kS = add(P, dir(thA), 0.245); const aS = add(kS, dir(thA - kb), 0.235);
    const kK: V = [0.15 + (sgn > 0 ? 0.01 : -0.03), -0.035]; const aK: V = [-0.13 + (sgn > 0 ? 0 : -0.03), -0.035];
    legs.push({k: [lerp(kS[0], kK[0], hip), lerp(kS[1], kK[1], hip)], a: [lerp(aS[0], aK[0], hip), lerp(aS[1], aK[1], hip)]});
  }
  // auto-ground: lowest ankle to y = -0.035
  const low = Math.max(legs[0].a[1], legs[1].a[1]); const dy = -0.035 - low;
  for (const l of legs) { l.k[1] += dy; l.a[1] += dy; }
  P[1] += dy;
  const lean = p.lean;
  const C = add(P, rot([0, -0.30 - 0.004 * br], lean));
  const N = add(C, rot([0, -0.045], lean * 1.08));
  const Hc = add(N, rot([0, -0.072], lean * 1.08 + p.head));
  const arm = (a: number, e: number, rr: number, far: boolean) => {
    const th = a + lean * 0.85;
    const raise = clamp((a - 0.9) / 1.8) * 0.9 + (rr ?? 0) + 0.15 * br * 0.1;
    let S = add(C, rot([far ? -0.012 : 0.012, 0.02 - 0.038 * raise], lean));
    S = add(S, rot([0.02 * clamp(a / 2, -0.5, 1), 0], lean));
    const E = add(S, dir(th), 0.165);
    const Wr = add(E, dir(th + e), 0.15);
    return {S, E, Wr, th, the: th + e, raise};
  };
  const F = arm(p.aF, p.eF, p.rF ?? 0, true), Nn = arm(p.aN, p.eN, p.rN ?? 0, false);
  return {P, C, N, Hc, legs, F, Nn, build, hip, lean, br};
};
const headwear = (ctx: CanvasRenderingContext2D, p: Pose, k: Skel) => {
  const r = 0.064; const [hx, hy] = k.Hc; const tl = (p.tail ?? 0); const ang = k.lean * 1.08 + p.head;
  ell(ctx, hx, hy, r, r * 1.08, ang);
  const w = p.wear ?? 'kuf';
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  if (w === 'kuf' || w === 'khi') {
    const long = w === 'khi' ? 1 : 0;
    // headcloth: peaked crown, straight front edge beside the (featureless) head, triangular drape to the shoulder blades, spring tail
    ctx.beginPath();
    ctx.moveTo(0.058, -0.045);
    ctx.quadraticCurveTo(0.05, -0.088, 0.0, -0.094);
    ctx.quadraticCurveTo(-0.06, -0.092, -0.084, -0.03);
    const tx = -0.125 - 0.04 * long + tl * 0.07, ty = 0.165 + 0.2 * long;
    ctx.quadraticCurveTo(-0.1 - 0.02 * long, 0.08, tx, ty);
    ctx.lineTo(-0.02 + tl * 0.02, 0.14 + 0.16 * long);
    ctx.quadraticCurveTo(0.03, 0.12 + 0.1 * long, 0.052 + 0.02 * long, 0.075 + 0.08 * long);
    ctx.lineTo(0.05, 0.02); ctx.lineTo(0.058, -0.045); ctx.closePath(); ctx.fill();
    if (!long) { ctx.beginPath(); ctx.ellipse(-0.01, -0.058, 0.07, 0.016, -0.12, 0, Math.PI * 2); ctx.fill(); } // agal ring bump
  } else if (w === 'tur') {
    ell(ctx, -0.004, -0.04, 0.078, 0.05, -0.1); ell(ctx, -0.02, -0.07, 0.05, 0.035, -0.2);
    ctx.beginPath(); ctx.moveTo(-0.06, -0.02); ctx.quadraticCurveTo(-0.1 + tl * 0.05, 0.05, -0.085 + tl * 0.06, 0.11); ctx.lineTo(-0.065, 0.1); ctx.quadraticCurveTo(-0.07, 0.04, -0.04, -0.01); ctx.fill();
  } else { ell(ctx, -0.005, -0.04, 0.066, 0.04, 0); }
  ctx.restore();
};
const robe = (ctx: CanvasRenderingContext2D, p: Pose, k: Skel) => {
  const b = k.build, hem = p.hem ?? 0, lean = k.lean;
  const perp = (v: V, d: number): V => add(v, rot([d, 0], lean));
  const [l0, l1] = k.legs;
  const kneel = k.hip;
  const ax0 = Math.min(l0.a[0], l1.a[0]), ax1 = Math.max(l0.a[0], l1.a[0]);
  const ctr = (ax0 + ax1) / 2, half = 0.112 * b + 0.25 * (ax1 - ax0) * 0.5 + hem * 0.5;
  const fx = kneel > 0.4 ? Math.max(l0.k[0], l1.k[0]) : ctr + half - 0.09 * b, bx = kneel > 0.4 ? ax0 : ctr - half + 0.09 * b;
  const hemY = -0.03;
  const pts: V[] = [];
  pts.push(add(k.N, [-0.03 * b, 0.0]));
  pts.push(perp(add(k.C, rot([0, 0.0], lean)), -0.088 * b));
  pts.push(perp(add(k.P, rot([0, -0.12], lean)), -0.092 * b));
  pts.push([k.P[0] - 0.098 * b - kneel * 0.02, k.P[1] + 0.05]);
  if (kneel > 0.4) { pts.push([bx - 0.07 - hem * 0.3, hemY - 0.02]); pts.push([bx - 0.03, hemY + 0.006]); }
  else { pts.push([bx - 0.085 * b - hem * 0.6, lerp(-0.2, -0.08, kneel)]); pts.push([bx - 0.1 * b - hem * 1.3, hemY]); }
  pts.push([(bx + fx) / 2, hemY + 0.008]);
  if (kneel > 0.4) { pts.push([fx + 0.045, hemY]); pts.push([fx + 0.03 - 0.02 * (1 - kneel), hemY - 0.05]); }
  else { pts.push([fx + 0.095 * b + hem * 0.6, hemY]); pts.push([fx + 0.08 * b, -0.2]); }
  pts.push(perp(add(k.P, rot([0, -0.04], lean)), 0.09 * b));
  pts.push(perp(add(k.C, rot([0, 0.06], lean)), 0.082 * b));
  pts.push(perp(add(k.C, rot([0, -0.02], lean)), 0.07 * b));
  pts.push(add(k.N, rot([0.03 * b, 0.0], lean)));
  ctx.beginPath(); crPath(ctx, pts, true, 0.55); ctx.fill();
  // outer cloak (bisht): from the shoulders, flaring behind, back edge lags (hem spring), open at the front
  const sh = perp(add(k.C, rot([0, -0.015], lean)), -0.1 * b), sf = perp(add(k.C, rot([0, -0.02], lean)), 0.075 * b);
  const knee = kneel > 0.4 ? -0.02 : -0.2 + kneel * 0.1;
  const cb: V = [k.P[0] - 0.15 * b - hem * 2.2 - kneel * 0.06, knee]; const cm: V = [k.P[0] - 0.13 * b - hem, k.P[1] - 0.02];
  const cf: V = perp(add(k.P, rot([0, 0.1 + 0.08 * (1 - kneel)], lean)), 0.06 * b);
  ctx.beginPath(); ctx.moveTo(sf[0], sf[1]); ctx.quadraticCurveTo(k.N[0] - 0.02, k.N[1] - 0.012, sh[0], sh[1]);
  ctx.quadraticCurveTo(cm[0], cm[1], cb[0], cb[1]); ctx.quadraticCurveTo(k.P[0] - 0.02, knee + 0.012, cf[0], cf[1] + (kneel > 0.4 ? 0.0 : 0.02));
  ctx.quadraticCurveTo(sf[0] + 0.02, (sf[1] + cf[1]) / 2, sf[0], sf[1]); ctx.fill();
  // feet under the hem when standing / walking
  if (kneel < 0.6) for (const l of k.legs) { ell(ctx, l.a[0] + 0.025, -0.017, 0.04, 0.018 * (1 - kneel)); }
};
const sleeveArm = (ctx: CanvasRenderingContext2D, a: {S: V; E: V; Wr: V; th: number; the: number}, b: number) => {
  // sleeve is part of the limb hull: wide at the shoulder, tapering at the elbow, flaring into a cuff over the wrist joint
  const cuff = add(a.Wr, dir(a.the), -0.012);
  limb(ctx, [a.S, a.E, cuff], [0.043 * b, 0.031 * b, 0.036 * b]);
};
export const drawFigure = (ctx: CanvasRenderingContext2D, p: Pose, paint: Paint) => {
  const k = skeleton(p);
  const draw = (fill: string, ox: number, oy: number, slits = false) => {
    ctx.save(); ctx.translate(p.x + ox, p.y + oy); ctx.scale(p.s * p.face, p.s); ctx.fillStyle = fill;
    const det = p.detail ?? 1;
    // far arm first (behind the robe), then robe, head, near arm, props, hands
    sleeveArm(ctx, k.F, k.build); hand(ctx, k.F.Wr, k.F.the, p.hF ?? 'open', det, -1);
    robe(ctx, p, k);
    headwear(ctx, p, k);
    if (p.prop === 'staff') { ctx.save(); ctx.lineWidth = 0.014; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(k.Nn.Wr[0] + 0.01, k.Nn.Wr[1] - 0.25); ctx.lineTo(k.Nn.Wr[0] + 0.03, -0.0); ctx.stroke(); ctx.restore(); }
    sleeveArm(ctx, k.Nn, k.build); hand(ctx, k.Nn.Wr, k.Nn.the, p.hN ?? 'open', det, 1);
    if (det >= 1 && slits) {
      ctx.globalCompositeOperation = 'destination-out'; ctx.strokeStyle = '#000'; ctx.lineCap = 'round';
      const lw = 0.0075; ctx.lineWidth = lw;
      // open cloak front edge: from the near shoulder down to the hem, following the lean
      const s0 = add(k.C, rot([0.035, -0.02], k.lean)), s1 = add(k.P, rot([0.05, 0.02], k.lean));
      const hx = k.hip > 0.4 ? Math.max(k.legs[0].k[0], k.legs[1].k[0]) - 0.02 : (k.legs[0].a[0] + k.legs[1].a[0]) / 2 + 0.05;
      ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.quadraticCurveTo(s1[0], s1[1], hx, -0.06); ctx.stroke();
      // sash
      const w0 = add(k.P, rot([-0.07, -0.085], k.lean)), w1 = add(k.P, rot([0.075, -0.09], k.lean));
      ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.quadraticCurveTo((w0[0] + w1[0]) / 2, (w0[1] + w1[1]) / 2 + 0.008, w1[0], w1[1]); ctx.stroke();
      // near sleeve cuff
      const c = add(k.Nn.Wr, dir(k.Nn.the), -0.03); const pd = [Math.cos(k.Nn.the), -Math.sin(k.Nn.the)];
      ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(c[0] - pd[0] * 0.028, c[1] - pd[1] * 0.028); ctx.lineTo(c[0] + pd[0] * 0.028, c[1] + pd[1] * 0.028); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  };
  ctx.save(); ctx.globalAlpha = paint.alpha ?? 1;
  if (paint.rim) { const rw = (paint.rimW ?? 2.2); draw(paint.rim, -rw * 0.5 * p.face, -rw); }
  draw(paint.body, 0, 0, true);
  ctx.restore();
  return k;
};
// world position of a skeleton point (for IK-free hand contact, props and FX)
export const worldPt = (p: Pose, v: V): V => [p.x + v[0] * p.s * p.face, p.y + v[1] * p.s];
// solve a 2-bone arm so the wrist reaches a world target (clamped reach): returns {a, e} for near/far arm
export const reach = (p: Pose, target: V, far: boolean) => {
  const k = skeleton({...p, aF: 0, eF: 0, aN: 0, eN: 0});
  const S = far ? k.F.S : k.Nn.S;
  const tl: V = [(target[0] - p.x) / (p.s * p.face), (target[1] - p.y) / p.s];
  let dx = tl[0] - S[0], dy = tl[1] - S[1]; let d = Math.hypot(dx, dy); const u = 0.165, f = 0.15;
  const dmax = (u + f) * 0.985; if (d > dmax) { dx *= dmax / d; dy *= dmax / d; d = dmax; }
  const base = Math.atan2(dx, dy); // dir() convention
  const cosA = clamp((u * u + d * d - f * f) / (2 * u * d), -1, 1); const A = Math.acos(cosA);
  const cosE = clamp((u * u + f * f - d * d) / (2 * u * f), -1, 1); const E = Math.PI - Math.acos(cosE);
  // elbow bends downward/backward (natural): upper arm rotated back, forearm flexes forward
  const a = base - A - p.lean * 0.85; return {a, e: E};
};
// ---------- crowds: seeded scatter (jittered, never rows), size/costume variants, per-figure phase ----------
export type Person = {x: number; y: number; s: number; face: number; seed: number; wear: Pose['wear']; build: number; lean0: number; arm: number};
export const scatter = (seed: number, n: number, x0: number, x1: number, y0: number, y1: number, s0: number, s1: number, minD = 30): Person[] => {
  const R = (i: number) => hash(seed * 31.7 + i * 7.13);
  const out: Person[] = []; let i = 0, tries = 0;
  while (out.length < n && tries < n * 30) {
    tries++; const x = lerp(x0, x1, R(i++)), yy = R(i++); const y = lerp(y0, y1, yy);
    const md = minD * lerp(0.7, 1.3, yy);
    if (out.some((o) => Math.abs(o.x - x) < md && Math.abs(o.y - y) < md * 0.35)) continue;
    const ws = R(i++); const wear = ws < 0.38 ? 'kuf' : ws < 0.62 ? 'khi' : ws < 0.85 ? 'tur' : 'cap';
    out.push({x, y, s: lerp(s0, s1, yy) * lerp(0.86, 1.1, R(i++)), face: R(i++) < 0.62 ? 1 : -1, seed: R(i++) * 100, wear, build: lerp(0.88, 1.18, R(i++)), lean0: (R(i++) - 0.5) * 0.12, arm: R(i++)});
  }
  return out.sort((a, b) => a.y - b.y);
};
export const crowdPose = (c: Person, t: number, o: {look?: number; turn?: number; recoil?: number; bow?: number} = {}): Pose => {
  const ph = c.seed;
  const sway = Math.sin(t * (0.7 + (c.seed % 0.3)) + ph) * 0.03;
  const br = Math.sin(t * (1.6 + (c.seed % 1) * 0.5) + ph * 2);
  const look = (o.look ?? 0) * (0.7 + 0.3 * Math.sin(ph));
  const rec = (o.recoil ?? 0);
  const face = o.turn !== undefined && hash(c.seed) < Math.abs(o.turn) ? Math.sign(o.turn) : c.face;
  return {x: c.x, y: c.y, s: c.s, face, lean: c.lean0 + sway + (o.bow ?? 0) * 0.5 - rec * 0.25, hip: 0, head: -look * 0.5 + 0.05 * Math.sin(t * 0.5 + ph) + rec * -0.2,
    aF: 0.15 + c.arm * 0.4 + rec * 0.9, eF: 0.3 + c.arm * 0.8 + rec * 0.6, aN: 0.1 + (1 - c.arm) * 0.3 + rec * 1.2, eN: 0.4 + rec * 0.8, breath: br, wear: c.wear, build: c.build, detail: 0,
    tail: Math.sin(t * 1.3 + ph) * 0.4, hem: 0.004 * Math.sin(t * 1.1 + ph)};
};
