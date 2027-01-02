// "Low-poly golden hour" articulated 3D rig (own, procedural). Joints are solved every frame:
// 2-bone IK for arms (hands to world/local targets) and legs (feet planted by a gait generator),
// limbs drawn as flat-shaded segments between joints, tunic/cloak/headcloth with lag + wind.
import React from 'react';
import * as THREE from 'three';
import {clamp, lerp, hash} from '../util';

export type V = [number, number, number];
const mats: Record<string, THREE.MeshStandardMaterial> = {};
export const M = (c: string, em = 0, rough = 0.85, metal = 0) => {
  const k = c + em + rough + metal;
  if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial({color: c, flatShading: true, roughness: rough, metalness: metal, emissive: new THREE.Color(c), emissiveIntensity: em});
  return mats[k];
};
const UP = new THREE.Vector3(0, 1, 0);
const CYL = new THREE.CylinderGeometry(0.85, 1, 1, 7, 1); // tapered unit segment
const CYL2 = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
const BALL = new THREE.IcosahedronGeometry(1, 1);
const BOX = new THREE.BoxGeometry(1, 1, 1);
export const G = {
  tunic: new THREE.CylinderGeometry(0.17, 0.33, 0.62, 8, 2, true),
  coat: new THREE.CylinderGeometry(0.2, 0.42, 1.05, 9, 2, true, Math.PI * 0.55, Math.PI * 0.9),
  chest: new THREE.CylinderGeometry(0.2, 0.16, 0.56, 8, 1),
  cap: new THREE.SphereGeometry(1, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
  torus: new THREE.TorusGeometry(1, 0.32, 5, 10),
  tail: new THREE.BoxGeometry(0.2, 0.4, 0.025),
  shadow: new THREE.CircleGeometry(0.62, 16),
};
// 2027-01-03: soft radial contact shadow (was a flat 22% disc)
const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(34,16,30,0.62)'); gr.addColorStop(0.55, 'rgba(34,16,30,0.28)'); gr.addColorStop(1, 'rgba(34,16,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const SHM = new THREE.MeshBasicMaterial({map: shTex, transparent: true, depthWrite: false});

const tv = (a: V) => new THREE.Vector3(a[0], a[1], a[2]);
export const Seg: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; c: string; g?: THREE.BufferGeometry; sh?: boolean}> = ({a, b, r, c, g = CYL, sh = true}) => {
  const d = b.clone().sub(a); const L = d.length() || 1e-4;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().divideScalar(L));
  const m = a.clone().add(b).multiplyScalar(0.5);
  return <mesh geometry={g} material={M(c)} position={m} quaternion={q} scale={[r, L, r]} castShadow={sh} />;
};
export const Ball: React.FC<{p: THREE.Vector3 | V; r: number | V; c: string; em?: number}> = ({p, r, c, em = 0}) => <mesh geometry={BALL} material={M(c, em)} position={Array.isArray(p) ? p : p} scale={typeof r === 'number' ? [r, r, r] : r} castShadow />;

// 2-bone IK: shoulder S -> target T, lengths a,b, pole hint direction
const ik = (S: THREE.Vector3, T: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) => {
  const d = T.clone().sub(S); let L = d.length(); const mx = a + b - 0.002;
  if (L > mx) { d.setLength(mx); L = mx; }
  if (L < 0.05) { d.set(0, -0.05, 0); L = 0.05; }
  const dir = d.clone().divideScalar(L);
  const x = (a * a - b * b + L * L) / (2 * L); const h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  return {E: S.clone().add(dir.clone().multiplyScalar(x)).add(p.multiplyScalar(h)), W: S.clone().add(d)};
};

export type Look = {tunic: string; trim: string; under: string; legs: string; boots: string; skin: string; wrap: string; wrap2?: string; sash: string; coat?: string; kind: 'kufiya' | 'turban' | 'cap' | 'veil'; bag?: string; scale?: number; wide?: number; long?: boolean};
// Pose: everything in the character's local frame (y up, facing +z). Hands/feet are IK targets.
export type Pose = {t: number; bob?: number; crouch?: number; lean?: number; side?: number; twist?: number; head?: number; headY?: number;
  hL?: V; hR?: V; fL?: V; fR?: V; vel?: number; wind?: number; kneel?: number};

// gait: phase p (radians), stride length s, returns feet + bob + arm swing
export const gait = (p: number, s = 0.55, lift = 0.13) => {
  const f = (o: number): V => { const q = p + o; const z = (s / 2) * Math.cos(q); const y = Math.max(0, Math.sin(q)) * lift; return [0, y + 0.06, z]; };
  const L = f(0), R = f(Math.PI);
  return {fL: [0.11, L[1], L[2]] as V, fR: [-0.11, R[1], R[2]] as V, bob: Math.abs(Math.cos(p)) * 0.035 * (s / 0.55), swing: Math.cos(p)};
};
export const walkPose = (t: number, p: number, s = 0.55, extra: Partial<Pose> = {}): Pose => {
  const g = gait(p, s); const sw = g.swing * clamp(s / 0.55, 0, 1.6);
  return {t, bob: g.bob, fL: g.fL, fR: g.fR, lean: 0.05 + 0.08 * (s / 0.55), hL: [0.27, 0.82, -0.2 * sw], hR: [-0.27, 0.82, 0.2 * sw], vel: s * 2, ...extra};
};
export const runPose = (t: number, p: number, extra: Partial<Pose> = {}): Pose => {
  const g = gait(p, 1.05, 0.3);
  return {t, bob: g.bob * 1.6 - 0.04, fL: g.fL, fR: g.fR, lean: 0.28, hL: [0.24, 1.02, -0.32 * g.swing], hR: [-0.24, 1.02, 0.32 * g.swing], vel: 4, crouch: 0.05, ...extra};
};
export const REST = (t: number, extra: Partial<Pose> = {}): Pose => ({t, fL: [0.12, 0.06, 0.02], fR: [-0.12, 0.06, -0.02], hL: [0.27, 0.8, 0.04], hR: [-0.27, 0.8, 0.04], ...extra});

// world <-> local helpers
export const toLocal = (w: V, pos: V, ry: number): V => { const dx = w[0] - pos[0], dz = w[2] - pos[2]; const c = Math.cos(-ry), s = Math.sin(-ry); return [dx * c + dz * s, w[1] - pos[1], -dx * s + dz * c]; };
export const toWorld = (l: V, pos: V, ry: number): V => { const c = Math.cos(ry), s = Math.sin(ry); return [pos[0] + l[0] * c + l[2] * s, pos[1] + l[1], pos[2] - l[0] * s + l[2] * c]; };

const HIP = 0.92, TH = 0.45, SHN = 0.45, UA = 0.3, FA = 0.29;
export type Joints = {P: THREE.Vector3; N: THREE.Vector3; head: THREE.Vector3; sL: THREE.Vector3; sR: THREE.Vector3; eL: THREE.Vector3; eR: THREE.Vector3; wL: THREE.Vector3; wR: THREE.Vector3; kL: THREE.Vector3; kR: THREE.Vector3; aL: THREE.Vector3; aR: THREE.Vector3; rot: THREE.Euler};
export const solve = (P0: Pose): Joints => {
  const crouch = P0.crouch ?? 0, kneel = P0.kneel ?? 0;
  const P = new THREE.Vector3(0, HIP + (P0.bob ?? 0) - crouch * 0.42 - kneel * 0.42, -kneel * 0.08);
  const rot = new THREE.Euler(P0.lean ?? 0, P0.twist ?? 0, P0.side ?? 0, 'YXZ');
  const R = (v: V) => tv(v).applyEuler(rot);
  const N = P.clone().add(R([0, 0.56, 0]));
  const hrot = new THREE.Euler((P0.lean ?? 0) + (P0.head ?? 0), (P0.twist ?? 0) + (P0.headY ?? 0), 0, 'YXZ');
  const head = N.clone().add(tv([0, 0.21, 0.02]).applyEuler(hrot));
  const sL = N.clone().add(R([0.2, -0.05, 0])), sR = N.clone().add(R([-0.2, -0.05, 0]));
  const twistOnly = new THREE.Euler(0, P0.twist ?? 0, 0);
  const hipL = P.clone().add(tv([0.1, -0.03, 0]).applyEuler(twistOnly)), hipR = P.clone().add(tv([-0.1, -0.03, 0]).applyEuler(twistOnly));
  const kneelFoot = (x: number, fwd: number): V => [x, 0.06, fwd];
  const fL = tv(P0.fL ?? (kneel > 0.5 ? kneelFoot(0.12, 0.25) : [0.12, 0.06, 0])), fR = tv(P0.fR ?? (kneel > 0.5 ? kneelFoot(-0.12, -0.45) : [-0.12, 0.06, 0]));
  const kpL = new THREE.Vector3(0.1, 0, 1), kpR = new THREE.Vector3(-0.1, 0, 1);
  const lL = ik(hipL, fL, TH, SHN, kpL), lR = ik(hipR, fR, TH, SHN, kpR);
  const ep = (side: number) => new THREE.Vector3(side * 0.9, -0.6, -0.5);
  const aL = ik(sL, tv(P0.hL ?? [0.27, 0.8, 0.04]), UA, FA, ep(1)), aR = ik(sR, tv(P0.hR ?? [-0.27, 0.8, 0.04]), UA, FA, ep(-1));
  return {P, N, head, sL, sR, eL: aL.E, eR: aR.E, wL: aL.W, wR: aR.W, kL: lL.E, kR: lR.E, aL: lL.W, aR: lR.W, rot};
};

const Hand: React.FC<{W: THREE.Vector3; E: THREE.Vector3; c: string; fist?: boolean}> = ({W, E, c, fist}) => {
  const d = W.clone().sub(E).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
  const p = W.clone().add(d.clone().multiplyScalar(0.045));
  return <group position={p} quaternion={q}>
    <mesh geometry={BOX} material={M(c)} scale={[0.075, fist ? 0.07 : 0.1, 0.04]} castShadow />
    <mesh geometry={BOX} material={M(c)} position={[0.045, 0.0, 0.015]} rotation={[0, 0, -0.5]} scale={[0.025, 0.06, 0.025]} />
    {!fist && [-0.026, -0.009, 0.009, 0.026].map((x, i) => <mesh key={i} geometry={BOX} material={M(c)} position={[x, 0.065, 0]} scale={[0.016, 0.045 - Math.abs(i - 1.5) * 0.004, 0.022]} />)}
  </group>;
};

export const Person: React.FC<{L: Look; pose: Pose; pos: V; ry: number; seed?: number; fistL?: boolean; fistR?: boolean; noShadow?: boolean}> = ({L, pose, pos, ry, seed = 1, fistL, fistR, noShadow}) => {
  const J = solve(pose); const t = pose.t; const w = L.wide ?? 1;
  const wind = pose.wind ?? 0.5, vel = pose.vel ?? 0;
  const flut = Math.sin(t * 6.5 + seed * 2) * 0.08 * wind + Math.sin(t * 10.7 + seed) * 0.04 * wind;
  const lag = clamp(vel * 0.09, 0, 0.5);
  // tunic follows the knees: tilt toward mean knee offset
  const km = J.kL.clone().add(J.kR).multiplyScalar(0.5).sub(J.P);
  const tilt = Math.atan2(km.z, -km.y) * 0.75; const tiltX = Math.atan2(km.x, -km.y) * 0.4;
  const spread = clamp(J.kL.distanceTo(J.kR) / 0.3, 0.9, 1.7);
  const len = L.long ? 1.0 : 0.62;
  const legC = L.legs, bootC = L.boots;
  return <group position={pos} rotation={[0, ry, 0]} scale={L.scale ?? 1}>
    {!noShadow && <mesh geometry={G.shadow} material={SHM} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} />}
    {/* legs */}
    <Seg a={J.P.clone().add(new THREE.Vector3(0.1, 0, 0))} b={J.kL} r={0.078} c={legC} />
    <Seg a={J.kL} b={J.aL} r={0.062} c={legC} />
    <Seg a={J.P.clone().add(new THREE.Vector3(-0.1, 0, 0))} b={J.kR} r={0.078} c={legC} />
    <Seg a={J.kR} b={J.aR} r={0.062} c={legC} />
    {[J.aL, J.aR].map((A, i) => <mesh key={i} geometry={BOX} material={M(bootC)} position={[A.x, Math.max(0.045, A.y - 0.02), A.z + 0.05]} scale={[0.1, 0.09, 0.24]} castShadow />)}
    {/* tunic / long robe hanging from the waist, swinging with the knees + wind */}
    <group position={J.P.clone().add(new THREE.Vector3(0, 0.1, 0))} rotation={[J.rot.x * 0.35 + tilt + flut * 0.4 - lag * 0.25, J.rot.y, tiltX + J.rot.z * 0.3]}>
      <mesh geometry={G.tunic} material={M(L.tunic)} position={[0, -len / 2 + 0.05, 0]} scale={[w * (0.95 + 0.12 * (spread - 1)), len / 0.62, 0.9 + 0.25 * (spread - 1)]} castShadow />
      <mesh geometry={G.torus} material={M(L.trim)} position={[0, -len + 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[w * 0.33 * (0.95 + 0.12 * (spread - 1)), 0.3 * (0.9 + 0.25 * (spread - 1)) / 0.9 * 1.1, 0.06]} />
    </group>
    {/* chest */}
    <group position={J.P.clone().add(J.N).multiplyScalar(0.5)} rotation={J.rot}>
      <mesh geometry={G.chest} material={M(L.under)} scale={[w, 1, 0.75]} castShadow />
      <mesh geometry={G.torus} material={M(L.sash)} position={[0, -0.22, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[w * 0.19, 0.15, 0.08]} />
      <mesh geometry={G.tail} material={M(L.sash)} position={[0.13 * w, -0.33, 0.12]} rotation={[0.2 + lag + flut, 0, 0.15]} scale={[0.4, 0.7, 1]} />
      {L.bag && <mesh geometry={BOX} material={M(L.bag)} position={[-0.24 * w, -0.3, 0.02]} rotation={[0, 0, 0.12 + Math.sin(t * 5) * 0.05 * vel]} scale={[0.08, 0.16, 0.16]} castShadow />}
    </group>
    {L.coat && <group position={J.N.clone().add(new THREE.Vector3(0, 0.02, -0.02))} rotation={[J.rot.x * 0.6 + lag * 0.6 + flut * 0.5, J.rot.y, 0]}>
      <mesh geometry={G.coat} material={M(L.coat)} position={[0, -0.5, -0.02]} scale={[w, L.long ? 1.15 : 1, 1]} castShadow />
    </group>}
    {/* arms */}
    <Seg a={J.sL} b={J.eL} r={0.068} c={L.coat ?? L.tunic} />
    <Seg a={J.eL} b={J.wL} r={0.058} c={L.coat ?? L.tunic} />
    <Seg a={J.sR} b={J.eR} r={0.068} c={L.coat ?? L.tunic} />
    <Seg a={J.eR} b={J.wR} r={0.058} c={L.coat ?? L.tunic} />
    <Hand W={J.wL} E={J.eL} c={L.skin} fist={fistL} />
    <Hand W={J.wR} E={J.eR} c={L.skin} fist={fistR} />
    <Ball p={J.sL} r={0.075} c={L.coat ?? L.tunic} /><Ball p={J.sR} r={0.075} c={L.coat ?? L.tunic} />
    {/* neck + head (no face: smooth faceted skin, headcloth shades it) */}
    <Seg a={J.N} b={J.head.clone().add(new THREE.Vector3(0, -0.08, 0))} r={0.05} c={L.skin} g={CYL2} />
    <group position={J.head} rotation={[(pose.lean ?? 0) + (pose.head ?? 0), (pose.twist ?? 0) + (pose.headY ?? 0), 0, 'YXZ']}>
      <Ball p={[0, 0, 0.01]} r={[0.105, 0.128, 0.115]} c={L.skin} />
      {L.kind === 'kufiya' && <>
        <mesh geometry={G.cap} material={M(L.wrap)} position={[0, 0.0, -0.005]} scale={[0.125, 0.15, 0.13]} castShadow />
        <mesh geometry={G.torus} material={M(L.wrap2 ?? '#2a1e2a')} position={[0, 0.06, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]} scale={[0.118, 0.123, 0.1]} />
        <group position={[0, 0.02, -0.1]} rotation={[0.2 + lag * 1.2 + flut * 1.4, 0, flut * 0.6]}><mesh geometry={G.tail} material={M(L.wrap)} position={[0, -0.18, 0]} scale={[1.05, 1, 1]} castShadow /></group>
      </>}
      {L.kind === 'turban' && <>
        <mesh geometry={G.torus} material={M(L.wrap)} position={[0, 0.07, 0]} rotation={[Math.PI / 2 - 0.1, 0, 0]} scale={[0.12, 0.13, 0.17]} castShadow />
        <mesh geometry={G.cap} material={M(L.wrap2 ?? L.wrap)} position={[0, 0.08, 0]} scale={[0.1, 0.1, 0.1]} />
      </>}
      {L.kind === 'cap' && <mesh geometry={G.cap} material={M(L.wrap)} position={[0, 0.04, 0]} scale={[0.112, 0.09, 0.118]} />}
      {L.kind === 'veil' && <>
        <mesh geometry={G.cap} material={M(L.wrap)} position={[0, -0.01, -0.005]} scale={[0.13, 0.16, 0.135]} castShadow />
        <group position={[0, 0.0, -0.06]} rotation={[0.08 + lag + flut, 0, 0]}><mesh geometry={G.tail} material={M(L.wrap)} position={[0, -0.22, 0]} scale={[1.6, 1.2, 1]} /></group>
      </>}
    </group>
  </group>;
};
export const handsWorld = (pose: Pose, pos: V, ry: number) => { const J = solve(pose); const c = Math.cos(ry), s = Math.sin(ry); const w = (v: THREE.Vector3): V => [pos[0] + v.x * c + v.z * s, pos[1] + v.y, pos[2] - v.x * s + v.z * c]; return {L: w(J.wL), R: w(J.wR), head: w(J.head)}; };
