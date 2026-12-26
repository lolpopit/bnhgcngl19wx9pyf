// Shots for "The Log in the Sea" (Sahih al-Bukhari 2291). Video time t (s) = VO time + 0.2.
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Person, Look, Pose, V, REST, walkPose, runPose, toLocal, handsWorld} from './rig3d';
import {Shoal, Shimmer, NetCast, NetHang, FishPile, LightCol, Disc, FishMesh} from './fishprops';
import {PAL, Pal, Sky, Sea, Glints, Lights, Palm, House, Pier, Ship, Gulls, Clouds, Log, Coins, Purse, Letter, Mallet, Chisel, Saw, Crate, Splash, Dust, Room, Box, seaH} from './world';
import {clamp, lerp, sstep, easeIO, hash} from '../util';

export const BOR: Look = {tunic: '#14908c', trim: '#ffcf4a', under: '#f6e7c8', legs: '#efe2c6', boots: '#6a3a22', skin: '#c48a5c', wrap: '#f3e2bf', wrap2: '#2a1e2a', sash: '#ff6a3a', kind: 'kufiya', bag: '#8a5532'};
export const LEN: Look = {tunic: '#8a2a5a', trim: '#ffc63a', under: '#f0d8a8', coat: '#35286e', legs: '#5a3a4a', boots: '#4a2a1a', skin: '#a8714c', wrap: '#fff8ee', wrap2: '#ffc63a', sash: '#ffc63a', kind: 'turban', long: true, wide: 1.08};
const EXTRA: Look[] = ['#c9a86a', '#6a7aa8', '#b0705a', '#7a9a6a', '#8a8a9a', '#a8845a'].map((c, i) => ({tunic: c, trim: ['#fff3d6', '#2a1e2a', '#ffd23f'][i % 3], under: '#f2e2c4', legs: ['#e8dcc0', '#5a4a3a', '#3a3a5a'][i % 3], boots: '#5a3a22', skin: ['#c48a5c', '#a8714c', '#d79b6e'][i % 3], wrap: ['#ffffff', '#f2c84b', '#e0d0b0', '#c84a6a'][i % 4], sash: ['#2a1e2a', '#ffd23f', '#fff'][i % 3], kind: (['kufiya', 'turban', 'cap', 'veil'] as const)[i % 4], long: i % 4 === 3, bag: i % 2 ? '#8a5532' : undefined}));

type Cam = {p: [V, V]; l: [V, V]; fov?: number; k?: number; o?: {f: [V, V]; az: [number, number]; el: number; d: [number, number]}};
type ShotDef = {wx?: number; a: number; b: number; set: 'A' | 'B' | 'sea' | 'room'; pal: string; cams: Cam[]; R: (t: number, lt: number, u: number) => React.ReactNode};
const PY = 0.67; // pier deck height
export const sandY = (z: number) => 0.95 + (z - 14) * 0.05; // beach slopes down into the sea
const lp = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// walk along waypoints [t,x,z]; returns pos, heading, phase
type WP = [number, number, number];
const along = (t: number, w: WP[], stride = 0.55, y = 0) => {
  let i = 0; while (i < w.length - 2 && t > w[i + 1][0]) i++;
  const [ta, xa, za] = w[i], [tb, xb, zb] = w[i + 1]; const k = clamp((t - ta) / (tb - ta)); const x = lerp(xa, xb, k), z = lerp(za, zb, k);
  let dist = 0; for (let j = 0; j < i; j++) dist += Math.hypot(w[j + 1][1] - w[j][1], w[j + 1][2] - w[j][2]); dist += Math.hypot(x - xa, z - za);
  const moving = t > w[0][0] && t < w[w.length - 1][0] && Math.hypot(xb - xa, zb - za) > 0.01;
  return {pos: [x, y, z] as V, ry: Math.atan2(xb - xa, zb - za), ph: (dist / stride) * Math.PI, moving};
};

// ---------- sets ----------
const Harbour: React.FC<{t: number; p: Pal; v: 'A' | 'B'; ships?: boolean}> = ({t, p, v, ships = true}) => {
  const hc = v === 'A' ? ['#f2d2a2', '#e8a66a', '#ffe8c8', '#d98a5a', '#f6c48a', '#e9b98a'] : ['#c87a8a', '#e0a07a', '#a86a9a', '#f0b890', '#d8908a', '#b88aa8'];
  return <group>
    <mesh rotation={[-Math.PI / 2 - 0.05, 0, 0]} position={[0, 0.95, 14]} receiveShadow><planeGeometry args={[160, 36, 1, 1]} /><meshStandardMaterial color={p.sand} flatShading roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2 - 0.05, 0, 0]} position={[0, sandY(-3.2) + 0.012, -3.2]} receiveShadow><planeGeometry args={[160, 2.4, 1, 1]} /><meshStandardMaterial color={new THREE.Color(p.sand).lerp(new THREE.Color('#4a3a4a'), 0.3).getStyle()} flatShading roughness={0.5} /></mesh>
    <Pier z0={2.5} z1={-15} />
    {[...Array(9)].map((_, i) => { const x = -17 + i * 4.3 + (hash(i + (v === 'B' ? 5 : 0)) - 0.5) * 1.2; return <House key={i} p={[x, sandY(9 + hash(i * 3) * 5) - 0.05, 9 + hash(i * 3) * 5]} s={[3 + hash(i) * 1.5, 2.2 + hash(i * 2) * 2.4, 3]} c={hc[i % 6]} roof={i % 3 === 1 ? 'dome' : 'flat'} rc={v === 'A' ? '#fff2dc' : '#f6dcd0'} ry={(hash(i * 5) - 0.5) * 0.3} win={p.stars ? '#ffcf6a' : '#3a2a3a'} em={p.stars ? 1 : 0} />; })}
    <group position={[v === 'A' ? 8 : -9, sandY(15), 15]}><Box p={[0, 4, 0]} s={[1.3, 8, 1.3]} c={v === 'A' ? '#fff0d8' : '#f0c8c0'} /><mesh material={undefined} position={[0, 8.6, 0]} scale={[0.9, 1.2, 0.9]} castShadow><coneGeometry args={[1, 1, 6]} /><meshStandardMaterial color="#2f8a8a" flatShading /></mesh></group>
    {[-9, -6.2, 5.4, 9.5, 13, -13].map((x, i) => <Palm key={i} p={[x, sandY(4 + (i % 3) * 1.6) - 0.05, 4 + (i % 3) * 1.6]} t={t} s={0.9 + hash(i) * 0.35} seed={i} />)}
    {[...Array(5)].map((_, i) => <Crate key={i} p={[1.6 + (i % 3) * 0.55, sandY(2.2 + Math.floor(i / 3) * 0.6), 2.2 + Math.floor(i / 3) * 0.6]} s={0.5} ry={i * 0.4} />)}
    {ships && <><Ship p={[-4.2, 0, -7]} ry={0.1} t={t} s={0.7} sail={v === 'A' ? '#fff2dc' : '#f6d8e0'} />
      <Ship p={[4.4, 0, -10]} ry={-0.15} t={t + 2} s={0.6} sail={'#ffd9a0'} hull={'#5a3a6a'} /></>}
    <Ship p={[-40 + t * 1.2, 0, -70]} ry={Math.PI / 2} t={t} s={1.1} />
    <Gulls t={t} c={[0, 7, -6]} r={9} />
    {/* townsfolk walking on the beach (ambient life) */}
    {[0, 1, 2, 3].map((i) => { const sp = 1.1 + hash(i) * 0.4; const x = ((t * sp + i * 9) % 36) - 18; const dir = i % 2 ? 1 : -1;
      return <Person key={i} L={EXTRA[i]} pose={walkPose(t, x * Math.PI / 0.55, 0.55)} pos={[dir * x, sandY(5.5 + i * 0.8), 5.5 + i * 0.8]} ry={dir * Math.PI / 2} seed={i + 3} />; })}
  </group>;
};
const World: React.FC<{set: ShotDef['set']; pal: string; t: number; seaC?: [number, number]}> = ({set, pal, t, seaC}) => {
  const p = PAL[pal];
  if (set === 'room') return <><Room t={t} /><hemisphereLight args={['#ffd8b0', '#6a3a2a', 0.9]} /><directionalLight position={[3, 6, -6]} intensity={1.4} color="#ffe0a0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} /></>;
  return <>
    <Sky p={p} name={pal} t={t} />
    <fog attach="fog" args={[p.fog, 30, 230]} />
    <Sea p={p} t={t} cx={seaC?.[0] ?? 0} cz={seaC?.[1] ?? -40} />
    <Glints p={p} t={t} />
    <Clouds t={t} p={p} />
    {(set === 'A' || set === 'B') && <Harbour t={t} p={p} v={set} ships={set === 'A'} />}
  </>;
};

// ---------- reusable action pieces ----------
const throwLog = (lt: number, tr: number, base: V, dirZ = -1) => { // log flight after release time tr
  const k = lt - tr; if (k < 0) return null;
  const vx = 0, vy = 4.2, vz = 7.2 * dirZ; const g = 9.8;
  let x = base[0] + vx * k, y = base[1] + vy * k - 0.5 * g * k * k, z = base[2] + vz * k; const land = (vy + Math.sqrt(vy * vy + 2 * g * base[1])) / g;
  if (k > land) { const d = k - land; x = base[0]; z = base[2] + vz * land - 0.6 * d * dirZ; y = seaH(x, z, lt) + 0.05; return {p: [x, y, z] as V, r: [0.2 * Math.sin(lt * 1.5), 0.6 + 0.1 * d, 0.2 * Math.sin(lt * 1.2)] as V, splash: clamp(d / 1.2), sp: [x, 0, base[2] + vz * land] as V}; }
  return {p: [x, y, z] as V, r: [k * 5, 0.6, 0] as V, splash: 0, sp: null};
};
const coinStream = (lt: number, t0: number, from: V, to: V, n = 40) => { const out: V[] = []; for (let i = 0; i < n; i++) { const ts = t0 + i * 0.045; const k = (lt - ts) / 0.35; if (k < 0 || k > 1) continue; out.push([lerp(from[0], to[0], k) + (hash(i) - 0.5) * 0.03, lerp(from[1], to[1], k) - k * (1 - k) * -0.2, lerp(from[2], to[2], k)]); } return out; };
const burst = (lt: number, t0: number, c: V, floor: number, n = 70) => { const out: V[] = []; const rs: V[] = []; for (let i = 0; i < n; i++) { const k = lt - t0 - hash(i * 7) * 0.25; if (k < 0) continue; const a = hash(i) * Math.PI * 2, sp = 0.6 + hash(i * 3) * 1.6; const vy = 1.5 + hash(i * 5) * 2.5; let y = c[1] + vy * k - 4.9 * k * k; const tt = Math.min(k, 1.4); const x = c[0] + Math.cos(a) * sp * tt * 0.7, z = c[2] + Math.sin(a) * sp * tt * 0.45; const land = y < floor; if (land) y = floor + 0.006 + (i % 4) * 0.012; out.push([x, y, z]); rs.push(land ? [0, a, 0] : [k * 8 + i, k * 5, 0]); } return {pts: out, rs}; };

// lender on pier at A, borrower facing him
const LPOS: V = [0.42, PY, -4.0], BPOS: V = [-0.42, PY, -4.0];
const L_RY = -Math.PI / 2, B_RY = Math.PI / 2;

// ================= Sabbath fish (Quran 7:163-166): shots. Video time t = VO time + 0.2 =================
const cam = (p0: V, p1: V, l0: V, l1: V, fov = 40, k = 1.4): Cam => ({p: [p0, p1], l: [l0, l1], fov, k});
const orb = (f0: V, f1: V | null, az0: number, az1: number, el: number, d0: number, d1?: number, fov = 40): Cam => ({p: [f0, f0], l: [f0, f1 ?? f0], fov, o: {f: [f0, f1 ?? f0], az: [az0, az1], el, d: [d0, d1 ?? d0]}});
const PI = Math.PI;
const FSH: Look = {tunic: '#ff5a1f', trim: '#fff3d6', under: '#f2e2c4', legs: '#e8dcc0', boots: '#5a3a22', skin: '#c48a5c', wrap: '#ffffff', wrap2: '#2a1e2a', sash: '#2a1e2a', kind: 'kufiya', bag: '#8a5532'};
const WRN: Look = {tunic: '#12a39a', trim: '#ffe08a', under: '#f6e7c8', legs: '#efe2c6', boots: '#6a3a22', skin: '#a8714c', wrap: '#f3e2bf', wrap2: '#0e6a64', sash: '#ffd23f', kind: 'turban', long: true, wide: 1.05};
const ASK: Look = {tunic: '#8a4fd8', trim: '#ffd23f', under: '#f0d8a8', legs: '#5a3a6a', boots: '#4a2a1a', skin: '#d79b6e', wrap: '#e8d8ff', wrap2: '#3a2a5a', sash: '#2a1e2a', kind: 'cap'};
const vary = (L: Look, i: number): Look => ({...L, skin: ['#c48a5c', '#a8714c', '#d79b6e', '#b57d54'][i % 4], scale: [1, 0.96, 1.04, 0.93][i % 4], kind: L.kind === 'cap' ? (['cap', 'turban', 'kufiya', 'veil'] as const)[i % 4] : L.kind, long: L.long ?? i % 4 === 3, wrap: i % 2 ? L.wrap : L.wrap, bag: i % 2 ? L.bag : undefined});
const idle = (t: number, s: number, e: Partial<Pose> = {}): Pose => REST(t, {bob: Math.sin(t * 1.7 + s) * 0.006, head: Math.sin(t * 0.9 + s) * 0.05, ...e});
const face = (a: V, b: V) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const PIERP: V[] = [[0.45, PY, -3.2], [-0.5, PY, -4.5], [0.4, PY, -5.8], [-0.45, PY, -2.4]];
const WARNP: V[] = [[-3.2, sandY(2.4), 2.4], [-4.0, sandY(3.4), 3.4], [-2.6, sandY(3.6), 3.6]];
const ASKP: V[] = [[3.2, sandY(2.6), 2.6], [4.0, sandY(3.5), 3.5], [2.6, sandY(3.8), 3.8]];
const TARGET: V = [0, PY, -4];
// fishers on the pier looking at the sea; act(i) -> pose extras
const Fishers: React.FC<{t: number; n?: number; act?: (i: number, t: number) => Partial<Pose>; ry?: number; dx?: number; dz?: number}> = ({t, n = 4, act, ry = PI, dx = 0, dz = 0}) => <>{PIERP.slice(0, n).map((p, i) =>
  <Person key={i} L={vary(FSH, i)} pose={idle(t, i + 1, act ? act(i, t) : {head: 0.2})} pos={[p[0] + dx, p[1], p[2] + dz]} ry={ry + (i - 1.5) * 0.12} seed={i + 1} />)}</>;
const Warners: React.FC<{t: number; act?: (i: number, t: number) => Partial<Pose>; n?: number}> = ({t, act, n = 3}) => <>{WARNP.slice(0, n).map((p, i) =>
  <Person key={i} L={vary(WRN, i)} pose={idle(t, i + 5, act ? act(i, t) : {})} pos={p} ry={face(p, TARGET) + (i - 1) * 0.1} seed={i + 5} />)}</>;
const Askers: React.FC<{t: number; act?: (i: number, t: number) => Partial<Pose>; n?: number}> = ({t, act, n = 3}) => <>{ASKP.slice(0, n).map((p, i) =>
  <Person key={i} L={vary(ASK, i)} pose={idle(t, i + 9, act ? act(i, t) : {})} pos={p} ry={face(p, WARNP[0]) + (i - 1) * 0.15} seed={i + 9} />)}</>;
const raise = (t: number, i: number, k = 1): Partial<Pose> => ({hR: [-0.25, 1.42 + 0.1 * Math.sin(t * 5 + i), 0.28], lean: -0.04, head: -0.1, twist: 0.2 * Math.sin(t * 1.1 + i) * k});
const shrug = (t: number, i: number): Partial<Pose> => ({hL: [0.46, 1.05 + 0.05 * Math.sin(t * 4 + i), 0.3], hR: [-0.46, 1.05 + 0.05 * Math.sin(t * 4 + i + 1), 0.3], head: 0.12, side: 0.04 * Math.sin(t * 2 + i)});
const haul = (t: number, i: number): Partial<Pose> => { const c = Math.sin(t * 3.2 + i * 0.7); return {hL: [0.2, 0.95 + 0.18 * c, 0.4 - 0.12 * c], hR: [-0.2, 0.95 + 0.18 * c, 0.4 - 0.12 * c], lean: -0.14 - 0.08 * c, crouch: 0.1 + 0.05 * c, head: 0.25}; };
const SABBATH_FISH = {c: [0, -6.5] as [number, number]};
export const FINAL = 60.7;
const wavy = (t: number, a: number) => Math.sin(t * a);
export const SHOTS: ShotDef[] = [
  // S1 hook: the shoal leaps, a lone fisher on the pier tip (gold)
  {a: 0, b: 1.8, set: 'A', pal: 'gold', cams: [cam([1.5, 1.0, -9.5], [0.5, 1.1, -8.5], [0, 0.9, -3.8], [0, 0.9, -4.0], 44)], R: (t) => <><Shoal t={t} c={[0, -7]} r={3.2} n={110} jump={0.5} /><Shimmer t={t} c={[0, -7]} r={3.5} p={PAL.gold} />
    <Person L={vary(FSH, 0)} pose={idle(t, 1, {head: 0.3, lean: 0.08})} pos={[0.3, PY, -3.4]} ry={PI + 0.3} seed={1} /></>},
  // S2 over the fisher's shoulder at the shoal
  {a: 1.8, b: 3.4, set: 'A', pal: 'gold', cams: [cam([1.8, 2.6, 0.6], [1.2, 2.4, -0.4], [0, 0.8, -7], [0, 0.8, -7.5], 40)], R: (t) => <><Shoal t={t} c={[0, -8]} r={3.4} n={120} jump={0.45} /><Shimmer t={t} c={[0, -8]} r={3.5} p={PAL.gold} />
    <Person L={vary(FSH, 0)} pose={idle(t, 1, {head: 0.35, lean: 0.1, hL: [0.2, 0.7, 0.35], hR: [-0.2, 0.7, 0.35]})} pos={[0.8, PY, -4.4]} ry={PI} seed={1} /></>},
  // S3 "a town by the sea": crane over the harbour
  {a: 3.4, b: 6.4, set: 'A', pal: 'gold', cams: [cam([7, 6.5, -19], [4.5, 3.4, -13.5], [0, 2.2, 3], [0, 1.5, -2], 44, 1)], R: (t) => <><Fishers t={t} n={3} act={(i, tt) => ({head: 0.1, hL: [0.2, 0.9, 0.35], hR: [-0.2, 0.9, 0.35]})} />
    <NetHang a={[-0.4, 0.95, -4.5]} b={[0.5, 0.95, -3.2]} sag={0.2} t={t} /></>},
  // S4 six days: empty nets hauled up (dawn, grey-pink)
  {a: 6.4, b: 9.6, set: 'A', pal: 'dawn', cams: [cam([-3, 2.0, -11], [-1.5, 2.0, -10], [0, 1.2, -4], [0, 1.2, -4.2], 42), cam([3.2, 2.4, 0.2], [2.6, 2.2, -1.0], [0, 1.0, -4.5], [0, 1.0, -4.6], 42)], R: (t, lt) => <>
    <Fishers t={t} n={4} act={(i, tt) => haul(tt, i)} />
    <NetHang a={[-0.2, 1.0, -5.2]} b={[0.4, 1.0, -3.6]} sag={0.55 + 0.1 * Math.sin(t * 3)} t={t} />
    <NetHang a={[-0.5, 1.0, -4.2]} b={[-0.5, 1.0, -2.6]} sag={0.4} t={t + 1} />
    <Shimmer t={t} c={[0, -8]} r={2} p={PAL.dawn} /></>},
  // S5 the Sabbath: the shoal rushes to the shore
  {a: 9.6, b: 12.9, set: 'A', pal: 'gold', cams: [cam([-3.2, 1.5, -1.0], [-2.6, 1.3, -1.6], [0, 0.3, -5], [0, 0.35, -3.5], 44, 1), cam([3.2, 1.1, -9], [2.8, 1.0, -8], [0, 0.5, -4.5], [0, 0.4, -3], 44, 1)], R: (t, lt) => <>
    <Shoal t={t} c={[0, lerp(-9, -3.0, easeIO(clamp(lt / 2.0)))]} r={lerp(3.8, 2.6, clamp(lt / 2.5))} n={140} jump={0.4} speed={1.4} /><Shimmer t={t} c={[0, -4]} r={3.5} p={PAL.gold} />
    <Person L={vary(FSH, 2)} pose={idle(t, 3, {head: 0.4})} pos={[0.7, sandY(-2.2) + 0.02, -2.2]} ry={PI - 0.5} seed={3} /></>},
  // S6 the rule: a fisher with the net on his shoulder holds still above the glittering water
  {a: 12.9, b: 15.0, set: 'A', pal: 'gold', cams: [cam([1.8, 1.6, -8.2], [1.2, 1.5, -7.6], [0.2, 1.3, -4.0], [0.2, 1.3, -4.0], 38)], R: (t, lt) => <>
    <Person L={vary(FSH, 1)} pose={idle(t, 2, {head: 0.35, hL: [0.25, 1.35, -0.1], hR: [-0.3, 1.1, 0.2], lean: 0.05})} pos={[0.2, PY, -4.0]} ry={PI - 0.2} seed={2} />
    <NetHang a={[0.0, 1.6, -4.15]} b={[0.45, 1.3, -3.95]} sag={0.45} t={t} />
    <Shoal t={t} c={[0, -7.5]} r={3.4} n={110} jump={0.4} /><Shimmer t={t} c={[0, -7]} r={3.4} p={PAL.gold} /></>},
  // S7 the temptation: top-down over the pier, the shoal swirling under it
  {a: 15.0, b: 17.3, set: 'A', pal: 'gold', cams: [cam([0.3, 7.5, -3.5], [0.2, 7.0, -5], [0, 0.6, -6.5], [0, 0.6, -7], 46, 1)], R: (t) => <>
    <Shoal t={t} c={[0, -7]} r={2.8} n={130} jump={0.2} speed={1.6} swirl={0.6} /><Shimmer t={t} c={[0, -7]} r={3} p={PAL.gold} />
    <Fishers t={t} n={2} act={(i, tt) => ({head: 0.5, lean: 0.12})} dz={-3} /></>},
  // S8 some gave in: a man casts the net
  {a: 17.3, b: 18.9, set: 'A', pal: 'gold', cams: [cam([2.2, 1.8, -9.5], [1.8, 1.7, -8.8], [0, 1.2, -4.6], [0.3, 1.0, -6], 42)], R: (t, lt) => { const k = clamp((lt - 0.45) / 0.55); const fl = clamp((lt - 0.45) / 0.8);
    const pos: V = [0, PY, -4.6]; const wind = Math.sin(clamp(lt / 0.55) * PI);
    const pose = idle(t, 2, {twist: 0.5 * wind - 0.4 * k, lean: -0.2 * wind + 0.25 * k, hR: [-0.3 + 0.7 * k, 1.1 + 0.4 * wind, -0.35 * wind + 0.6 * k], hL: [0.3, 1.0, 0.2 + 0.2 * k]});
    return <><Person L={vary(FSH, 1)} pose={pose} pos={pos} ry={PI} seed={2} />
      <NetCast p={[0.15 + 0.4 * k, lerp(1.7, seaH(0.5, -8, t) + 0.15, fl), lerp(-4.8, -8.0, fl)]} k={k} />
      <Shoal t={t} c={[0, -8.2]} r={3} n={110} jump={0.5} /><Splash p={[0.55, 0.1, -8.0]} k={clamp((lt - 1.0) / 0.9)} /></>; }},
  // S9 the town splits in three: overhead, three coloured rings
  {a: 18.9, b: 20.9, set: 'A', pal: 'gold', cams: [cam([0, 12, -8], [0, 11, -6], [0, 0, 0.5], [0, 0, 0], 46, 1)], R: (t, lt) => { const k = easeIO(clamp(lt / 1.4)); return <>
    <Disc p={[0, 0.72, -4.2]} r={1.8 * k + 0.1} c="#ff5a1f" a={0.9 * k} /><Disc p={[WARNP[0][0] - 0.4, sandY(2.9) + 0.06, 2.9]} r={1.7 * k + 0.1} c="#12a39a" a={0.9 * k} /><Disc p={[ASKP[0][0] + 0.4, sandY(3.0) + 0.06, 3.0]} r={1.7 * k + 0.1} c="#8a4fd8" a={0.9 * k} />
    <Fishers t={t} n={3} act={(i, tt) => haul(tt, i)} /><Warners t={t} act={(i, tt) => raise(tt, i)} /><Askers t={t} act={(i, tt) => shrug(tt, i)} /><Shoal t={t} c={[0, -7]} r={2.8} n={60} jump={0.3} /></>; }},
  // S10 FISHED
  {a: 20.9, b: 22.4, set: 'A', pal: 'gold', cams: [cam([-2.2, 1.9, -10], [-1.2, 1.8, -9], [0, 1.1, -4.4], [0, 1.1, -4.5], 40)], R: (t, lt) => <><Fishers t={t} n={4} act={(i, tt) => haul(tt, i)} /><NetHang a={[-0.2, 1.0, -5.2]} b={[0.4, 1.0, -3.6]} sag={0.6} t={t} fish={10} /><Shoal t={t} c={[0, -7]} r={2.8} n={50} jump={0.5} /></>},
  // S11 WARNED
  {a: 22.4, b: 23.9, set: 'A', pal: 'gold', cams: [cam([2.5, 1.8, -1.5], [1.8, 1.8, -0.5], [-3.4, 1.2, 3.0], [-3.4, 1.2, 3.0], 42)], R: (t) => <><Warners t={t} act={(i, tt) => raise(tt, i)} /><Fishers t={t} n={3} act={() => ({head: 0.3})} /></>},
  // S12 ASKED
  {a: 23.9, b: 25.3, set: 'A', pal: 'gold', cams: [cam([-2.5, 1.8, -1.5], [-1.8, 1.8, -0.5], [3.4, 1.2, 3.1], [3.4, 1.2, 3.1], 42)], R: (t) => <><Askers t={t} act={(i, tt) => shrug(tt, i)} /><Warners t={t} act={() => ({})} /></>},
  // S13 the asker: "Why preach to people Allah will destroy?"
  {a: 25.3, b: 27.5, set: 'A', pal: 'gold', cams: [cam([6.5, 1.8, 3.6], [5.6, 1.8, 3.4], [0, 1.35, 2.9], [0, 1.35, 2.9], 40)], R: (t, lt) => <>
    <Person L={vary(ASK, 0)} pose={idle(t, 9, {...shrug(t, 0), twist: 0.3, headY: 0.2})} pos={[1.3, sandY(3.0), 3.0]} ry={face([1.3, 0, 3], [-1.3, 0, 2.9])} seed={9} />
    <Person L={vary(WRN, 0)} pose={idle(t, 5, {head: 0.1, headY: -0.1})} pos={[-1.3, sandY(2.9), 2.9]} ry={face([-1.3, 0, 2.9], [1.3, 0, 3])} seed={5} /></>},
  // S14 the warner: hand on chest
  {a: 27.5, b: 29.8, set: 'A', pal: 'gold', cams: [cam([3.5, 1.7, 4.3], [3.0, 1.7, 4.0], [-1.3, 1.55, 2.9], [-1.3, 1.55, 2.9], 38)], R: (t, lt) => { const ch = sstep(0.3, 0.8, lt); return <>
    <Person L={vary(WRN, 0)} pose={idle(t, 5, {hR: lerp3([-0.27, 0.8, 0.04], [0.02, 1.32, 0.2], ch), head: -0.05, lean: 0.03})} pos={[-1.3, sandY(2.9), 2.9]} ry={face([-1.3, 0, 2.9], [1.3, 0, 3])} seed={5} />
    <Person L={vary(ASK, 0)} pose={idle(t, 9, {head: 0.1})} pos={[1.3, sandY(3.0), 3.0]} ry={face([1.3, 0, 3], [-1.3, 0, 2.9])} seed={9} /></>; }},
  // S15 finger to the sky; light on him
  {a: 29.8, b: 32.1, set: 'A', pal: 'gold', cams: [cam([3.5, 0.7, 1.5], [3.0, 0.8, 1.8], [-1.3, 1.6, 2.9], [-1.3, 2.0, 2.9], 42, 1)], R: (t, lt) => { const up = sstep(0.2, 0.9, lt); return <>
    <Person L={vary(WRN, 0)} pose={idle(t, 5, {hR: lerp3([-0.27, 0.8, 0.04], [-0.2, 2.05, 0.25], up), head: -0.3 * up, lean: -0.05 * up})} pos={[-1.3, sandY(2.9), 2.9]} ry={face([-1.3, 0, 2.9], [1.3, 0, 3])} seed={5} fistR={up > 0.6} />
    <LightCol p={[-1.3, sandY(2.9), 2.9]} r={0.9} h={10} a={0.25 * up} t={t} /></>; }},
  // S16 they ignore every warning: fishers turn away, haul a net full of fish (dusk)
  {a: 32.1, b: 33.9, set: 'A', pal: 'dusk', cams: [cam([2.2, 2.0, -10], [1.6, 1.9, -9], [0, 1.1, -4.2], [0, 1.0, -4.2], 42)], R: (t, lt) => <><Fishers t={t} n={4} act={(i, tt) => haul(tt, i)} ry={PI - 0.2} />
    <NetHang a={[-0.2, 1.0, -5.0]} b={[0.4, 1.0, -3.6]} sag={0.65} t={t} fish={14} /><FishPile p={[0, PY, -2.6]} n={18} t={t} /><Warners t={t} act={(i, tt) => raise(tt, i)} /></>},
  // S17 the tableau: three groups, the question
  {a: 33.9, b: 36.4, set: 'A', pal: 'dusk', cams: [cam([0, 8, -15], [0, 7, -13], [0, 0.5, 0.5], [0, 0.5, 0], 52, 1)], R: (t) => <><Fishers t={t} n={4} act={(i, tt) => haul(tt, i)} dz={0} /><Warners t={t} act={(i, tt) => raise(tt, i)} /><Askers t={t} act={(i, tt) => shrug(tt, i)} />
    <Disc p={[0, 0.72, -4.2]} r={1.8} c="#ff5a1f" a={0.9} /><Disc p={[WARNP[0][0] - 0.4, sandY(2.9) + 0.06, 2.9]} r={1.7} c="#12a39a" a={0.9} /><Disc p={[ASKP[0][0] + 0.4, sandY(3.0) + 0.06, 3.0]} r={1.7} c="#8a4fd8" a={0.9} /></>},
  // S18 the countdown (3-2-1 drawn in the overlay), slow push toward the three rings
  {a: 36.4, b: 39.0, set: 'A', pal: 'dusk', cams: [cam([0, 6, -11], [0, 4.5, -8.5], [0, 0.6, 0.8], [0, 0.6, 0.5], 52, 1)], R: (t, lt) => <><Fishers t={t} n={4} act={() => ({head: 0.1})} /><Warners t={t} act={() => ({})} /><Askers t={t} act={() => ({})} />
    <Disc p={[0, 0.72, -4.2]} r={1.8 + 0.1 * Math.sin(t * 6)} c="#ff5a1f" a={0.9} /><Disc p={[WARNP[0][0] - 0.4, sandY(2.9) + 0.06, 2.9]} r={1.7 + 0.1 * Math.sin(t * 6 + 1)} c="#12a39a" a={0.9} /><Disc p={[ASKP[0][0] + 0.4, sandY(3.0) + 0.06, 3.0]} r={1.7 + 0.1 * Math.sin(t * 6 + 2)} c="#8a4fd8" a={0.9} /></>},
  // S19 the answer: the warners saved, golden column
  {a: 39.0, b: 41.5, set: 'A', pal: 'gold', cams: [cam([2.8, 1.9, -0.5], [2.2, 1.8, 0.5], [-3.4, 1.6, 3.0], [-3.4, 2.0, 3.0], 42)], R: (t, lt) => { const k = sstep(0, 0.6, lt); return <><Warners t={t} act={(i, tt) => ({hR: [-0.2, 1.9 + 0.05 * Math.sin(tt * 3 + i), 0.2], head: -0.3})} /><LightCol p={[-3.2, sandY(2.6), 2.9]} r={1.5} h={12} a={0.22 * k} t={t} /></>; }},
  // S20 the wrongdoers seized: dark swell around the empty-handed fishers (night)
  {a: 41.5, b: 44.3, set: 'A', pal: 'night', cams: [cam([-2.5, 2.0, -10.5], [-1.8, 1.9, -9.5], [0, 1.1, -4.3], [0, 1.1, -4.4], 42)], R: (t, lt) => <><Fishers t={t} n={4} act={(i, tt) => ({head: 0.5, lean: 0.15, hL: [0.15, 0.6, 0.2], hR: [-0.15, 0.6, 0.2]})} /><NetHang a={[-0.2, 1.0, -5.0]} b={[0.4, 1.0, -3.6]} sag={0.7} t={t} /><Splash p={[0.2, 0.1, -9]} k={clamp((t * 0.5) % 1)} /></>},
  // S21 empty pier at night after the verdict
  {a: 44.3, b: 47.3, set: 'A', pal: 'night', cams: [cam([0.6, 1.9, 2.0], [0.2, 1.5, -3.0], [0, 1.0, -9], [0, 0.9, -12], 40, 1)], R: (t) => <><NetHang a={[-0.5, 0.72, -6]} b={[0.5, 0.72, -7.2]} sag={0.0} t={t} /><FishPile p={[0.3, PY, -8.5]} n={6} t={t * 0.0} /></>},
  // S22 "Be apes, despised": the sea turns still, the abandoned net, moon
  {a: 47.3, b: 50.3, set: 'A', pal: 'night', cams: [cam([2.5, 1.8, -2.5], [2.0, 1.6, -4], [0, 0.8, -6], [0, 0.8, -6.5], 42)], R: (t) => <><NetHang a={[-0.5, 0.72, -5.5]} b={[0.5, 0.72, -6.4]} sag={0.0} t={t} /></>},
  // S23 dawn: the same sea, empty
  {a: 50.3, b: 52.9, set: 'A', pal: 'dawn', cams: [cam([0.6, 1.4, -1.5], [0.4, 1.3, -2.5], [0, 0.6, -8], [0, 0.55, -9], 44)], R: (t) => <><Fishers t={t} n={1} act={() => ({head: 0.1})} dz={-0.4} /></>},
  // S24 the Sabbath: the same sea, full of fish
  {a: 52.9, b: 55.6, set: 'A', pal: 'gold', cams: [cam([0.6, 1.4, -1.5], [0.4, 1.3, -2.5], [0, 0.6, -8], [0, 0.55, -9], 44)], R: (t) => <><Shoal t={t} c={[0, -6.5]} r={3.6} n={150} jump={0.5} /><Shimmer t={t} c={[0, -6.5]} r={3.6} p={PAL.gold} /></>},
  // S25 end card: slow orbit over the golden sea
  {a: 55.6, b: FINAL, set: 'A', pal: 'gold', cams: [cam([0.8, 1.8, -2.5], [1.4, 2.2, -3.5], [0, 0.5, -8], [0, 0.5, -9], 44)], R: (t) => <><Shoal t={t} c={[0, -7]} r={3.6} n={150} jump={0.4} /><Shimmer t={t} c={[0, -7]} r={3.6} p={PAL.gold} /></>},
];
const lerp3 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const shotAt = (t: number) => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].a) i++; return i; };
export const FINAL_T = 60.7;

const CamRig: React.FC<{c: Cam; u: number; t: number}> = ({c, u, t}) => {
  const {camera} = useThree();
  const e = u * 0.4 + easeIO(u) * 0.6;
  let p = lp(c.p[0], c.p[1], e); const l = lp(c.l[0], c.l[1], e);
  if (!c.o && (c.k ?? 1) !== 1) { const K = c.k as number; p = [l[0] + (p[0] - l[0]) * K, l[1] + (p[1] - l[1]) * K, l[2] + (p[2] - l[2]) * K]; }
  if (c.o) { const f = lp(c.o.f[0], c.o.f[1], e); const az = (lerp(c.o.az[0], c.o.az[1], e) * Math.PI) / 180, el = (c.o.el * Math.PI) / 180, d0 = lerp(c.o.d[0], c.o.d[1], e); const d = d0 < 7 ? d0 * 1.6 : d0; // portrait frame is narrow: framing pass x1.6
    p = [f[0] + d * Math.sin(az) * Math.cos(el), f[1] + d * Math.sin(el), f[2] + d * Math.cos(az) * Math.cos(el)]; l[0] = f[0]; l[1] = f[1]; l[2] = f[2]; }
  // keep the subject in the upper part of the frame (captions own the lower band)
  const drop = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) * Math.tan(((c.fov ?? 40) * Math.PI) / 360) * 0.2; l[1] -= drop;
  const n = (s: number) => Math.sin(t * 1.3 + s) * 0.015 + Math.sin(t * 2.7 + s * 2) * 0.008;
  camera.position.set(p[0] + n(1), p[1] + n(2), p[2] + n(3));
  (camera as THREE.PerspectiveCamera).fov = c.fov ?? 40; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.lookAt(l[0] + n(4), l[1] + n(5), l[2]);
  return null;
};
export const Scene3D: React.FC<{t: number}> = ({t}) => {
  const i = shotAt(t); const S = SHOTS[i]; const dur = S.b - S.a; const lt = t - S.a;
  const nc = S.cams.length; const ci = Math.min(nc - 1, Math.floor((lt / dur) * nc)); const u = clamp((lt - (ci * dur) / nc) / (dur / nc));
  const p = PAL[S.pal]; const c = S.cams[ci];
  const target: V = c.l[0];
  return <>
    <CamRig c={c} u={u} t={t} />
    <group position={[S.wx ?? 0, 0, 0]}><World set={S.set} pal={S.pal} t={t} seaC={S.set === 'sea' ? [0, -20] : undefined} /></group>
    {S.set !== 'room' && <Lights p={p} target={[target[0] * 0.5, 0, Math.max(-12, Math.min(4, target[2]))]} span={S.set === 'sea' ? 18 : 9} />}
    {S.R(t, lt, u)}
  </>;
};
export const subCut = (t: number) => { const i = shotAt(t); const S = SHOTS[i]; const dur = S.b - S.a; const nc = S.cams.length; return {i, ci: Math.min(nc - 1, Math.floor(((t - S.a) / dur) * nc)), lt: t - S.a, sub: dur / nc}; };
