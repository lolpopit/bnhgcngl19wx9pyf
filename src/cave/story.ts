// 2026-12-25 timeline (video time t = VO time + 0.2): Sahih al-Bukhari 2272, the three men in the cave. Pure function of t.
import * as THREE from 'three';
import {CaveWorld, HUT, PAST, Light, mixLight, BOULDER_R} from './world';
import {Pose, V, walk, REST} from './rig';
import {clamp, lerp, seg, sm, eio, eo, hash, breath} from './util';

export const END = 68.4;
const PI = Math.PI;
type Cam = {p: V; l: V; fov: number};
type Shot = {a: number; b: number; set: 'cave' | 'ext' | 'hut' | 'past'; L: (u: number, t: number) => Light; cam: (u: number, t: number) => Cam; beam?: boolean};
const lin = (p0: V, p1: V, u: number): V => [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)];
const mv = (p0: V, l0: V, p1: V, l1: V, fov = 38, e = eio) => (u: number): Cam => { const k = e(u); return {p: lin(p0, p1, k), l: lin(l0, l1, k), fov}; };
const off = (o: V, v: V): V => [o[0] + v[0], o[1] + v[1], o[2] + v[2]];
const H = (v: V) => off(HUT, v), P = (v: V) => off(PAST, v);
// ---------------------------------------------------------------- light presets
const NIGHT: Light = {sunC: '#a9bcff', sunI: 1.9, sunDir: [0.5, 0.55, 0.67], hemS: '#5a6c9c', hemG: '#241c18', hemI: 0.95, fog: '#141c40', fogNear: 14, fogFar: 95, top: '#050a1e', hor: '#1c2a5a', stars: 1, exp: 1.25, fillI: 45, fillC: '#4a64a0', fillP: [0, 3.4, -5.2], tgt: [-1, 1.5, -2]};
const HUT_NIGHT: Light = {fillI: 16, fillC: '#ffc88a', fillP: [HUT[0] + 0.5, 2.2, 4.6], sunC: '#000', sunI: 0, sunDir: [0.3, 0.8, 0.5], hemS: '#6a78a8', hemG: '#2a2020', hemI: 0.22, fog: '#120f1c', fogNear: 10, fogFar: 40, top: '#050a1e', hor: '#1c2a5a', stars: 1, exp: 1.25, tgt: HUT};
const HUT_DAWN: Light = {...HUT_NIGHT, hemS: '#ffd8b0', hemG: '#6a4a3a', hemI: 0.5, fog: '#3a2a2a', top: '#5a6aa8', hor: '#ffb48a', stars: 0, exp: 1.2};
const HUT_DAY: Light = {...HUT_NIGHT, hemS: '#fff0d8', hemG: '#8a6a4a', hemI: 0.5, fillI: 9, fillC: '#fff4e0', fog: '#c8b8a0', fogNear: 14, fogFar: 60, top: '#4a88d4', hor: '#e9eef0', stars: 0, exp: 1.1};
const PAST_DAY: Light = {sunC: '#fff0d4', sunI: 2.7, sunDir: [-0.45, 0.6, 0.65], hemS: '#bcd2ee', hemG: '#8a7a44', hemI: 0.8, fog: '#dfe6ea', fogNear: 30, fogFar: 170, top: '#3f7fd0', hor: '#e2ecf2', stars: 0, exp: 1.05, tgt: PAST};
const PAST_LOW: Light = {...PAST_DAY, sunC: '#ffd89a', sunI: 2.5, sunDir: [-0.55, 0.38, 0.7], hemS: '#d8c8d8', hemI: 0.75, fog: '#f0d4b0', top: '#4a6cb0', hor: '#ffc890'};
const DAWN: Light = {sunC: '#ffb070', sunI: 2.6, sunDir: [0.42, 0.26, 0.86], hemS: '#e0b8b0', hemG: '#6a5040', hemI: 0.62, fog: '#f0b898', fogNear: 30, fogFar: 200, top: '#3a4a90', hor: '#ff9e6a', stars: 0.15, exp: 1.12, tgt: [0, 2, 2]};
const DAWN_IN: Light = {...DAWN, sunI: 2.2, hemI: 0.42, fillI: 0.8, fillC: '#ffb888', fillP: [0, 3, -4], tgt: [0, 1.5, -3]};
const LG = (L: Light) => () => L;
const LM = (a: Light, b: Light, e = (x: number) => x) => (u: number) => mixLight(a, b, e(u));
// ---------------------------------------------------------------- shots
export const SHOTS: Shot[] = [
  // 0 hook: inside, three silhouettes against the moonlit mouth (frame 1 already moving)
  {a: 0, b: 1.0, set: 'cave', L: LG(NIGHT), cam: mv([2.4, 1.1, -11.0], [0, 2.0, 0.5], [1.4, 1.3, -9.6], [0, 2.1, 0.5], 38)},
  // 1 outside: the boulder tumbles down the mountain and slams into the mouth
  {a: 1.0, b: 2.7, set: 'ext', L: LG(NIGHT), cam: mv([6.5, 3.4, 15.0], [1.0, 4.0, 3.0], [5.2, 2.8, 12.2], [0.4, 2.6, 1.5], 40)},
  // 2 sealed: three men in the dark push against it
  {a: 2.7, b: 4.7, set: 'cave', L: LG(NIGHT), cam: mv([0.3, 1.5, -7.6], [0, 1.6, -2.4], [1.0, 1.7, -6.6], [0, 1.6, -2.4], 38)},
  // 3 the one who speaks
  {a: 4.7, b: 6.2, set: 'cave', L: LG(NIGHT), cam: mv([1.3, 1.5, -2.3], [-0.1, 1.35, -5.6], [0.8, 1.5, -2.8], [-0.1, 1.35, -5.7], 38)},
  // 4 save us: low dolly in on the three
  {a: 6.2, b: 7.95, set: 'cave', L: LG(NIGHT), cam: mv([0.2, 1.0, -2.1], [0.1, 1.35, -5.8], [0.2, 1.3, -3.0], [0.1, 1.4, -5.8], 42)},
  // 5 the first man
  {a: 7.95, b: 9.3, set: 'cave', L: LG(NIGHT), cam: mv([-0.8, 1.5, -2.5], [-1.5, 1.35, -5.6], [-1.1, 1.5, -3.0], [-1.5, 1.35, -5.6], 34)},
  // 6 hut at night: man with the bowl, the old parents asleep
  {a: 9.3, b: 12.6, set: 'hut', L: LG(HUT_NIGHT), cam: mv(H([1.6, 1.6, 6.4]), H([-0.8, 1.15, -0.4]), H([0.4, 1.5, 5.0]), H([-0.9, 1.1, -0.4]), 40)},
  // 7 he enters with the bowl, they are asleep
  {a: 12.6, b: 15.3, set: 'hut', L: LG(HUT_NIGHT), cam: mv(H([0.8, 1.5, 5.6]), H([0.8, 1.15, 1.4]), H([0.3, 1.45, 5.0]), H([0.6, 1.15, 1.2]), 40)},
  // 8 waiting: bowl close, the window turns to dawn
  {a: 15.3, b: 17.4, set: 'hut', L: (u, t) => mixLight(HUT_NIGHT, HUT_DAWN, sm(15.3, 20.2, t)), cam: mv(H([1.0, 1.5, 3.8]), H([0.1, 1.2, 1.0]), H([0.7, 1.4, 3.4]), H([0.1, 1.15, 1.0]), 34)},
  // 9 the children crying at his feet
  {a: 17.4, b: 19.9, set: 'hut', L: (u, t) => mixLight(HUT_NIGHT, HUT_DAWN, sm(15.3, 20.2, t)), cam: mv(H([0.0, 0.9, 4.4]), H([0.0, 0.75, 1.9]), H([0.2, 1.0, 3.8]), H([0.0, 0.75, 1.9]), 40)},
  // 10 O Allah, free us: man 0 kneels with raised hands
  {a: 19.9, b: 23.0, set: 'cave', L: LG(NIGHT), cam: mv([-0.4, 1.2, -2.1], [-1.6, 0.95, -5.2], [-1.2, 1.15, -2.9], [-1.6, 1.0, -5.2], 38)},
  // 11 the rock slides a little: light cuts in
  {a: 23.0, b: 25.0, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.6, 1.7, -6.6], [-1.6, 1.8, -1.0], [2.0, 1.8, -6.0], [-1.8, 1.8, -0.6], 46)},
  // 12 not enough
  {a: 25.0, b: 26.35, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.2, 1.6, -5.6], [-1.3, 1.5, -2.2], [1.6, 1.7, -5.0], [-1.3, 1.5, -2.2], 44)},
  // 13 the second man
  {a: 26.35, b: 27.9, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([1.4, 1.5, -2.4], [0.1, 1.35, -5.9], [1.0, 1.5, -2.9], [0.1, 1.35, -5.9], 34)},
  // 14 hut, daylight: he and she, gold on the table
  {a: 27.9, b: 30.7, set: 'hut', L: LG(HUT_DAY), cam: mv(H([0.5, 1.5, 7.6]), H([0.55, 1.3, 0.4]), H([0.55, 1.45, 6.6]), H([0.55, 1.3, 0.4]), 38)},
  // 15 she raises her hand: fear Allah
  {a: 30.7, b: 32.9, set: 'hut', L: LG(HUT_DAY), cam: mv(H([-1.2, 1.55, 2.6]), H([1.1, 1.45, 0.4]), H([-0.7, 1.5, 2.2]), H([1.1, 1.45, 0.4]), 34)},
  // 16 he leaves her and the gold behind
  {a: 32.9, b: 35.45, set: 'hut', L: LG(HUT_DAY), cam: mv(H([4.2, 1.5, -4.0]), H([-0.3, 1.1, 1.6]), H([3.8, 1.5, -3.4]), H([-0.6, 1.1, 2.2]), 44)},
  // 17 O Allah: man 1 kneels
  {a: 35.45, b: 38.5, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([1.2, 1.2, -2.1], [0.1, 0.95, -5.4], [0.7, 1.15, -2.9], [0.1, 1.0, -5.4], 38)},
  // 18 it slides more: a wedge rock drops in the gap
  {a: 38.5, b: 40.35, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.6, 1.8, -6.2], [-1.8, 1.7, -0.8], [2.0, 1.9, -5.4], [-1.9, 1.6, -0.6], 46)},
  // 19 still not enough: a man tries the gap
  {a: 40.35, b: 41.75, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.4, 1.6, -4.8], [-0.8, 1.5, -1.6], [1.9, 1.6, -4.4], [-0.8, 1.5, -1.6], 42)},
  // 20 the third man
  {a: 41.75, b: 43.0, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.6, 1.5, -2.5], [1.7, 1.35, -5.5], [2.2, 1.5, -2.9], [1.7, 1.35, -5.5], 34)},
  // 21 pasture: the worker walks away and leaves his pay
  {a: 43.0, b: 45.0, set: 'past', L: LG(PAST_DAY), cam: mv(P([-2.6, 0.9, 6.4]), P([0.8, 1.0, -1.0]), P([-2.0, 0.95, 5.8]), P([1.0, 1.0, -1.8]), 38)},
  // 22 time-lapse: the money grows into a herd
  {a: 45.0, b: 47.75, set: 'past', L: LG(PAST_DAY), cam: mv(P([5.0, 3.0, 14.0]), P([0, 0.9, -5.0]), P([7.0, 10.0, 22.0]), P([0, 0.6, -6.0]), 42)},
  // 23 years later: he comes back up the path
  {a: 47.75, b: 49.3, set: 'past', L: LG(PAST_LOW), cam: mv(P([2.0, 1.2, 9.8]), P([0.4, 1.3, -1.0]), P([1.6, 1.3, 8.6]), P([0.4, 1.3, -1.0]), 38)},
  // 24 all of it is yours
  {a: 49.3, b: 51.55, set: 'past', L: LG(PAST_LOW), cam: mv(P([-0.4, 1.6, 6.0]), P([0.0, 1.3, 0.2]), P([0.4, 1.6, 5.6]), P([0.0, 1.3, 0.2]), 38)},
  // 25 do not mock me
  {a: 51.55, b: 53.75, set: 'past', L: LG(PAST_LOW), cam: mv(P([-0.6, 1.55, 5.6]), P([1.1, 1.4, 0.0]), P([0.2, 1.5, 5.0]), P([1.1, 1.4, 0.0]), 36)},
  // 26 I am not: the herd is driven away behind them
  {a: 53.75, b: 55.75, set: 'past', L: LG(PAST_LOW), cam: mv(P([1.2, 1.55, 5.6]), P([-0.9, 1.4, 0.0]), P([0.8, 1.5, 5.0]), P([-0.9, 1.4, 0.0]), 36)},
  // 27 O Allah: man 2 kneels
  {a: 55.75, b: 59.0, set: 'cave', beam: true, L: LG(NIGHT), cam: mv([2.3, 1.2, -2.1], [1.7, 0.95, -5.2], [1.9, 1.15, -2.9], [1.7, 1.0, -5.2], 38)},
  // 28 the rock rolls away: dawn floods the mountain
  {a: 59.0, b: 60.7, set: 'ext', L: LM(NIGHT, DAWN, (x) => sm(0, 0.6, x)), cam: mv([11.0, 3.0, 24.0], [2.0, 2.8, 3.0], [8.5, 2.6, 20.0], [1.0, 2.6, 2.5], 40)},
  // 29 they walk out into the light
  {a: 60.7, b: 62.5, set: 'cave', L: LG(DAWN_IN), cam: mv([-0.2, 0.8, 7.0], [0.2, 1.5, -1.0], [-0.1, 0.95, 5.0], [0.2, 1.55, 0.0], 38)},
  // 30 crane up: three tiny figures down the slope at sunrise
  {a: 62.5, b: 65.0, set: 'ext', L: LG(DAWN), cam: mv([13.0, 3.6, 22.0], [0.5, 2.8, 4.0], [17.0, 12.0, 30.0], [0.0, 3.0, 4.0], 38)},
  // 31 end: the mountain at sunrise, source card
  {a: 65.0, b: END + 0.1, set: 'ext', L: LG(DAWN), cam: mv([0.0, 2.0, 17.0], [0.0, 5.5, 0.0], [0.0, 2.6, 16.0], [0.0, 7.5, 0.0], 36)},
];
export const shotAt = (t: number) => { let i = SHOTS.findIndex((s) => t >= s.a && t < s.b); if (i < 0) i = SHOTS.length - 1; return {i, s: SHOTS[i], u: clamp((t - SHOTS[i].a) / (SHOTS[i].b - SHOTS[i].a))}; };
export const camAt = (t: number) => { const {s, u, i} = shotAt(t); const c = s.cam(u, t); return {pos: new THREE.Vector3(...c.p), tgt: new THREE.Vector3(...c.l), fov: c.fov, i}; };
export const lightAt = (t: number) => { const {s, u} = shotAt(t); return s.L(u, t); };
// camera shake envelope (slam, slides, roll)
export const shakeAt = (t: number) => 0.09 * Math.exp(-Math.max(0, t - 2.0) * 4.5) * (t >= 1.95 && t < 3.5 ? 1 : 0) + 0.04 * Math.exp(-Math.abs(t - 23.9) * 1.4) + 0.045 * Math.exp(-Math.abs(t - 39.0) * 1.4) + 0.06 * Math.exp(-Math.abs(t - 60.0) * 1.0);
export const flashAt = (t: number) => 0.9 * Math.exp(-Math.max(0, t - 1.95) * 9) * (t >= 1.95 && t < 2.8 ? 1 : 0);

// ---------------------------------------------------------------- boulder
const X1 = 0.95, X2 = 1.65;
export const boulderX = (t: number) => t < 59 ? X1 * eio(seg(t, 23.2, 24.5)) + (X2 - X1) * eio(seg(t, 38.7, 39.9)) * (t > 30 ? 1 : 0) : X2;
const placeBoulder = (W: CaveWorld, t: number) => {
  const b = W.boulder; const R = BOULDER_R;
  if (t < 1.0) { b.visible = false; return; }
  b.visible = true;
  if (t < 2.0) { const q = (t - 1.0); const k = q * q; b.position.set(lerp(6.5, 0, k), lerp(17, 2.0, k), lerp(10, 1.5, k)); b.rotation.set(-q * 5.5 * (1 - k * 0.5), q * 2.0, -q * 3.0); return; }
  if (t < 59) { const bounce = 0.22 * Math.exp(-(t - 2) * 7) * Math.abs(Math.sin((t - 2) * 11)); const x = boulderX(t); b.position.set(x, 2.0 + bounce, 1.5); b.rotation.set(0.0, 0.5, -x / R); return; }
  const q = (t - 59.0) / 2.4; const k = q * q; b.position.set(1.65 + 7 * k, 2.0 + 1.4 * Math.min(1, q * 2.5), 1.5 + 17 * k); b.rotation.set((17 * k) / R, 0.5, -(1.65 + 7 * k) / R);
};
// ---------------------------------------------------------------- poses
const idle = (t: number, seed: number, extra: Pose = {}): Pose => { const b = breath(t, 3.8 + (seed % 3) * 0.4, seed * 0.31); return {...REST, bob: b * 0.004, side: Math.sin(t * 0.6 + seed) * 0.012, headY: Math.sin(t * 0.43 + seed * 2) * 0.12, head: 0.02 * b, ...extra}; };
const cup = (t: number, seed: number, head = 0.3): Pose => ({...idle(t, seed), hL: [0.1, 1.08, 0.3], hR: [-0.1, 1.08, 0.3], shL: 'cup', shR: 'cup', head, sh: 0.1});
const push = (t: number, seed: number, amt: number): Pose => { const s = Math.sin(t * 7 + seed) * 0.5; return {...idle(t, seed), crouch: 0.1 * amt, lean: 0.38 * amt, fL: [0.13, 0.06, 0.34 * amt], fR: [-0.13, 0.06, -0.3 * amt], hL: [0.19, 1.22, 0.52 + 0.05 * s], hR: [-0.19, 1.2, 0.52 - 0.05 * s], shL: 'push', shR: 'push', head: 0.12, sh: 0.3 * amt, bob: 0.01 * s}; };
const dua = (t: number, seed: number, k: number): Pose => ({...idle(t, seed), kneel: 0.95 * k, crouch: 0, lean: -0.04, hL: [0.18, lerp(1.0, 1.0, k), 0.42], hR: [-0.18, lerp(1.0, 1.0, k), 0.42], shL: 'cup', shR: 'cup', head: lerp(0.05, -0.28, k), sh: 0.2 * k, headY: 0});
const kneelWait = (t: number, seed: number): Pose => ({...idle(t, seed), kneel: 0.95, lean: 0.1, hL: [0.2, 0.52, 0.22], hR: [-0.2, 0.52, 0.22], shL: 'relax', shR: 'relax', head: 0.3});
const talk = (t: number, seed: number): Pose => { const s = Math.sin(t * 3.1 + seed); return {...idle(t, seed), hR: [-0.28, 1.15 + 0.08 * s, 0.34], shR: 'open', hL: [0.25, 0.9, 0.1], headY: 0.25 * Math.sin(t * 1.7), head: 0.04}; };
type Act = {pos: V; ry: number; pose: Pose};
const hideAll = (W: CaveWorld) => { W.men.forEach((f) => (f.g.visible = false)); const E = W.extra; [E.kidA, E.kidB, E.woman, E.worker].forEach((f) => (f.g.visible = false)); E.elderA.visible = E.elderB.visible = false; W.herd.forEach((a) => (a.g.visible = false)); W.bowl.visible = false; W.pouch.visible = false; W.jam.visible = false; };
const put = (f: any, a: Act, t: number, prev?: Pose) => { f.g.visible = true; f.set(a.pose, a.pos, a.ry, t, prev); };
const walkTo = (t: number, t0: number, t1: number, p0: V, p1: V, seed: number, stride = 0.62, extra: Pose = {}): Act => {
  const k = eio(seg(t, t0, t1)); const pos: V = [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k), lerp(p0[2], p1[2], k)]; const dist = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) * k; const moving = t > t0 && t < t1;
  const ry = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]); const sp = moving ? clamp(Math.min(seg(t, t0, t0 + 0.35), 1 - seg(t, t1 - 0.35, t1)) * 1.4, 0.35, 1) : 0;
  return {pos, ry, pose: moving ? walk((dist / stride) * PI + seed, stride * sp, extra) : idle(t, seed, extra)};
};
const CP: V[] = [[-1.5, 0, -5.6], [0.1, 0, -6.0], [1.7, 0, -5.5]];
const PUSHP: V[] = [[-1.3, 0, -2.75], [0.2, 0, -2.85], [1.6, 0, -2.7]];
const DUAP: V[] = [[-1.6, 0, -5.2], [0.1, 0, -5.4], [1.7, 0, -5.2]];
const caveMen = (W: CaveWorld, t: number) => {
  const acts: Act[] = [0, 1, 2].map((i) => {
    const seed = 11 + i; const base = CP[i];
    if (t < 2.7) return {pos: base, ry: 0, pose: idle(t, seed, {headY: 0.5 * Math.sin(t * 5 + i), head: 0.05})};
    if (t < 4.7) { const pp = PUSHP[i]; const w = walkTo(t, 2.75, 3.7, base, pp, seed, 0.7); if (t < 3.7) return w; return {pos: pp, ry: 0, pose: push(t, seed, sm(3.7, 4.0, t))}; }
    if (t < 6.2) { const pp = PUSHP[i]; const w = walkTo(t, 4.6, 5.4, pp, base, seed, 0.7); if (t < 5.4) return w; return i === 1 ? {pos: base, ry: 0, pose: talk(t, seed)} : {pos: base, ry: 0, pose: idle(t, seed, {lean: 0.3 * (1 - sm(5.8, 6.2, t)), hL: [0.22, 0.7, 0.25], hR: [-0.22, 0.7, 0.25], head: 0.2})}; }
    if (t < 8.0) return {pos: base, ry: 0, pose: cup(t, seed, 0.12)};
    return {pos: base, ry: 0, pose: idle(t, seed)};
  });
  // praying windows: the praying man kneels forward and raises his hands; the others kneel and listen
  const praying = (i: number, a: number, b: number) => { const k = sm(a - 0.9, a + 0.5, t) * (1 - sm(b - 0.1, b + 0.5, t)); return k; };
  const win: [number, number][] = [[8.0, 23.4], [26.4, 38.8], [41.8, 59.1]];
  for (let i = 0; i < 3; i++) { const [a, b] = win[i]; const k = praying(i, a, b);
    if (k > 0.001) acts[i] = {pos: [lerp(CP[i][0], DUAP[i][0], k), 0, lerp(CP[i][2], DUAP[i][2], k)], ry: lerp(0, 0.0, k), pose: dua(t, 11 + i, k)};
    for (let j = 0; j < 3; j++) if (j !== i && t >= a - 0.6 && t < b + 0.4) { const kk = sm(a - 0.4, a + 0.6, t) * (1 - sm(b - 0.1, b + 0.5, t)); if (kk > 0.01) acts[j] = {pos: [CP[j][0] + (j === 1 ? 0.0 : 0), 0, CP[j][2] - 0.2 * kk], ry: PI * 0.0 + (j < i ? -0.5 : 0.5) * kk, pose: {...kneelWait(t, 11 + j), kneel: 0.95 * kk, head: 0.3 * kk}}; } }
  // reactions at the slides
  const slide = (t0: number, t1: number) => sm(t0 - 0.2, t0 + 0.3, t) * (1 - sm(t1 - 0.2, t1 + 0.3, t));
  const r1 = slide(23.0, 26.3);
  if (r1 > 0.01) [0, 1, 2].forEach((i) => { const pp = PUSHP[i]; acts[i] = {pos: [lerp(acts[i].pos[0], pp[0] - 0.2 * (i === 0 ? 1 : 0), r1), 0, lerp(acts[i].pos[2], i === 0 ? -2.4 : -3.0, r1)], ry: lerp(acts[i].ry, i === 0 ? -0.5 : -0.2, r1),
    pose: i === 0 ? {...idle(t, 11), hR: [-0.15, 1.35, 0.6], shR: 'push', hL: [0.2, 1.0, 0.3], lean: 0.2 * r1, head: 0.1} : {...idle(t, 11 + i, {headY: -0.5 * r1, head: 0.1, lean: 0.1 * r1})}}; });
  const r2 = slide(38.5, 41.8);
  if (r2 > 0.01) [0, 1, 2].forEach((i) => { const try2 = i === 2 ? sm(40.3, 40.9, t) * (1 - sm(41.4, 41.8, t)) : 0; acts[i] = {pos: [lerp(acts[i].pos[0], i === 2 ? -0.6 : CP[i][0], r2 * (i === 2 ? try2 : 0.5)), 0, lerp(acts[i].pos[2], i === 2 ? -1.7 : -3.0, r2 * (i === 2 ? try2 : 0.5))], ry: lerp(acts[i].ry, i === 2 ? -0.9 : -0.3, r2),
    pose: i === 2 && try2 > 0.05 ? {...push(t, 13, try2), hL: [0.3, 1.1, 0.5], hR: [-0.3, 1.4, 0.55]} : {...idle(t, 11 + i, {headY: -0.4 * r2, head: 0.12})}}; });
  // walk out (t >= 59.6)
  if (t >= 59.4) { const xs = [-0.3, 0.9, 1.9]; const dl = [0.0, 0.4, 0.2]; for (let i = 0; i < 3; i++) { const from: V = [DUAP[i][0], 0, DUAP[i][2]]; const to: V = [xs[i], 0, 8.5 + i * 0.4]; const st = 60.2 + dl[i]; const rise = sm(59.1, 60.2, t);
    if (t < st) acts[i] = {pos: from, ry: 0, pose: {...dua(t, 11 + i, 1 - rise), kneel: 0.95 * (1 - rise)}}; else acts[i] = walkTo(t, st, st + 5.0, from, to, 11 + i, 0.66); } }
  W.men.forEach((f, i) => { const a = acts[i]; put(f, a, t, undefined); });
};
const stage = (W: CaveWorld, t: number, sh: {i: number; s: Shot; u: number}) => {
  hideAll(W); const E = W.extra; const set = sh.s.set;
  W.boulder.visible = set === 'cave' || set === 'ext'; placeBoulder(W, t); if (!(set === 'cave' || set === 'ext')) W.boulder.visible = false;
  if (t > 38.9 && t < 59.6 && (set === 'cave' || set === 'ext')) { W.jam.visible = true; const q = clamp((t - 38.95) / 0.35); W.jam.position.set(-1.95, 0.55 + (1 - q * q) * 3.0, 0.3); W.jam.rotation.set(t * 0.1, 0.4, 0.2 * (1 - q)); }
  if (set === 'cave') caveMen(W, t);
  if (set === 'ext') { if (t >= 62.4) { [0, 1, 2].forEach((i) => { const xs = [-0.3, 0.9, 1.9]; const from: V = [xs[i], 0, 8.5 + i * 0.4]; const to: V = [xs[i] + 3 + i, 0, 26 + i * 1.5]; put(W.men[i], walkTo(t, 62.4, 70, from, to, 11 + i, 0.66), t); }); } if (t >= 59.0 && t < 62.4) caveMen(W, t); }
  const [hx, , hz] = HUT; const hl = (v: V): V => [hx + v[0], v[1], hz + v[2]]; const pl = (v: V): V => [PAST[0] + v[0], v[1], PAST[2] + v[2]];
  if (set === 'hut') {
    const night = sh.s.a < 20.5 && sh.s.a > 9; const dawnK = sm(15.3, 20.2, t);
    if (sh.s.a < 27) { // memory of the first man
      E.elderA.visible = E.elderB.visible = true; const br = (i: number) => breath(t, 4.2 + i * 0.5, i) * 0.012; W.elderBlankets.forEach((b, i) => { b.scale.set(1, 1 + br(i) * 3, 0.95 + br(i) * 3); });
      const m = W.men[0]; let a: Act;
      if (t < 12.6) a = {pos: hl([-0.3, 0, 0.6]), ry: 0.3, pose: cup(t, 11, 0.45)};
      else if (t < 15.3) { const w = walkTo(t, 12.7, 14.3, [HUT[0] + 3.0, 0, 3.8], hl([0.1, 0, 1.0]), 11, 0.55, {hL: [0.1, 1.08, 0.3], hR: [-0.1, 1.08, 0.3], shL: 'cup', shR: 'cup'}); a = {...w, ry: t < 14.3 ? w.ry : lerp(w.ry, 0.0, sm(14.3, 14.7, t))}; if (t >= 14.3) a.pose = cup(t, 11, 0.5); }
      else a = {pos: hl([0.1, 0, 1.0]), ry: 0.0, pose: cup(t, 11, 0.5 + 0.1 * Math.sin(t * 0.7))};
      put(m, a, t); const hs = m.hands(a.pose); W.bowl.visible = true; W.bowl.position.set((hs.L[0] + hs.R[0]) / 2, (hs.L[1] + hs.R[1]) / 2 - 0.04, (hs.L[2] + hs.R[2]) / 2 + 0.0);
      if (t >= 17.3) { const kids: [any, V, number][] = [[E.kidA, hl([-0.3, 0, 2.0]), 0.2], [E.kidB, hl([0.4, 0, 1.9]), -0.2]]; kids.forEach(([k, p, ry], i) => { const s = Math.sin(t * 9 + i * 2) * 0.5; put(k, {pos: p, ry, pose: {...idle(t, 21 + i), hL: [0.09, 1.5, 0.16], hR: [-0.09, 1.5, 0.16], shL: 'relax', shR: 'relax', head: 0.35 + 0.05 * s, bob: 0.012 * s, sh: 0.5 + 0.3 * s, headY: 0.25 * Math.sin(t * 1.3 + i)}}, t); }); }
    } else if (sh.s.a < 36) { // memory of the second man
      const m = W.men[1], w = E.woman; const wp: V = hl([1.4, 0, 0.5]);
      const step = sm(30.8, 31.4, t); // she raises her hand at "fear Allah"
      put(w, {pos: wp, ry: -PI / 2 - 0.1, pose: {...idle(t, 31), hR: [-0.15, lerp(0.9, 1.3, step), 0.45], shR: 'open', hL: [0.2, 0.82, 0.1], headY: 0.0, head: lerp(0.1, 0.0, step)}}, t);
      if (t < 32.9) { const back = sm(31.1, 32.2, t); put(m, {pos: hl([lerp(-0.3, -0.9, back), 0, 0.5]), ry: PI / 2 - 0.1, pose: {...idle(t, 12), lean: 0.12 * (1 - back), hR: [-0.2, 0.95, 0.3], shR: 'relax', head: 0.08, headY: 0}}, t); }
      else { put(m, walkTo(t, 33.0, 35.4, hl([-0.9, 0, 0.5]), hl([-2.2, 0, 4.6]), 12, 0.62), t); }
      W.goldPile.visible = true;
    }
  }
  if (set === 'past') {
    const m = W.men[2], wk = E.worker; W.pouch.visible = t < 47.0 || true; W.pouch.position.set(0.6, 0, 0.2); W.pouch.visible = t < 46.0;
    const emp: V = pl([-1.3, 0, 0.6]);
    if (t < 45.0) { put(m, {pos: pl([-1.6, 0, 1.2]), ry: 1.5, pose: idle(t, 13, {head: 0.1})}, t); const w = walkTo(t, 43.2, 52, pl([0.9, 0, 0.8]), pl([9, 0, -22]), 41, 0.66); put(wk, w, t); }
    else if (t < 47.75) { put(m, {pos: pl([-1.4, 0, 3.4]), ry: -0.4, pose: idle(t, 13)}, t); }
    else if (t < 49.3) { put(m, {pos: pl([-1.8, 0, 1.0]), ry: 1.4, pose: idle(t, 13)}, t); put(wk, walkTo(t, 47.75, 49.3, pl([0.6, 0, -16]), pl([1.1, 0, 0.2]), 41, 0.78), t); }
    else if (t < 51.55) { const sw = sm(49.5, 50.4, t) * (1 - sm(50.9, 51.4, t)); put(m, {pos: pl([-1.1, 0, 0.1]), ry: PI / 2, pose: {...idle(t, 13), hR: [-0.35, 1.0 + 0.1 * sw, 0.35 + 0.5 * sw], shR: 'open', hL: [0.25, 0.85, 0.1], headY: 0.0}}, t); put(wk, {pos: pl([1.1, 0, 0.2]), ry: -PI / 2, pose: idle(t, 41, {head: 0.1, headY: 0.2})}, t); }
    else if (t < 53.75) { const rc = sm(52.5, 53.1, t); put(m, {pos: pl([-1.1, 0, 0.1]), ry: PI / 2, pose: idle(t, 13, {head: 0.05})}, t); put(wk, {pos: pl([1.1 + 0.25 * rc, 0, 0.2]), ry: -PI / 2, pose: {...idle(t, 41), hL: [0.3, 1.15, 0.35], hR: [-0.3, 1.15, 0.35], shL: 'open', shR: 'open', lean: -0.1 * rc, head: -0.05, headY: 0.3 * Math.sin(t * 6)}}, t); }
    else { const ch = sm(53.9, 54.4, t); put(m, {pos: pl([-1.1, 0, 0.1]), ry: PI / 2, pose: {...idle(t, 13), hR: [-0.1, lerp(0.85, 1.12, ch), 0.2], shR: 'chest', hL: [0.25, 0.85, 0.1], head: 0.0}}, t); const go = sm(55.0, 55.6, t); put(wk, {pos: pl([1.35, 0, 0.2]), ry: -PI / 2 + 0.3 * go, pose: {...idle(t, 41, {head: 0.1})}}, t); }
    // the herd: grows during the time-lapse (45-47.75), idle, then driven away from 54.5
    const nShow = t < 45.0 ? 0 : Math.round(26 * sm(45.0, 47.4, t)); W.herd.forEach((a, i) => { if (i >= nShow || t < 45.0) return; const born = 45.0 + (i / 26) * 2.4; const sc = Math.min(1, 0.001 + (t - born) * 5);
      const R = hash(i * 3.1); const ang = (i / 26) * 6.28 * 2.2 + R; const rad = 4 + (i % 9) * 1.7 + R * 2; let pos: V = [Math.cos(ang) * rad * 0.9 + 1, 0, -Math.abs(Math.sin(ang)) * rad - 3.0]; let sp = 0.0; let ry = ang + 1.2;
      if (t > 54.3) { const k = clamp((t - 54.3 - R * 0.8) / 7); pos = [pos[0] + 12 * k * eio(k) + 4 * k, 0, pos[2] - 8 * k]; sp = clamp(k * 6) * 0.8; ry = PI / 2 - 0.4; }
      a.g.visible = true; a.set(pos, ry, t, sp, sc); });
  }
};
export const applyWorld = (W: CaveWorld, t: number) => {
  const sh = shotAt(t); const L = sh.s.L(sh.u, t); W.light(L, t);
  // hut lights
  const dawn = sm(15.3, 20.2, t); const hutOn = sh.s.set === 'hut';
  const flick = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 5.3 + 1);
  const dayHut = sh.s.a >= 27 && sh.s.a < 36;
  W.lantern.intensity = hutOn ? (dayHut ? 0 : lerp(28, 6, dawn) * flick) : 0; W.lanternMesh.visible = hutOn && !dayHut; (W.lanternMesh.material as THREE.MeshBasicMaterial).color.set(dayHut ? '#000' : '#ffd68a');
  W.hutWinLight.intensity = hutOn ? (dayHut ? 40 : lerp(3.0, 22, dawn)) : 0; W.hutWinLight.color.set(dayHut ? '#fff4e0' : C2('#8fa8ff', '#ffc890', dawn));
  (W.hutWindow.material as THREE.MeshBasicMaterial).color.set(dayHut ? '#fffbe8' : C2('#1c2850', '#ffcf9a', dawn));
  W.goldPile.visible = hutOn && sh.s.a >= 27 && sh.s.a < 36; W.goldMat.emissiveIntensity = 0.5 + 0.25 * Math.sin(t * 4);
  stage(W, t, sh);
  W.updateBeam(boulderX(t) - 0.3, L, t, !!sh.s.beam && boulderX(t) > 0.3 && t < 59);
  return L;
};
const C2 = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle();
