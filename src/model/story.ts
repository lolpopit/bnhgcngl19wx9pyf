// Timeline for "Qarun" (Quran 28:76-82): every object/light/camera is a pure function of t (seconds; VO starts at 0.2 s).
import * as THREE from 'three';
import {World, PALC, PLAZA} from './world';
import {Pose, V, walk, REST, toWorld} from './rig';
import {U} from './mat';
import {clamp, lerp, seg, sm, eio, eo, aos, hash, breath, spring} from './util';

export const END = 56.4;
const PI = Math.PI;
const C = {cyan: new THREE.Color('#2fb6ff'), rose: new THREE.Color('#ff4f8b'), gold: new THREE.Color('#ffb340'), amber: new THREE.Color('#ff9a3c')};
type Act = {pos: V; ry: number; pose: Pose; vis?: boolean};
const idle = (t: number, seed: number, extra: Pose = {}): Pose => { const b = breath(t, 4 + (seed % 3) * 0.4, seed * 0.31);
  const sway = Math.sin(t * 0.7 + seed) * 0.012; return {...REST, bob: b * 0.004, side: sway, headY: Math.sin(t * 0.43 + seed * 2) * 0.08, head: 0.02 * b, ...extra}; };
const walker = (t: number, t0: number, t1: number, p0: V, p1: V, stride = 0.62, seed = 1, extra: Pose = {}) => {
  const k = eio(seg(t, t0, t1)); const pos: V = [lerp(p0[0], p1[0], k), 0, lerp(p0[2], p1[2], k)];
  const dist = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) * k; const moving = t > t0 && t < t1;
  const ry = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]); const sp = moving ? clamp(Math.min(seg(t, t0, t0 + 0.5), 1 - seg(t, t1 - 0.5, t1)) * 1.2, 0.25, 1) : 0;
  return {pos, ry, pose: moving ? walk((dist / stride) * PI, stride * sp, extra) : idle(t, seed, extra), moving};
};
// ------------------------------------------------------------------ key ring carried on a frame by four strong men
const CB_END: V = [4.2, 0, 0.3];
export const keyState = (t: number) => {
  if (t < 3.5) { const k = seg(t, 0, 3.5); return {c: [0, 0, lerp(-5.2, 0.9, k)] as V, h: 0, dist: k * 6.1, lift: 1, moving: true}; }
  if (t < 22.9) return {c: [0, 0, 0.9] as V, h: 0, dist: 6.1, lift: 0, moving: false, vis: false};
  const k = seg(t, 22.9, 26.4);
  if (t < 34.6) return {c: [lerp(-4.2, CB_END[0], eio(k)), 0, 0.3] as V, h: PI / 2, dist: eio(k) * 8.4, lift: 1, moving: k > 0 && k < 1};
  const dr = sm(34.6, 35.1, t); return {c: CB_END, h: PI / 2, dist: 8.4, lift: 1 - dr, moving: false};
};
const OFFS: [number, number][] = [[-0.6, -1.15], [0.6, -1.15], [-0.6, 1.15], [0.6, 1.15]];
export const actK = (t: number, i: number): Act => {
  const K = keyState(t); if ((K as any).vis === false) return {pos: [0, 0, 0], ry: 0, pose: REST, vis: false};
  const [lx, lz] = OFFS[i]; const c = Math.cos(K.h), s = Math.sin(K.h);
  const pos: V = [K.c[0] + lx * c + lz * s, 0, K.c[2] - lx * s + lz * c];
  const grip = K.lift > 0.5;
  const ex: Pose = {crouch: 0.1 * K.lift + 0.05, lean: 0.12 * K.lift, hL: grip ? [0.2, 1.34, 0.06] : [0.27, 0.8, 0.05], hR: grip ? [-0.2, 1.34, 0.06] : [-0.27, 0.8, 0.05], shL: grip ? 'grip' : 'relax', shR: grip ? 'grip' : 'relax', sh: grip ? 0.5 : 0};
  const pose = K.moving ? walk((K.dist / 0.5) * PI + i * 0.5, 0.42, ex) : idle(t, 40 + i, ex);
  if (t >= 34.6) { const rim = sm(35.2, 36.0, t); return {pos: pos, ry: K.h + PI / 2 * 0 + rim * 0.0, pose: idle(t, 40 + i, {head: 0.4 * rim, lean: 0.05, hL: [0.2, lerp(1.3, 0.85, sm(34.6, 35.1, t)), 0.1], hR: [-0.2, lerp(1.3, 0.85, sm(34.6, 35.1, t)), 0.1]})}; }
  return {pos, ry: K.h, pose};
};
// ------------------------------------------------------------------ Qarun and the believer
const QP: V = [0, 0, -1.6], WP: V = [0, 0, 1.4];
export const platY = (t: number) => { // sinking plug: teaser (5.2-6.8) and the real one (35.4-37.4)
  const tz = sm(5.1, 5.5, t) * (1 - sm(6.2, 6.7, t)) * 1.4; const sink = Math.pow(seg(t, 35.4, 37.5), 1.7) * 7.2; return -(tz + sink); };
export const actQ = (t: number): Act => {
  const sinkY = platY(t); const mid = t >= 6.8;
  const vis = t < 37.9;
  if (t < 22.9) {
    const speak = seg(t, 19.9, 22.8); const point = aos(t, 20.7, 0.4, 0.25) * (1 - sm(21.5, 21.9, t)); const sweep = aos(t, 21.9, 0.45, 0.25);
    const hL: V = sweep > 0.05 ? [0.4 + 0.2 * sweep, 1.0 + 0.25 * sweep, 0.2 + 0.3 * sweep] : [0.22, 0.92, 0.12];
    const hR: V = point > 0.05 ? [-0.12, 0.9 + 0.75 * point, 0.14 + 0.1 * point] : [-0.22, 0.92, 0.12];
    return {pos: [QP[0], sinkY, QP[2]], ry: 0, vis, pose: idle(t, 3, {lean: -0.1 * (speak > 0 ? 1 : 0.5), head: -0.16, hL, hR, shL: 'relax', shR: 'relax', sh: 0.4})};
  }
  if (t < 25.9) { const w = walker(t, 23.0, 25.5, [0, 0, -3.3], [0, 0, -1.3], 0.66, 3, {lean: -0.04, head: -0.12, hL: [0.22, 0.95, 0.12], hR: [-0.22, 0.95, 0.12]}); return {pos: [w.pos[0], sinkY, w.pos[2]], ry: 0, vis, pose: w.pose}; }
  if (t < 34.6) return {pos: [0, sinkY, -1.3], ry: 0, vis, pose: idle(t, 3, {lean: -0.08, head: -0.18, hL: [0.24, 0.95, 0.1], hR: [-0.24, 0.95, 0.1], sh: 0.4})};
  const sw = Math.sin(t * 7) * 0.04; const k = sm(34.7, 35.4, t);
  return {pos: [0, sinkY, -1.3], ry: 0, vis, pose: idle(t, 3, {lean: -0.14 * k, head: -0.3 * k, hL: [0.5, 1.2 + 0.25 * k, 0.1], hR: [-0.5, 1.2 + 0.25 * k, 0.1], side: sw * k, shL: 'open', shR: 'open', sh: 0.8})};
};
export const actW = (t: number): Act => {
  const p: V = [WP[0], 0, WP[2]]; const ry = PI;
  if (t < 11.0) return {pos: p, ry, pose: idle(t, 7, {head: 0.04})};
  if (t < 14.6) { const k = aos(t, 11.2, 0.5, 0.3); return {pos: p, ry, pose: idle(t, 7, {hR: [-0.22, 0.9 + 0.55 * k, 0.12 + 0.2 * k], shR: 'open', lean: 0.03, head: -0.04})}; }
  if (t < 17.0) { const ch = aos(t, 14.8, 0.5, 0.3); return {pos: p, ry, pose: idle(t, 7, {hR: [-0.06, lerp(0.85, 1.22, ch), lerp(0.08, 0.2, ch)], shR: ch > 0.3 ? 'chest' : 'relax', head: -0.08})}; }
  if (t < 19.9) { const g = aos(t, 17.2, 0.5, 0.3); return {pos: p, ry, pose: idle(t, 7, {hL: [0.3, 0.85 + 0.2 * g, 0.1 + 0.4 * g], hR: [-0.3, 0.85 + 0.2 * g, 0.1 + 0.4 * g], shL: 'open', shR: 'open', head: 0.02})}; }
  if (t < 29.9) return {pos: p, ry, pose: idle(t, 7, {head: 0.1, headY: Math.sin(t * 0.6) * 0.1})};
  if (t < 34.6) { const k = aos(t, 30.2, 0.5, 0.3); return {pos: p, ry, pose: idle(t, 7, {hR: [-0.2, 0.9 + 1.0 * k, 0.2 + 0.1 * k], shR: 'push', head: -0.18 * k, lean: 0.04 * k})}; }
  if (t < 41.4) return {pos: [2.4, 0, 0.8], ry, pose: idle(t, 7, {head: 0.3, hL: [0.25, 0.85, 0.1], hR: [-0.25, 0.85, 0.1]})};
  return {pos: [2.4, 0, 0.8], ry, pose: idle(t, 7, {head: 0.1})};
};
// the crowd of the envious, who turn into the grateful
export const actC = (t: number, i: number, W: World): Act => {
  const P = W.crowdP[i]; const s = P.seed; const h1 = hash(s * 7.3);
  let x = P.x, z = P.z; let ry = P.ry; let pose: Pose;
  if (t < 25.9) { pose = idle(t, 20 + s, {head: -0.06 * (t > 22.9 ? 2 : 1), headY: Math.sin(t * 0.5 + s) * 0.12}); if (t > 22.9) { const lk = Math.atan2(0 - x, -1 - z); ry = lk; } }
  else if (t < 29.9) { const a = aos(t, 26.0 + h1 * 0.5, 0.5, 0.2); pose = idle(t, 20 + s, {hL: [0.1, 0.9 + 0.3 * a, 0.28], hR: [-0.1, 0.9 + 0.3 * a, 0.28], shL: 'cup', shR: 'cup', lean: 0.1 * a, head: -0.22 * a, sh: 0.6 * a}); ry = Math.atan2(-x, -1 - z); }
  else if (t < 34.6) { const r = aos(t, 30.4 + h1 * 0.4, 0.4, 0.2); z += 0.4 * r; pose = idle(t, 20 + s, {lean: -0.1 * r, head: 0.3 * r, hL: [0.27, 0.85, 0.06], hR: [-0.27, 0.85, 0.06]}); ry = Math.atan2(-x, -1 - z); }
  else if (t < 37.9) { const r = aos(t, 34.9 + h1 * 0.3, 0.4, 0.2); z += 0.45 + 0.3 * r; pose = idle(t, 20 + s, {lean: -0.2 * r, head: -0.15, hL: [0.14, 0.9 + 0.55 * r, 0.22], hR: [-0.14, 0.9 + 0.55 * r, 0.22], shL: 'open', shR: 'open', sh: 0.8 * r}); ry = Math.atan2(PALC[0] - x, PALC[2] - z); }
  else if (t < 41.4) { const k = eio(seg(t, 37.9, 39.6)); z = lerp(z + 0.75, Math.max(z - 1.5, -0.1 + (h1 - 0.5) * 0.6), k); pose = idle(t, 20 + s, {head: 0.45, lean: 0.12, hL: [0.27, 0.85, 0.06], hR: [-0.27, 0.85, 0.06]}); ry = Math.atan2(PALC[0] - x, PALC[2] - z); z = z; }
  else { const k = eio(seg(t, 37.9, 39.6)); z = Math.max(P.z - 1.5 + 0.75, -0.1 + (h1 - 0.5) * 0.6); const ch = aos(t, 44.4 + h1 * 0.8, 0.5, 0.25); const kn = s % 3 === 0 ? sm(45.6 + h1, 46.4 + h1, t) : 0;
    pose = idle(t, 20 + s, {hR: [-0.06, lerp(0.85, 1.2, ch), lerp(0.08, 0.2, ch)], shR: ch > 0.3 ? 'chest' : 'relax', head: 0.12 + 0.2 * ch, kneel: kn * 0.9, lean: 0.06 + kn * 0.2}); ry = Math.atan2(PALC[0] - x, PALC[2] - z); }
  return {pos: [x, 0, z], ry, pose};
};
// ------------------------------------------------------------------ lights / projection layers
const layers = (t: number, W: World) => {
  let key = 1.25, hemi = 0.5, rim = 1.0; const wash = new THREE.Color(0, 0, 0);
  const hook = t < 3.5; const tease = t >= 3.5 && t < 6.8;
  if (hook) { key = 0.95; hemi = 0.25; wash.setRGB(0.08, 0.06, 0.03); }
  if (tease) { key = 0.55; hemi = 0.14; wash.setRGB(0.04, 0.05, 0.12); }
  if (t >= 6.8) { key = lerp(0.8, 1.25, sm(6.8, 8.0, t)); hemi = lerp(0.3, 0.5, sm(6.8, 8.0, t)); }
  const splendor = sm(22.9, 23.6, t) * (1 - sm(34.3, 34.6, t)); if (splendor > 0) { wash.lerp(new THREE.Color(0.2, 0.12, 0.04), splendor); key = lerp(key, 1.45, splendor); }
  const dread = sm(34.5, 35.2, t) * (1 - sm(41.2, 42.6, t)); if (dread > 0) { wash.lerp(new THREE.Color(0.03, 0.05, 0.16), dread); key = lerp(key, 0.45, dread); hemi = lerp(hemi, 0.12, dread); rim = lerp(rim, 0.5, dread); }
  const dawn = sm(41.4, 43.6, t); if (dawn > 0) { wash.lerp(new THREE.Color(0.22, 0.11, 0.06), dawn * (1 - 0.35 * sm(50, 52, t))); key = lerp(key, 1.05, dawn); hemi = lerp(hemi, 0.38, dawn); }
  const up = sm(51.9, 52.8, t); if (up > 0) { key = lerp(key, 1.5, up); hemi = lerp(hemi, 0.5, up); }
  W.key.intensity = key; W.hemi.intensity = hemi; W.rim.intensity = rim;
  W.key.color.set(dread > 0.5 ? '#c9d6ff' : dawn > 0.2 ? '#ffe2bd' : '#fff6ea');
  U.uWash.value.copy(wash);
  const P = U.uPool.value, PC = U.uPoolC.value;
  const sunk = sm(35.4, 37.4, t); const g = (1 - sunk) * (t < 3.5 ? 0.0 : 0.9) + (tease ? 0.3 : 0);
  P[0].set(PALC[0], PALC[2] + 0.5, 6.0 - 1.5 * sunk, g * (0.75 + 0.2 * splendor)); PC[0].copy(C.gold);
  P[1].set(0, 1.4, 2.0, t > 11 && t < 35 ? 0.45 : 0); PC[1].copy(C.cyan);
  P[2].set(0, 3.8, 3.2, t > 25.9 && t < 34.6 ? 0.5 : 0); PC[2].copy(C.rose);
  P[3].set(0, 2.2, 6.0, t > 41.4 ? 0.55 * dawn : 0); PC[3].copy(C.amber);
  U.uLineW.value.set(0.2, 0); U.uBoxW.value.set(0.14, 0); U.uSplit.value.set(0, 0, 1, 0);
  U.uProjDir.value.set(0.15, 1, 0.55).normalize();
  W.Q.setTint(C.gold, 0.45 + 0.2 * splendor); W.W.setTint(C.cyan, 0.34 + 0.2 * (t > 29.9 && t < 34.6 ? 1 : 0));
  W.crowd.forEach((f, i) => f.setTint(C.rose, t > 25.9 && t < 34.6 ? 0.4 : t > 41.4 ? 0.3 : 0.05));
  W.carriers.forEach((f) => f.setTint(C.amber, 0.2));
  W.goldL.position.set(PALC[0], 1.4 + platY(t), PALC[2] + 1.4); W.goldL.intensity = (t < 3.5 ? 0.4 : 1.8 + 0.9 * splendor) * (1 - sunk) + (tease ? 0.8 : 0);
  W.lanternL.intensity = 0;
  return {splendor, dread, dawn};
};
// ------------------------------------------------------------------ apply
const setAct = (f: any, a: Act, t: number, prev: Act) => { f.g.visible = a.vis !== false; if (a.vis === false) return; f.set(a.pose, a.pos, a.ry, t, prev.pose); };
export const applyWorld = (W: World, t: number) => {
  const dt = 1 / 30;
  setAct(W.Q, actQ(t), t, actQ(t - dt)); setAct(W.W, actW(t), t, actW(t - dt));
  W.carriers.forEach((f, i) => setAct(f, actK(t, i), t, actK(t - dt, i)));
  W.crowd.forEach((f, i) => setAct(f, actC(t, i, W), t, actC(t - dt, i, W)));
  // platform (sinking plug) + shudder
  const py = platY(t); const shake = (sm(3.6, 5.2, t) * (1 - sm(5.3, 5.6, t)) + sm(34.4, 35.4, t) * (1 - sm(37.4, 37.9, t)));
  W.plat.position.set(PALC[0] + Math.sin(t * 61) * 0.035 * shake, py, PALC[2] + Math.cos(t * 53) * 0.03 * shake); W.plat.rotation.set(Math.sin(t * 9) * 0.012 * shake + 0.03 * sm(36, 37.4, t), 0, Math.sin(t * 7.3) * 0.016 * shake);
  W.plat.visible = true;
  // chests open lids
  W.lids.forEach((l, i) => { (l as any).rotation.x = lerp(-0.1, -1.7, eo(seg(t, 8.9 + i * 0.35, 9.6 + i * 0.35))); });
  W.hoard.visible = true; W.carpet.visible = t > 22.5 && t < 34.6;
  // cracks
  const ck = Math.max(sm(3.6, 4.8, t) * (1 - sm(5.3, 5.6, t)), sm(34.5, 35.4, t) * (1 - sm(38.0, 38.4, t) * 0 ));
  W.cracks.forEach((c, i) => { c.visible = ck > 0.02; const L = (0.9 + hash(i * 3) * 1.5) * ck; c.scale.set(1, 1, L); const a = (c as any).userData.a; const r = 3.7 + L / 2 + 0.2; c.position.set(PALC[0] + Math.cos(a) * r, 0.05, PALC[2] + Math.sin(a) * r); });
  // dust at the rim
  const dm = new THREE.Matrix4(); let n = 0; const dOn = (t > 3.7 && t < 6.4) || (t > 34.6 && t < 40.0);
  if (dOn) for (let i = 0; i < 60; i++) { const t0 = (t < 10 ? 3.7 : 34.6) + hash(i) * 1.8; const k = (t - t0) / 2.4; if (k < 0 || k > 1) continue; const a = hash(i * 3) * 6.28; const r = 3.3 + hash(i * 5) * 0.9;
    dm.makeScale(0.5 + 1.8 * k, 0.5 + 1.8 * k, 0.5 + 1.8 * k).setPosition(PALC[0] + Math.cos(a) * r, 0.2 + k * 2.2 * (0.5 + hash(i * 7)), PALC[2] + Math.sin(a) * r); (dm as any); W.dust.setMatrixAt(n++, dm); }
  W.dust.count = n; W.dust.instanceMatrix.needsUpdate = true; (W.dust.material as THREE.MeshBasicMaterial).opacity = 0.3;
  // coins tumbling into the pit after the sink
  const cm = new THREE.Matrix4(); let cn = 0;
  if (t > 37.4 && t < 41.2) for (let i = 0; i < 60; i++) { const t0 = 37.5 + hash(i) * 2.2; const k = t - t0; if (k < 0) continue; const a = hash(i * 3) * 6.28, r = hash(i * 5) * 2.4; const y = 0.5 - 2.0 * k * k - 0.3 * k; if (y < -7.5) continue;
    cm.makeRotationFromEuler(new THREE.Euler(k * 7 + i, k * 3, 0)); cm.setPosition(PALC[0] + Math.cos(a) * r, y, PALC[2] + Math.sin(a) * r); W.coins.setMatrixAt(cn++, cm); }
  W.coins.count = cn; W.coins.instanceMatrix.needsUpdate = true;
  // key frame + ring
  const K = keyState(t); const vis = (K as any).vis !== false; W.pole.visible = vis;
  if (vis) { const lift = K.lift; const bob = K.moving ? Math.abs(Math.sin((K.dist / 0.5) * PI)) * 0.03 : 0; W.pole.position.set(K.c[0], lerp(0.09, 1.52, eo(lift)) + bob, K.c[2]); W.pole.rotation.set(0, K.h, 0);
    const sw = Math.sin(t * 2.3) * 0.07 * lift + (K.moving ? Math.sin(t * 5.1) * 0.05 : 0); W.ringKey.rotation.set(lerp(-Math.PI / 2, 0, lift) + (lift > 0.9 ? sw * 0.5 : 0), 0, lift > 0.5 ? sw : 0); W.ringKey.position.set(0, lerp(-0.07, -0.78, lift), 0);
    W.keys.forEach((k, i) => { k.rotation.x = Math.sin(t * 6 + i * 1.3) * 0.12 * lift; }); }
  W.palms.forEach((p, i) => { const top = p.userData.top as THREE.Group; top.rotation.set(Math.sin(t * 0.9 + i) * 0.05, Math.sin(t * 0.3 + i) * 0.1, Math.sin(t * 1.1 + i * 2) * 0.06); });
  return layers(t, W);
};
// ------------------------------------------------------------------ cameras
type Cam = {c: V; az: number; el: number; d: number};
type Shot = [number, number, Cam, Cam, number?];
const A = (c: V, az: number, el: number, d: number): Cam => ({c, az, el, d});
export const SHOTS: Shot[] = [
  [0.0, 1.7, A([0, 1.1, -2.2], 0.55, 0.14, 7.2), A([0, 1.1, -1.4], 0.38, 0.14, 6.3), 38],                  // 0 hook: the keys approach
  [1.7, 3.5, A([0, 0.9, 0], 0.95, 0.1, 3.6), A([0, 0.9, 0], 0.55, 0.12, 3.0), 36],                       // 1 insert on the ring (follows)
  [3.5, 5.2, A([0, 0.3, -4.6], 0.3, 0.5, 13), A([0, 0.3, -4.6], 0.1, 0.62, 10), 40],                      // 2 cracks
  [5.2, 6.8, A([0, 0.9, -3.4], 0.15, 0.16, 11), A([0, 0.4, -3.4], 0.05, 0.1, 9), 40],                   // 3 the plug drops (teaser)
  [6.8, 8.8, A([0, 0.6, -1.5], 0.12, 0.42, 27), A([0, 0.6, -2.0], -0.12, 0.3, 20), 40],                  // 4 establishing crane
  [8.8, 11.0, A([-1.2, 0.55, -2.4], 0.5, 0.3, 5.6), A([-0.4, 0.6, -2.6], 0.1, 0.26, 4.6), 38],               // 5 the hoard, chests open
  [11.0, 14.6, A([0, 1.25, -0.6], 0.22, 0.12, 5.4), A([0, 1.25, -0.6], 0.06, 0.1, 4.7), 38],              // 6 over W's shoulder at Q
  [14.6, 17.0, A([0, 1.3, -0.1], 1.35, 0.1, 7.6), A([0, 1.3, -0.1], 1.2, 0.1, 6.9), 38],                  // 7 profile of both
  [17.0, 19.9, A([0, 1.35, 1.4], PI - 0.7, 0.04, 3.7), A([0, 1.35, 1.4], PI - 0.45, 0.04, 3.3), 38],            // 8 W giving
  [19.9, 22.9, A([0, 1.5, -1.6], 0.35, 0.02, 3.8), A([0, 1.5, -1.6], 0.1, 0.04, 3.2), 36],                 // 9 Qarun's pride
  [22.9, 25.9, A([0, 1.1, 0], 1.0, 0.18, 6.4), A([0, 1.1, 0], 0.6, 0.2, 6.4), 40],                       // 10 procession (follows the key frame)
  [25.9, 29.9, A([0, 1.0, 3.6], -0.6, 0.1, 6.2), A([0, 1.0, 3.6], 0.45, 0.1, 5.6), 38],                   // 11 the envious crowd
  [29.9, 32.4, A([0, 1.55, 1.4], PI - 0.6, 0.04, 3.6), A([0, 1.7, 1.4], PI - 0.35, 0.06, 3.3), 38],           // 12 "Woe to you!"
  [32.4, 34.6, A([0, 0.5, 0.2], 0.25, 0.55, 17), A([0, 0.5, -1.0], -0.1, 0.45, 14), 40],                  // 13 wide: the calm before
  [34.6, 37.6, A([0, 1.2, -3.6], 0.06, 0.36, 12.5), A([0, 0.5, -3.8], 0.02, 0.42, 10), 40],                 // 14 the earth swallows him
  [37.6, 39.7, A([0, -0.6, -4.6], 0.0, 1.17, 9.0), A([0, -1.0, -4.6], 0.0, 1.17, 7.0), 40],                 // 15 into the pit
  [39.7, 41.4, A([0, 0.9, -0.8], 0.85, 0.2, 7.2), A([0, 0.9, -0.8], 0.55, 0.18, 7.0), 40],                 // 16 the frame lies at the rim
  [41.4, 43.9, A([0, 1.1, 0.2], -0.45, 0.15, 8.8), A([0, 1.1, 0.2], -0.15, 0.14, 7.6), 40],                // 17 by morning
  [43.9, 47.5, A([0, 1.0, 0.6], 0.5, 0.12, 6.6), A([0, 1.0, 0.4], 0.2, 0.1, 5.8), 38],                  // 18 the humbled crowd
  [47.5, 51.9, A([4.0, 0.12, 0.3], 0.7, 0.35, 2.0), A([0, 0.3, -2.5], 0.05, 0.5, 14), 38],                  // 19 the lone key ring, pull back
  [51.9, END + 0.1, A([0, 0.4, -1.2], 0.0, 0.45, 23), A([0, 0.4, -1.2], -0.2, 0.42, 20), 40],                 // 20 end card
];
export const SHIFT = 300;
export const camAt = (t: number) => {
  let i = SHOTS.findIndex((s) => t >= s[0] && t < s[1]); if (i < 0) i = SHOTS.length - 1; const s = SHOTS[i];
  const k = eio(seg(t, s[0], s[1])) * 0.85 + seg(t, s[0], s[1]) * 0.15; const a = s[2], b = s[3];
  let c: V = [lerp(a.c[0], b.c[0], k), lerp(a.c[1], b.c[1], k), lerp(a.c[2], b.c[2], k)];
  if (i === 1) { const K = keyState(t); c = [K.c[0], 0.95, K.c[2]]; }
  if (i === 10) { const K = keyState(t); c = [K.c[0], 1.1, K.c[2] + 0.2]; }
  const az = lerp(a.az, b.az, k), el = lerp(a.el, b.el, k), d = lerp(a.d, b.d, k);
  const pos = new THREE.Vector3(c[0] + d * Math.sin(az) * Math.cos(el), c[1] + d * Math.sin(el), c[2] + d * Math.cos(az) * Math.cos(el));
  const sh = (sm(3.6, 5.2, t) * (1 - sm(5.3, 5.6, t)) + sm(34.4, 35.4, t) * (1 - sm(37.4, 38.0, t)));
  pos.x += Math.sin(t * 0.7) * 0.012 * d * 0.3 + Math.sin(t * 47) * 0.05 * sh; pos.y += Math.sin(t * 0.53 + 1) * 0.01 * d * 0.3 + Math.cos(t * 39) * 0.04 * sh;
  return {pos, tgt: new THREE.Vector3(c[0], c[1], c[2]), fov: s[4] ?? 40, focus: d, i, into: t - s[0], shift: SHIFT};
};
