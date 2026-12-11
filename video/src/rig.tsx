import React from 'react';
import {D, clamp, lerp, mix, ptsPath, hull, noise} from './lib';
import type {Light} from './env';

export type Look = {
  robe: string;
  cloak?: string;
  head: string;
  sash?: string;
  trim?: string;
  skin?: string;
  legs?: string;
  kind: 'man' | 'veil' | 'turban' | 'hood';
  w?: number;
  h?: number;
};

export type Pose = {
  hipN: number;
  kneeN: number;
  hipF: number;
  kneeF: number;
  torso: number;
  head: number;
  shN: number;
  elN: number;
  shF: number;
  elF: number;
  footN?: number;
  footF?: number;
  hc?: number;
  hk?: number;
  hg?: number;
  ht?: number;
};

export type Prop = 'staff' | 'axe' | 'spade' | 'jug' | 'stick' | 'lamp' | 'brick' | 'coin' | null;
export const LIGHT0: Light = {dir: 1, key: '#ffefc4', shade: '#242b52', rim: '#fff7de', k: 0.5};

// Anatomically grounded pose library (fixed sujud/ruku/sit kinematics)
export const POSE: Record<string, Pose> = {
  stand: {hipN: 2, kneeN: 2, hipF: -2, kneeF: 2, torso: 1, head: 2, shN: 6, elN: 10, shF: -4, elF: 8},
  qiyam: {hipN: 1, kneeN: 1, hipF: -1, kneeF: 1, torso: 0, head: 10, shN: 0, elN: 0, shF: 0, elF: 0, hc: 1, hk: 0, hg: 0, ht: 0},
  ruku: {hipN: -2, kneeN: 4, hipF: -4, kneeF: 4, torso: 86, head: 4, shN: 0, elN: 0, shF: 0, elF: 0, hc: 0, hk: 1, hg: 0, ht: 0},
  sujud: {hipN: 12, kneeN: 102, hipF: 8, kneeF: 98, torso: 100, head: 14, shN: 0, elN: 0, shF: 0, elF: 0, footN: -10, footF: -10, hc: 0, hk: 0, hg: 1, ht: 0},
  jalsa: {hipN: 84, kneeN: 168, hipF: 80, kneeF: 164, torso: 4, head: 8, shN: 0, elN: 0, shF: 0, elF: 0, footN: -60, footF: -60, hc: 0, hk: 0, hg: 0, ht: 1},
  kneel: {hipN: 82, kneeN: 168, hipF: 78, kneeF: 164, torso: 12, head: 14, shN: 20, elN: 30, shF: 10, elF: 30, footN: -60, footF: -60},
  sit: {hipN: 88, kneeN: 86, hipF: 82, kneeF: 82, torso: -2, head: 6, shN: 18, elN: 36, shF: 14, elF: 36},
  ride: {hipN: 68, kneeN: 72, hipF: 62, kneeF: 68, torso: 3, head: 4, shN: 30, elN: 50, shF: 24, elF: 52},
  slump: {hipN: 14, kneeN: 24, hipF: 8, kneeF: 20, torso: 16, head: 26, shN: 6, elN: 14, shF: -4, elF: 12},
};

export const blend = (a: Pose, b: Pose, t: number): Pose => {
  const o: any = {};
  for (const k of Object.keys(a)) o[k] = lerp((a as any)[k] ?? 0, (b as any)[k] ?? 0, t);
  for (const k of Object.keys(b)) if (o[k] === undefined) o[k] = (b as any)[k];
  return o;
};

export const walk = (p: number, amp = 1, base: Pose = POSE.stand): Pose => {
  const s = Math.sin(p);
  const c = Math.cos(p);
  return {
    ...base,
    hipN: 24 * amp * s,
    kneeN: 6 + 34 * amp * Math.max(0, -Math.sin(p - 0.9)),
    hipF: -24 * amp * s,
    kneeF: 6 + 34 * amp * Math.max(0, Math.sin(p - 0.9)),
    torso: base.torso + 4 * amp + 1.5 * c,
    shN: -20 * amp * s + 4,
    elN: 16 + 8 * amp * (1 - s),
    shF: 20 * amp * s - 2,
    elF: 16 + 8 * amp * (1 + s),
    footN: 0,
    footF: 0,
  };
};

export const pray = (tt: number, per = 12): Pose => {
  const k: [number, Pose][] = [
    [0, POSE.qiyam], [0.24, POSE.qiyam], [0.31, POSE.ruku], [0.40, POSE.ruku],
    [0.47, POSE.qiyam], [0.52, POSE.qiyam], [0.60, POSE.sujud], [0.68, POSE.sujud],
    [0.74, POSE.jalsa], [0.80, POSE.jalsa], [0.87, POSE.sujud], [0.93, POSE.sujud], [1, POSE.qiyam],
  ];
  const u = ((tt / per) % 1 + 1) % 1;
  for (let i = 0; i < k.length - 1; i++) {
    if (u >= k[i][0] && u <= k[i + 1][0]) {
      const q = (u - k[i][0]) / (k[i + 1][0] - k[i][0] + 1e-9);
      return blend(k[i][1], k[i + 1][1], q * q * (3 - 2 * q));
    }
  }
  return POSE.qiyam;
};

const TH = 72;
const SH = 70;
const TO = 100;
const UA = 56;
const FA = 52;
const dirD = (a: number) => [Math.sin(a * D), Math.cos(a * D)];

export type Joints = {
  H: number[]; N: number[]; S: number[]; head: number[];
  kN: number[]; aN: number[]; tN: number[];
  kF: number[]; aF: number[]; tF: number[];
  eN: number[]; wN: number[]; eF: number[]; wF: number[];
  ta: number;
};
type Aim = [number, number] | null | undefined;

const ik = (S: number[], T: number[], U: number, F: number, bend: number) => {
  let dx = T[0] - S[0];
  let dy = T[1] - S[1];
  let d = Math.hypot(dx, dy);
  const mn = Math.abs(U - F) + 4;
  const mx = U + F - 2;
  if (d < mn) {
    const scale = d > 1e-3 ? mn / d : 1;
    dx = d > 1e-3 ? dx * scale : 0;
    dy = d > 1e-3 ? dy * scale : mn;
    d = mn;
  } else if (d > mx) {
    dx *= mx / d;
    dy *= mx / d;
    d = mx;
  }
  const base = Math.atan2(dx, dy);
  const ca = clamp((U * U + d * d - F * F) / (2 * U * d), -1, 1);
  const a = base + bend * Math.acos(ca);
  const E = [S[0] + U * Math.sin(a), S[1] + U * Math.cos(a)];
  return {E, W: [S[0] + dx, S[1] + dy]};
};

export const joints = (P: Pose, aimN?: Aim, aimF?: Aim, hm = 1, breathe = 0): Joints => {
  const th = TH * hm;
  const sh = SH * hm;
  const to = TO * hm * (1 + breathe);
  const leg = (h: number, k: number, fa = 0) => {
    const [a, b] = dirD(h);
    const K = [th * a, th * b];
    const [c, d] = dirD(h - k);
    const A = [K[0] + sh * c, K[1] + sh * d];
    const T = [A[0] + 20 * Math.cos(fa * D), A[1] + 20 * Math.sin(-fa * D) * 0.9 + 4];
    return {K, A, T};
  };
  const n = leg(P.hipN, P.kneeN, P.footN ?? 0);
  const f = leg(P.hipF, P.kneeF, P.footF ?? 0);
  const low = Math.max(n.A[1] + 8, f.A[1] + 8, n.K[1] + 9, f.K[1] + 9, n.T[1] + 3, f.T[1] + 3);
  const tdir = [Math.sin(P.torso * D), -Math.cos(P.torso * D)];
  const N0 = [to * tdir[0], to * tdir[1]];
  const hd = [Math.sin((P.torso + P.head) * D), -Math.cos((P.torso + P.head) * D)];
  const headY = N0[1] + 22 * hm * hd[1] + 18;
  const lowest = Math.max(low, headY);
  const H = [0, -lowest];
  const add = (p: number[]) => [p[0] + H[0], p[1] + H[1]];
  const N = add(N0);
  const S = [N[0] - 6 * tdir[0], N[1] - 6 * tdir[1]];
  const head = [N[0] + 22 * hm * hd[0], N[1] + 22 * hm * hd[1]];

  const arm = (sa: number, ea: number, aim: Aim, bend: number) => {
    if (aim) return ik(S, aim, UA * hm, FA * hm, bend);
    const [x, y] = dirD(sa);
    const E = [S[0] + UA * hm * x, S[1] + UA * hm * y];
    const [x2, y2] = dirD(sa + ea);
    return {E, W: [E[0] + FA * hm * x2, E[1] + FA * hm * y2]};
  };

  const lean = P.torso * 0.85;
  const wsum = (P.hc ?? 0) + (P.hk ?? 0) + (P.hg ?? 0) + (P.ht ?? 0);
  let anc: [[number, number], [number, number]] | null = null;
  if (wsum > 0.01 && !aimN && !aimF) {
    const kn = add(n.K);
    const kf = add(f.K);
    const chest = [N[0] + 14, N[1] + 32];
    const chest2 = [N[0] + 16, N[1] + 28];
    const g0 = [head[0] + 14, -6];
    const g1 = [head[0] + 2, -6];
    const th1 = [(H[0] + kn[0]) / 2 + 28, (H[1] + kn[1]) / 2 - 8];
    const th2 = [(H[0] + kf[0]) / 2 + 24, (H[1] + kf[1]) / 2 - 8];
    const mixp = (arr: number[][]): [number, number] => {
      let x = 0;
      let y = 0;
      arr.forEach((q, i) => {
        const wv = [P.hc ?? 0, P.hk ?? 0, P.hg ?? 0, P.ht ?? 0][i];
        x += q[0] * wv;
        y += q[1] * wv;
      });
      return [x / wsum, y / wsum];
    };
    anc = [mixp([chest, [kn[0] + 6, kn[1] - 4], g0, th1]), mixp([chest2, [kf[0] + 6, kf[1] - 4], g1, th2])];
  }
  const an = arm(P.shN + lean, P.elN, aimN ?? (anc ? anc[0] : null), -1);
  const af = arm(P.shF + lean, P.elF, aimF ?? (anc ? anc[1] : null), -1);
  return {
    H, N, S, head,
    kN: add(n.K), aN: add(n.A), tN: add(n.T),
    kF: add(f.K), aF: add(f.A), tF: add(f.T),
    eN: an.E, wN: an.W, eF: af.E, wF: af.W, ta: P.torso,
  };
};

let UID = 0;
export type FigProps = {
  x: number; y: number; s?: number; f?: number; look: Look; pose: Pose; t: number;
  vel?: number; wind?: number; aimN?: Aim; aimF?: Aim; aimNW?: Aim; aimFW?: Aim;
  holdN?: Prop; holdF?: Prop; light?: Light; cast?: number; id?: string; op?: number; glow?: string; hip?: boolean;
};
const toLocal = (p: FigProps, w: Aim): Aim => (w ? [(w[0] - p.x) / ((p.s ?? 1) * (p.f ?? 1)), (w[1] - p.y) / (p.s ?? 1)] : w);
export const figJoints = (p: FigProps) => {
  const J = joints(p.pose, p.aimN ?? toLocal(p, p.aimNW), p.aimF ?? toLocal(p, p.aimFW), p.look.h ?? 1, 0.012 * Math.sin(p.t * 2.2));
  const s = p.s ?? 1;
  const f = p.f ?? 1;
  const W = (q: number[]) => [p.x + q[0] * s * f, p.y + q[1] * s];
  return {wN: W(J.wN), wF: W(J.wF), head: W(J.head), H: W(J.H), N: W(J.N), J};
};

const PropEl: React.FC<{k: Prop; W: number[]; E: number[]; c: (x: string) => string; t: number}> = ({k, W, E, c, t}) => {
  if (!k) return null;
  const a = Math.atan2(W[1] - E[1], W[0] - E[0]) / D;
  const g = (ch: React.ReactNode, rot = a) => <g transform={`translate(${W[0]},${W[1]}) rotate(${rot})`}>{ch}</g>;
  switch (k) {
    case 'staff':
      return (
        <g>
          <line x1={W[0] + 2} y1={W[1] - 46} x2={W[0] + 6} y2={-2} stroke={c('#6b4426')} strokeWidth={6} strokeLinecap="round" />
          <path d={`M${W[0] + 2},${W[1] - 46} q -10,-14 4,-22`} stroke={c('#6b4426')} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'stick':
      return g(<line x1={-10} y1={0} x2={72} y2={0} stroke={c('#7a5130')} strokeWidth={6} strokeLinecap="round" />);
    case 'axe':
      return g(
        <g>
          <line x1={-14} y1={0} x2={88} y2={0} stroke={c('#7a4e2b')} strokeWidth={7} strokeLinecap="round" />
          <path d="M62,-7 L84,-9 L94,28 Q72,34 56,18 L64,4 Z" fill={c('#8b95a2')} />
          <path d="M91,26 Q72,31 58,17" stroke={c('#eef4f8')} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>,
      );
    case 'spade':
      return g(
        <g>
          <line x1={-10} y1={0} x2={82} y2={0} stroke={c('#7a4e2b')} strokeWidth={6} strokeLinecap="round" />
          <path d="M78,-14 L106,-11 Q112,0 106,11 L78,14 Z" fill={c('#7d8790')} />
        </g>,
      );
    case 'jug':
      return (
        <g transform={`translate(${W[0]},${W[1] + 4})`}>
          <path d="M-12,-6 Q-18,14 -8,26 L8,26 Q18,14 12,-6 Q8,-12 6,-16 L-6,-16 Q-8,-12 -12,-6Z" fill={c('#c56a3a')} />
          <path d="M-10,4 Q0,8 10,4" stroke={c('#8d4422')} strokeWidth={3} fill="none" />
        </g>
      );
    case 'lamp':
      return (
        <g transform={`translate(${W[0]},${W[1] + 6})`}>
          <ellipse rx={16} ry={7} fill={c('#b9773c')} />
          <path d={`M12,-4 q6,-${10 + 3 * Math.sin(t * 18)} 0,-20 q-5,10 0,20`} fill={c('#ffd36b')} />
        </g>
      );
    case 'brick':
      return (
        <g transform={`translate(${W[0]},${W[1] - 4})`}>
          <rect x={-20} y={-12} width={40} height={20} rx={3} fill={c('#c98b52')} />
          <rect x={-20} y={-12} width={40} height={6} rx={3} fill={c('#dca36b')} />
        </g>
      );
    case 'coin':
      return (
        <g transform={`translate(${W[0]},${W[1] - 4})`}>
          <circle r={10} fill={c('#ffd34d')} />
          <circle r={6} fill="none" stroke={c('#e0a520')} strokeWidth={2} />
        </g>
      );
  }
  return null;
};

export const Figure: React.FC<FigProps> = (p) => {
  const s = p.s ?? 1;
  const f = p.f ?? 1;
  const L = p.light ?? LIGHT0;
  const lk = p.look;
  const w = lk.w ?? 1;
  const hm = lk.h ?? 1;
  const id = p.id ?? `fg${(UID = (UID + 1) % 100000)}`;
  const J = joints(p.pose, p.aimN ?? toLocal(p, p.aimNW), p.aimF ?? toLocal(p, p.aimFW), hm, 0.012 * Math.sin(p.t * 2.2));
  const ld = L.dir * f;
  const sh = (c: string, k = 1) => mix(c, L.shade, (L.k ?? 0.5) * 0.8 * k);
  const lit = (c: string) => mix(c, L.key, 0.18);
  const vel = p.vel ?? 0;
  const wind = (p.wind ?? 0.5) + Math.abs(vel) * 0.004;
  const fl = (i: number, a = 1) => a * wind * (2.5 * Math.sin(p.t * 3.1 + i * 1.7) + 1.3 * noise(p.t * 1.3 + i, 3));
  const lag = clamp(vel * f * 0.05, -24, 24);
  const {H, N, S, head} = J;
  const tdx = Math.sin(J.ta * D);
  const tdy = -Math.cos(J.ta * D);
  const px = -tdy;
  const py = tdx;
  const ww = 22 * w;
  const isProstrate = J.ta > 70;
  const hemY = (a: number[]) => (isProstrate ? a[1] - 2 : a[1] - 6);
  const skPts: number[][] = isProstrate
    ? [[H[0] - ww, H[1] - 4], [H[0] + ww * 0.8, H[1] - 4], [J.kN[0] + 10, J.kN[1] + 4], [J.aN[0] - 8, J.aN[1] + 4], [J.aF[0] - 8, J.aF[1] + 4], [H[0] - ww, H[1] + 10]]
    : [
        [H[0] - ww - 4, H[1] - 6], [H[0] + ww, H[1] - 6],
        [J.kN[0] + 13, J.kN[1]], [J.kF[0] + 13, J.kF[1]],
        [J.kN[0] - 13, J.kN[1] + 2], [J.kF[0] - 13, J.kF[1] + 2],
        [J.aN[0] + 15, hemY(J.aN)], [J.aF[0] + 15, hemY(J.aF)],
        [J.aN[0] - 15 - lag * 0.3, hemY(J.aN) + 1], [J.aF[0] - 15 - lag * 0.3, hemY(J.aF) + 1],
      ];
  const sk = hull(skPts).map((q, i) => (!isProstrate && q[1] > H[1] + 60 * hm ? [q[0] + fl(i) - lag * 0.25, q[1] + fl(i + 5, 0.4)] : q));
  const torsoP = [
    [H[0] + px * ww, H[1] + py * ww],
    [N[0] + px * 25 * w, N[1] + py * 25 * w],
    [N[0] + tdx * 6, N[1] + tdy * 6],
    [N[0] - px * 25 * w, N[1] - py * 25 * w],
    [H[0] - px * ww, H[1] - py * ww],
  ];
  const robe = lk.robe;
  const gid = id + 'g';
  const cid = id + 'c';
  const gx1 = -40 * ld;
  const gx2 = 40 * ld;
  const limb = (a: number[], b: number[], c: number[], col: string, wd: number) => (
    <path d={`M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]}`} stroke={col} strokeWidth={wd} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );
  const skin = lk.skin ?? '#b9805a';
  const legs = lk.legs ?? sh(robe, 0.9);
  const hand = (W: number[], E: number[], col: string) => {
    const a = Math.atan2(W[1] - E[1], W[0] - E[0]);
    return (
      <g transform={`translate(${W[0]},${W[1]}) rotate(${a / D})`}>
        <ellipse cx={3} cy={0} rx={8.5} ry={6.8} fill={col} />
        <ellipse cx={0} cy={-5.5} rx={3.5} ry={2.6} fill={col} transform="rotate(-30)" />
      </g>
    );
  };
  const sleeve = (S0: number[], E: number[], W: number[], col: string) => {
    const a = Math.atan2(W[1] - E[1], W[0] - E[0]);
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const cuff = [
      [W[0] - Math.cos(a) * 6 + nx * 12, W[1] - Math.sin(a) * 6 + ny * 12],
      [W[0] - Math.cos(a) * 6 - nx * 12, W[1] - Math.sin(a) * 6 - ny * 12],
      [E[0] - nx * 9, E[1] - ny * 9],
      [E[0] + nx * 9, E[1] + ny * 9],
    ];
    return (
      <g>
        {limb(S0, E, [W[0] - Math.cos(a) * 8, W[1] - Math.sin(a) * 8], col, 19 * w)}
        <path d={`M${cuff.map((q) => q.join(',')).join(' L')}Z`} fill={col} />
      </g>
    );
  };
  const shadowCol = 'rgba(20,14,40,0.3)';
  const body = (shadowMode: boolean) => {
    const c = (x: string) => (shadowMode ? '#000' : x);
    const farArm = sleeve(S, J.eF, J.wF, c(sh(lk.cloak ?? robe, 1.15)));
    const nearArm = sleeve(S, J.eN, J.wN, shadowMode ? '#000' : `url(#${gid})`);
    const cl = lk.cloak;
    const backX = Math.min(J.aN[0], J.aF[0], H[0]) - 18 - lag;
    const cloakP =
      cl && Math.abs(J.ta) < 35
        ? [
            [N[0] + px * 28 * w - tdx * 4, N[1] + py * 28 * w - tdy * 4],
            [N[0] - tdx * 2, N[1] - tdy * 2],
            [H[0] + px * (ww + 5) - lag * 0.4 + fl(11), H[1] + py * (ww + 5) + 10],
            [backX - 6 + fl(12, 1.3), Math.max(J.aN[1], J.aF[1]) - 14 + fl(13, 0.5)],
            [backX + 28 + fl(14), Math.max(J.aN[1], J.aF[1]) - 10],
          ]
        : null;
    const hx = head[0];
    const hy = head[1];
    const hr = 19 * hm;
    const ha = J.ta + p.pose.head;
    const tail = [
      [hx - 14, hy + 4],
      [hx - 20 - lag * 0.6 + fl(20, 1.6), hy + 28 + fl(21)],
      [hx - 10 - lag * 0.4 + fl(22, 1.2), hy + 44],
      [hx - 2, hy + 14],
    ];
    return (
      <g>
        {limb(H, J.kF, J.aF, c(sh(legs, 1.2)), 15)}
        <path d={`M${J.aF[0] - 8},${J.aF[1] + 2} L${J.tF[0] + 3},${J.tF[1]}`} stroke={c(sh('#4a2e1e', 1.2))} strokeWidth={9} strokeLinecap="round" />
        {farArm}
        {!shadowMode && hand(J.wF, J.eF, sh(skin, 1.2))}
        {cloakP && <path d={ptsPath(cloakP)} fill={c(sh(cl, 1.1))} />}
        {limb(H, J.kN, J.aN, c(legs), 15)}
        <path d={`M${J.aN[0] - 8},${J.aN[1] + 2} L${J.tN[0] + 3},${J.tN[1]}`} stroke={c('#4a2e1e')} strokeWidth={9} strokeLinecap="round" />
        {!shadowMode && <path d={ptsPath(sk)} fill={L.rim} transform={`translate(${2.5 * ld},-1)`} opacity={0.65} />}
        <path d={ptsPath(sk)} fill={shadowMode ? '#000' : `url(#${gid})`} />
        <path d={ptsPath(torsoP)} fill={shadowMode ? '#000' : `url(#${gid})`} />
        {!shadowMode && !isProstrate && (
          <g opacity={0.45} stroke={sh(robe, 1.3)} strokeWidth={2.3} fill="none" strokeLinecap="round">
            <path d={`M${H[0] + 6},${H[1] + 8} Q${(H[0] + J.kN[0]) / 2 + 4},${(H[1] + J.kN[1]) / 2} ${(J.kN[0] + J.aN[0]) / 2 + 6},${(J.kN[1] + J.aN[1]) / 2 + 10}`} />
            <path d={`M${H[0] - 8},${H[1] + 14} Q${(H[0] + J.kF[0]) / 2 - 8},${(H[1] + J.kF[1]) / 2 + 8} ${(J.kF[0] + J.aF[0]) / 2 - 6},${(J.kF[1] + J.aF[1]) / 2 + 12}`} />
          </g>
        )}
        {lk.trim && !shadowMode && !isProstrate && (() => {
          const b = sk.filter((q) => q[1] > Math.max(J.aN[1], J.aF[1]) - 26).sort((a2, b2) => a2[0] - b2[0]);
          return b.length > 1 ? <path d={`M${b.map((q) => `${q[0]},${q[1] - 3}`).join(' L')}`} stroke={lk.trim} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.9} /> : null;
        })()}
        {lk.sash && (
          <g>
            {(() => {
              const sox = isProstrate ? tdx * 6 : 0;
              const soy = isProstrate ? tdy * 6 : -10;
              return <path d={`M${H[0] + px * (ww + 1) + sox},${H[1] + py * (ww + 1) + soy} L${H[0] - px * (ww + 1) + sox},${H[1] - py * (ww + 1) + soy}`} stroke={c(lk.sash)} strokeWidth={9} strokeLinecap="round" />;
            })()}
            {!isProstrate && (
              <path
                d={ptsPath([
                  [H[0] + px * ww, H[1] + py * ww - 8],
                  [H[0] + px * (ww + 8) - lag * 0.5 + fl(30, 1.4), H[1] + py * ww + 22],
                  [H[0] + px * (ww + 2) - lag * 0.4 + fl(31, 1.4), H[1] + py * ww + 40],
                  [H[0] + px * (ww - 4), H[1] + py * ww + 6],
                ])}
                fill={c(sh(lk.sash, 0.8))}
              />
            )}
          </g>
        )}
        {(() => {
          const sk2 = c(lk.kind === 'veil' ? sh(lk.head, 0.6) : skin);
          const cloth = shadowMode ? '#000' : `url(#${gid}h)`;
          return (
            <g>
              {lk.kind !== 'veil' && !isProstrate && <path d={ptsPath(tail)} fill={c(sh(lk.head, 1.1))} />}
              {lk.kind === 'veil' && (
                <path
                  d={ptsPath([
                    [hx - hr * 0.3, hy - hr * 1.05],
                    [hx + hr * 1.0, hy - hr * 0.35],
                    [hx + hr * 0.82, hy + hr * 1.02],
                    [N[0] + px * 30 * w + fl(40), N[1] + py * 30 * w + 32],
                    [N[0] - px * 30 * w - lag * 0.4 + fl(41, 1.2), N[1] - py * 30 * w + 42],
                    [hx - hr * 1.15 - lag * 0.3 + fl(42, 0.5), hy + hr * 0.4],
                  ])}
                  fill={cloth}
                />
              )}
              <path d={`M${N[0]},${N[1] + 5} L${hx},${hy}`} stroke={c(sh(skin, 0.8))} strokeWidth={13} strokeLinecap="round" />
              <g transform={`translate(${hx},${hy}) rotate(${ha})`}>
                {lk.kind !== 'veil' && (
                  <>
                    <ellipse cx={1.5} cy={1} rx={15 * hm} ry={19 * hm} fill={sk2} />
                    {!shadowMode && <ellipse cx={-4 * ld} cy={2} rx={10 * hm} ry={17 * hm} fill={sh(skin, 1)} opacity={0.35} />}
                    {!shadowMode && <path d={`M${12 * hm},-12 Q${17 * hm},2 ${11 * hm},16`} stroke={mix(skin, L.rim, 0.55)} strokeWidth={2.2} fill="none" opacity={0.8} />}
                  </>
                )}
                {lk.kind === 'veil' && (
                  <>
                    <ellipse cx={0} cy={0} rx={hr * 1.06} ry={hr * 1.1} fill={cloth} />
                    {!shadowMode && <path d={`M${hr * 0.35},${-hr * 0.85} Q${hr * 1.05},0 ${hr * 0.4},${hr * 1.0}`} stroke={sh(lk.head, 1.5)} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.7} />}
                    {!shadowMode && <path d={`M${hr * 0.6},${-hr * 0.7} Q${hr * 1.1},${-hr * 0.1} ${hr * 0.95},${hr * 0.4}`} stroke={L.rim} strokeWidth={2} fill="none" opacity={0.6} />}
                  </>
                )}
                {lk.kind === 'hood' && <path d="M-19,16 C-26,-10 -14,-27 3,-26 C18,-25 25,-13 23,0 C19,-10 12,-15 4,-15 C-4,-14 -8,-4 -6,17 Z" fill={cloth} />}
                {lk.kind === 'hood' && !shadowMode && <path d="M23,0 C19,-10 12,-15 4,-15 C-4,-14 -8,-4 -6,17" stroke={mix(lk.head, L.rim, 0.5)} strokeWidth={2.5} fill="none" />}
                {lk.kind === 'man' && (
                  <>
                    <path d="M-19,20 C-26,-8 -16,-27 2,-27 C17,-27 24,-16 21,-6 C15,-11 9,-13 3,-13 C-5,-12 -9,-2 -7,22 Z" fill={cloth} />
                    {!shadowMode && <path d="M-17,-15 Q2,-24 20,-12" stroke="#2c2626" strokeWidth={4.5} fill="none" strokeLinecap="round" />}
                    {!shadowMode && <path d="M-18,-10 Q2,-19 20,-7" stroke="#2c2626" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />}
                  </>
                )}
                {lk.kind === 'turban' && (
                  <>
                    <path d="M-18,-4 C-22,-22 -8,-31 4,-30 C18,-29 23,-18 19,-5 C10,-10 -6,-10 -18,-4Z" fill={cloth} />
                    {!shadowMode && <path d="M-17,-9 Q2,-20 19,-9 M-14,-17 Q2,-27 16,-16" stroke={sh(lk.head, 1.3)} strokeWidth={2.4} fill="none" />}
                  </>
                )}
              </g>
            </g>
          );
        })()}
        {nearArm}
        {!shadowMode && hand(J.wN, J.eN, lit(skin))}
        <PropEl k={p.holdN ?? null} W={J.wN} E={J.eN} c={c} t={p.t} />
        <PropEl k={p.holdF ?? null} W={J.wF} E={J.eF} c={c} t={p.t} />
      </g>
    );
  };

  const cast = p.cast ?? 0;
  const ox = p.hip ? -J.H[0] * s * f : 0;
  const oy = p.hip ? -J.H[1] * s : 0;
  return (
    <g transform={`translate(${p.x + ox},${p.y + oy})`} opacity={p.op ?? 1}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={gx1} y1={-200} x2={gx2} y2={-120}>
          <stop offset="0" stopColor={lit(robe)} />
          <stop offset="0.55" stopColor={robe} />
          <stop offset="1" stopColor={sh(robe)} />
        </linearGradient>
        <linearGradient id={gid + 'h'} gradientUnits="userSpaceOnUse" x1={gx1 * 0.6} y1={-300} x2={gx2 * 0.6} y2={-250}>
          <stop offset="0" stopColor={lit(lk.head)} />
          <stop offset="1" stopColor={sh(lk.head)} />
        </linearGradient>
      </defs>
      {!p.hip && <ellipse cx={0} cy={2} rx={(isProstrate ? 64 : 44) * s * w} ry={9 * s} fill={shadowCol} />}
      {cast !== 0 && !isProstrate && (
        <g transform={`matrix(${s * f},0,${cast * s},${-0.28 * s},0,0)`} opacity={0.22}>
          {body(true)}
        </g>
      )}
      {p.glow && (
        <>
          <defs>
            <radialGradient id={cid}>
              <stop offset="0" stopColor={p.glow} stopOpacity={0.52} />
              <stop offset="1" stopColor={p.glow} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={0} cy={-150 * s} r={170 * s} fill={`url(#${cid})`} />
        </>
      )}
      <g transform={`scale(${s * f},${s})`}>{body(false)}</g>
    </g>
  );
};

// Unmistakable faceless swaddled newborn baby (distinct tucked head + wrapped linen folds + warm shade, never overexposed white capsule!)
export const Bundle: React.FC<{x: number; y: number; s?: number; r?: number; t: number; glow?: number; col?: string; wig?: number}> = ({
  x, y, s = 1, r = 0, t, glow = 0, col = '#efe2c8', wig = 1,
}) => {
  const wg = wig * (Math.sin(t * 4.8) * 2 + Math.sin(t * 2.1) * 1.3);
  return (
    <g transform={`translate(${x},${y}) rotate(${r + wg * 0.5}) scale(${s})`}>
      {glow > 0 && (
        <g opacity={glow}>
          <defs>
            <radialGradient id="bndGlow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffefc4" stopOpacity={0.55} />
              <stop offset="0.55" stopColor="#ffd98a" stopOpacity={0.22} />
              <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle r={112} fill="url(#bndGlow)" />
        </g>
      )}
      {/* tucked torso swaddle */}
      <path d="M-40,-2 Q-42,-20 -24,-25 L16,-22 Q34,-18 34,2 Q32,20 14,22 L-24,18 Q-42,14 -40,-2Z" fill={col} stroke="#8a6c48" strokeWidth={2} />
      <path d="M-24,18 L14,22 Q32,20 34,4 L-38,4 Q-40,14 -24,18Z" fill={mix(col, '#7a5c3a', 0.22)} />
      {/* diagonal swaddle wrap ribbons */}
      <path d="M-20,-24 Q-4,0 -18,18 M-2,-23 Q12,-2 0,20 M-32,-12 L10,16" stroke={mix(col, '#8c683e', 0.45)} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {/* gold trim band */}
      <path d="M-12,-22 Q0,-2 2,20" stroke="#d89b38" strokeWidth={3} fill="none" opacity={0.75} />
      {/* clear separate round infant head tucked in linen hood */}
      <circle cx={34} cy={-4} r={19} fill={mix(col, '#fff6e4', 0.35)} stroke="#8a6c48" strokeWidth={2} />
      <path d="M20,-18 Q36,-28 50,-10 Q52,10 38,16 Q26,8 20,-18Z" fill={mix(col, '#9b7b58', 0.18)} />
      <ellipse cx={37} cy={-2} rx={9} ry={10} fill="#e5b38a" />
      <path d="M35,-12 Q45,-4 38,8" stroke="#c78e66" strokeWidth={2} fill="none" opacity={0.65} />
    </g>
  );
};

// Iron wrist shackles + chain links for chained slave girl
export const Chains: React.FC<{x1: number; y1: number; x2: number; y2: number; t: number}> = ({x1, y1, x2, y2, t}) => {
  const sw = Math.sin(t * 7) * 5;
  const mx = (x1 + x2) / 2;
  const my = Math.max(y1, y2) + 22 + sw * 0.4;
  return (
    <g>
      <rect x={x1 - 7} y={y1 - 6} width={14} height={11} rx={3} fill="#4a5562" stroke="#1e242c" strokeWidth={2} />
      <rect x={x2 - 7} y={y2 - 6} width={14} height={11} rx={3} fill="#4a5562" stroke="#1e242c" strokeWidth={2} />
      <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} stroke="#5e6a78" strokeWidth={5.5} strokeDasharray="8 5" fill="none" strokeLinecap="round" />
      <path d={`M${mx},${my - 4} Q${mx - 6},${my + 26 + sw} ${mx + 2},${my + 48}`} stroke="#4a5562" strokeWidth={5} strokeDasharray="7 4" fill="none" strokeLinecap="round" />
    </g>
  );
};

// Articulated 5-finger close-up human hand (never finger-less oval potato!)
export const ArticulatedHand: React.FC<{
  x: number; y: number; s?: number; rot?: number; curl?: number; skin?: string; sleeve?: string; press?: number; point?: boolean;
}> = ({x, y, s = 1, rot = 0, curl = 0, skin = '#c28a62', sleeve = '#242c4c', press = 0, point = true}) => {
  const sh = mix(skin, '#4a2818', 0.28);
  const idxY = 8 + press * 14;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      {/* sleeve & forearm */}
      <path d="M56,-36 L260,-72 L272,64 L54,48Z" fill={sleeve} />
      <path d="M54,40 L272,56 L272,68 L54,50Z" fill={mix(sleeve, '#0a0c18', 0.4)} />
      <rect x={44} y={-40} width={22} height={92} rx={8} fill={mix(sleeve, '#ffe6b0', 0.18)} />
      {/* wrist & palm */}
      <path d="M-26,-28 Q16,-36 52,-32 L54,42 Q12,48 -28,34 Q-42,10 -26,-28Z" fill={skin} stroke={sh} strokeWidth={2} />
      {/* thumb */}
      <path d={point ? `M-18,22 Q-44,${30 - curl * 8} -68,${18 - curl * 10} Q-76,8 -62,0 L-22,6Z` : `M-14,-24 Q-38,-46 -58,-34 Q-64,-24 -48,-14 L-16,-6Z`} fill={skin} stroke={sh} strokeWidth={2} />
      {/* curled fingers */}
      {(point ? [12, 24, 34] : [-12, 2, 16, 30]).map((fy, i) => (
        <rect key={i} x={(point ? -64 : -58) + i * 5} y={fy - curl * 4} width={(point ? 44 : 46) - i * 3} height={13} rx={6} fill={mix(skin, '#3a2014', point ? 0.14 : 0.08)} stroke={sh} strokeWidth={1.6} />
      ))}
      {/* extended pointing index finger reaching cleanly to target */}
      {point && (
        <>
          <path d={`M-24,-24 L${-110},${-22 + idxY * 0.4} Q${-122},${-14 + idxY * 0.4} ${-110},${-6 + idxY * 0.4} L-24,-4Z`} fill={skin} stroke={sh} strokeWidth={2} />
          <ellipse cx={-106} cy={-14 + idxY * 0.4} rx={6} ry={4} fill={mix(skin, '#fff6ea', 0.35)} opacity={0.75} />
        </>
      )}
    </g>
  );
};

export const Sheep: React.FC<{x: number; y: number; s?: number; f?: number; t: number; graze?: number; walkV?: number; seed?: number; light?: Light}> = ({
  x, y, s = 1, f = 1, t, graze = 1, walkV = 0, seed = 0, light = LIGHT0,
}) => {
  const ph = t * (walkV > 0 ? 7 : 0) + seed;
  const hb = graze * (0.5 + 0.5 * Math.sin(t * 1.7 + seed * 3));
  const wool = mix('#fbf4e6', light.key, 0.15);
  const wsh = mix('#fbf4e6', light.shade, 0.35);
  const leg = (dx: number, o: number) => <line x1={dx} y1={-14} x2={dx + Math.sin(ph + o) * 5} y2={6} stroke="#3a2c2a" strokeWidth={5} strokeLinecap="round" />;
  return (
    <g transform={`translate(${x},${y}) scale(${s * f},${s})`}>
      <ellipse cx={0} cy={6} rx={34} ry={5} fill="rgba(20,14,40,0.24)" />
      {leg(-20, 0)}{leg(-10, 3)}{leg(14, 1.5)}{leg(22, 4.5)}
      {[[-22, -26, 15], [-6, -32, 17], [10, -30, 16], [22, -22, 13], [-12, -16, 14], [8, -16, 15]].map(([a, b, r], i) => (
        <circle key={i} cx={a} cy={b + Math.sin(t * 2 + i + seed) * 0.6} r={r} fill={i % 2 ? wsh : wool} />
      ))}
      <g transform={`translate(30,${-24 + hb * 16}) rotate(${hb * 35})`}>
        <ellipse cx={8} cy={2} rx={12} ry={8} fill="#3a2c2a" />
        <ellipse cx={0} cy={-4} rx={7} ry={4} fill="#2a1e1e" transform={`rotate(${-20 + Math.sin(t * 3 + seed) * 10})`} />
      </g>
    </g>
  );
};

// Proportional smooth-jointed horse (zero stick legs, zero belly arcs, clean directional shadow)
export const Horse: React.FC<{x: number; y: number; s?: number; f?: number; t: number; gait?: number; speed?: number; col?: string; cap?: string; cap2?: string; light?: Light}> = ({
  x, y, s = 1, f = 1, t, gait = 1, speed = 2.2, col = '#f4efe6', cap = '#5b2a86', cap2 = '#f5c542', light = LIGHT0,
}) => {
  const ph = t * speed * Math.PI * 2;
  const bob = gait * 4.5 * Math.sin(ph * 2);
  const shd = mix(col, light.shade, 0.42);
  const leg = (hx: number, hy: number, o: number, near: boolean) => {
    const a = gait * 26 * Math.sin(ph + o);
    const k = gait * Math.max(0, 46 * Math.sin(ph + o + 1.2));
    const [s1, c1] = [Math.sin(a * D), Math.cos(a * D)];
    const K = [hx + 62 * s1, hy + 62 * c1];
    const [s2, c2] = [Math.sin((a - k) * D), Math.cos((a - k) * D)];
    const A = [K[0] + 60 * s2, K[1] + 60 * c2];
    const cl = near ? col : shd;
    return (
      <g>
        <path d={`M${hx},${hy} L${K[0]},${K[1]}`} stroke={cl} strokeWidth={near ? 21 : 18} strokeLinecap="round" fill="none" />
        <path d={`M${K[0]},${K[1]} L${A[0]},${A[1]}`} stroke={cl} strokeWidth={near ? 14 : 12} strokeLinecap="round" fill="none" />
        <path d={`M${A[0] - 8},${A[1] - 2} L${A[0] + 10},${A[1] - 2} L${A[0] + 12},${A[1] + 8} L${A[0] - 8},${A[1] + 8}Z`} fill="#32231c" />
      </g>
    );
  };
  const by = -148 + bob;
  return (
    <g transform={`translate(${x},${y}) scale(${s * f},${s})`}>
      <ellipse cx={0} cy={6} rx={124} ry={13} fill="rgba(20,14,40,0.28)" />
      {leg(-70, by + 12, 3.4, false)}{leg(60, by + 10, 0.4, false)}
      <path d={ptsPath([[-112, by], [-62, by - 36], [42, by - 38], [94, by - 22], [96, by + 24], [42, by + 40], [-60, by + 38], [-108, by + 24]])} fill={col} />
      <path d={ptsPath([[70, by - 22], [104, by - 96 + bob * 0.3], [130, by - 106], [178, by - 72], [172, by - 56], [128, by - 72], [104, by + 6]])} fill={col} />
      <path d={ptsPath([[68, by - 24], [98, by - 94], [120, by - 108], [96, by - 66 + Math.sin(t * 6) * 3], [82, by - 34]])} fill={mix('#e8dcc8', '#5e4030', 0.48)} />
      <path d={`M${-108},${by - 6} Q${-152 + Math.sin(t * 5) * 8},${by + 12} ${-144 + Math.sin(t * 4 + 1) * 10},${by + 74}`} stroke={mix('#e8dcc8', '#5e4030', 0.48)} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={ptsPath([[-70, by - 38], [44, by - 40], [56, by + 32], [30, by + 56 + Math.sin(t * 7) * 3], [-50, by + 58 + Math.sin(t * 7 + 1) * 3], [-78, by + 26]])} fill={cap} />
      <path d={`M-74,${by + 32} Q-10,${by + 64} 54,${by + 30}`} stroke={cap2} strokeWidth={5} fill="none" />
      <path d={`M124,${by - 98} l6,-16 l6,14`} fill={col} />
      {leg(-60, by + 16, 0, true)}{leg(70, by + 14, 3.6, true)}
    </g>
  );
};

export const horseSeat = (x: number, y: number, s: number, f: number, t: number, gait = 1, speed = 2.2) => [
  x - 10 * s * f,
  y + (-186 + gait * 4.5 * Math.sin(t * speed * Math.PI * 4)) * s,
];

export const LOOKS: Record<string, Look> = {
  mother: {robe: '#763b74', cloak: '#2c58cf', head: '#2c58cf', kind: 'veil', trim: '#f2c14e', skin: '#b07a55', h: 0.96, w: 1.02},
  jurayj: {robe: '#efe6d4', head: '#7a5234', sash: '#f2a93b', kind: 'hood', skin: '#b98258', trim: '#d9c49a', cloak: '#8a6040'},
  woman: {robe: '#c8213a', cloak: '#9e1a30', head: '#c8213a', kind: 'veil', trim: '#f2c14e', skin: '#c49170'},
  shepherd: {robe: '#668438', head: '#e6d7b4', kind: 'man', cloak: '#48592a', skin: '#a8714c', sash: '#b5532e'},
  rider: {robe: '#5b2a86', head: '#f7f2e6', kind: 'turban', cloak: '#f5c542', trim: '#f5c542', skin: '#b07a55', sash: '#f5c542'},
  girl: {robe: '#49a8d8', head: '#2b7aa8', cloak: '#2b7aa8', kind: 'veil', skin: '#a8714c', h: 0.92, w: 0.92},
  nurse: {robe: '#1f9e75', head: '#126e52', cloak: '#126e52', kind: 'veil', trim: '#f2d27a', skin: '#b98258'},
};

const CROWD = [
  ['#b5532e', '#e8dcc0', 'man'],
  ['#c99a3b', '#7a4e2d', 'turban'],
  ['#4e7c83', '#e6d7b4', 'man'],
  ['#7a4e2d', '#d9c49a', 'man'],
  ['#59627a', '#efe6d4', 'turban'],
  ['#cdb27e', '#8a3b2a', 'man'],
  ['#7d2e3a', '#e8dcc0', 'turban'],
  ['#7c7a3a', '#c8b48a', 'man'],
  ['#a0684a', '#3f4a5a', 'man'],
  ['#3f6b5a', '#e0cfa4', 'turban'],
];
export const crowdLook = (i: number): Look => {
  const c = CROWD[((i % CROWD.length) + CROWD.length) % CROWD.length];
  return {
    robe: c[0],
    head: c[1],
    kind: c[2] as any,
    skin: ['#a8714c', '#b98258', '#8f5d3d', '#c49170'][i % 4],
    cloak: i % 3 === 0 ? mix(c[0], '#2a1e30', 0.35) : undefined,
    sash: i % 2 ? mix(c[1], '#5a3a2a', 0.3) : undefined,
    w: 0.92 + (i % 4) * 0.05,
    h: 0.94 + ((i * 7) % 5) * 0.03,
  };
};
