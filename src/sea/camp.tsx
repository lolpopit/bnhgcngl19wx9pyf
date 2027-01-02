// 2027-01-03 captive-camp set for "She searched a crowd of prisoners for one baby" (Sahih al-Bukhari 5999): tents, brazier with live flames, swaddled bundle, seeded crowd (sit / stand / look-up). Faceless anonymous figures only.
import React from 'react';
import * as THREE from 'three';
import {Person, V, Look, REST, M} from './rig3d';
import {Box, Cyl, Palm} from './world';
import {mk} from './props';
import {hash, lerp} from '../util';
import {CAMPOS} from './engine';

const PI = Math.PI;
const CONE = new THREE.ConeGeometry(1, 1, 7);
const BALL = new THREE.IcosahedronGeometry(1, 1);
export const Tent: React.FC<{p: V; s?: number; c?: string; ry?: number; glow?: number; t?: number}> = ({p, s = 1, c = '#e8d2a8', ry = 0, glow = 0, t = 0}) => <group position={p} rotation={[0, ry, 0]} scale={s}>
  <mesh geometry={CONE} material={M(c)} position={[0, 1.2, 0]} scale={[2.3, 2.4, 2.3]} castShadow receiveShadow />
  <mesh geometry={CONE} material={M('#9a6a44')} position={[0, 0.16, 0]} scale={[2.36, 0.32, 2.36]} rotation={[PI, 0, 0]} />
  <Cyl p={[0, 2.55, 0]} s={[0.04, 0.4, 0.04]} c="#5a3a22" />
  <mesh position={[0, 0.9, 2.02]} rotation={[-0.33, 0, 0]} scale={[0.9, 1.7, 0.05]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={glow ? '#ffd890' : '#3a2418'} emissive={glow ? '#ffb860' : '#000000'} emissiveIntensity={glow * (0.9 + 0.1 * Math.sin(t * 9))} flatShading /></mesh>
  {glow > 0 && <pointLight position={[0, 1.0, 2.6]} color="#ffb860" intensity={5 * glow} distance={9} />}
</group>;
export const Plain: React.FC<{t: number; tents?: boolean}> = ({t, tents = true}) => <group>
  <mesh rotation={[-PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#c9a26c" flatShading roughness={1} /></mesh>
  <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 3]} receiveShadow><circleGeometry args={[11, 28]} /><meshStandardMaterial color="#d8b47c" flatShading roughness={1} /></mesh>
  {[...Array(16)].map((_, i) => <mesh key={i} geometry={BALL} material={M(i % 3 ? '#a8845a' : '#8a6a48')} position={[(hash(i) - 0.5) * 40, 0.08, -4 + hash(i * 3) * 30]} scale={[0.25 + hash(i * 5) * 0.4, 0.16 + hash(i * 7) * 0.2, 0.25 + hash(i * 9) * 0.4]} castShadow />)}
  {tents && [[-9, -7], [-3.5, -10], [3.5, -9], [9, -6], [-13, 0], [13, 1], [-16, -9], [17, -10], [-6, -16], [7, -16]].map((q, i) => <Tent key={i} p={[q[0], 0, q[1]]} s={0.95 + hash(i) * 0.4} c={['#e8d2a8', '#d9bd8a', '#eadcc0', '#cfae7c'][i % 4]} ry={hash(i * 3) * 6} />)}
  {[[-15, 8], [16, 10], [-8, -20], [10, -22]].map((q, i) => <Palm key={i} p={[q[0], 0, q[1]]} t={t} s={1 + hash(i) * 0.3} seed={i} />)}
</group>;
export const Fire: React.FC<{p: V; t: number; s?: number; k?: number}> = ({p, t, s = 1, k = 1}) => <group position={p} scale={s}>
  <Cyl p={[0, 0.2, 0]} s={[0.42, 0.4, 0.42]} c="#3a2a26" /><Cyl p={[0, 0.42, 0]} s={[0.36, 0.05, 0.36]} c="#1a1210" />
  {[0, 1, 2, 3].map((i) => { const f = 0.8 + 0.25 * Math.sin(t * (9 + i * 2.3) + i * 2); const a = hash(i) * 6.28; const r = i === 0 ? 0 : 0.14;
    return <mesh key={i} geometry={CONE} position={[Math.cos(a) * r, 0.45 + 0.3 * f * (i === 0 ? 1.5 : 1), Math.sin(a) * r]} scale={[0.2 * (i === 0 ? 1.4 : 1), 0.75 * f * (i === 0 ? 1.5 : 1) * k, 0.2 * (i === 0 ? 1.4 : 1)]} rotation={[0.12 * Math.sin(t * 7 + i), 0, 0.12 * Math.cos(t * 6 + i)]}>
      <meshBasicMaterial color={['#ffe070', '#ff9a2a', '#ff6a1a', '#ffb83a'][i]} transparent opacity={0.92} fog={false} /></mesh>; })}
  {[...Array(10)].map((_, i) => { const u = (t * 0.7 + hash(i)) % 1; return <mesh key={'e' + i} position={[(hash(i * 3) - 0.5) * 0.4 + Math.sin(t * 3 + i) * 0.08, 0.6 + u * 1.5 * k, (hash(i * 5) - 0.5) * 0.4]} scale={0.02 + 0.02 * (1 - u)}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#ffc060" transparent opacity={0.9 * (1 - u)} fog={false} /></mesh>; })}
  <pointLight position={[0, 1.0, 0]} color="#ff9a40" intensity={6 * k * (0.9 + 0.1 * Math.sin(t * 17))} distance={7} />
</group>;
// swaddled infant: cloth roll + tiny head (no face)
export const Bundle: React.FC<{p: V; ry?: number; c?: string; r?: V; s?: number}> = ({p, ry = 0, c = '#3a56c8', r = [0, 0, 0], s = 1}) => <group position={p} rotation={[r[0], ry + r[1], r[2]]} scale={s}>
  <mesh geometry={BALL} material={M(c)} scale={[0.11, 0.09, 0.2]} castShadow />
  <mesh geometry={BALL} material={M('#fff1d8')} position={[0, 0.02, 0.2]} scale={[0.085, 0.07, 0.08]} />
  <mesh geometry={BALL} material={M('#d79b6e')} position={[0, 0.045, 0.235]} scale={[0.06, 0.06, 0.06]} castShadow />
</group>;
export const Mat: React.FC<{p: V; c?: string; ry?: number}> = ({p, c = '#8a3a2a', ry = 0}) => <group position={p} rotation={[0, ry, 0]}><Box p={[0, 0.02, 0]} s={[0.55, 0.04, 0.8]} c={c} /><Box p={[0, 0.045, 0]} s={[0.4, 0.01, 0.65]} c="#e8c06a" /></group>;
const LOOKS: Look[] = ['#7a6a8a', '#8a7a5a', '#5a7a7a', '#9a5a4a', '#6a6a9a', '#7a8a5a', '#a88a6a', '#8a5a7a'].map((c, i) => mk(c, ['#d8c8a0', '#b8a890'][i % 2], (['cap', 'turban', 'kufiya'] as const)[i % 3], ['#c48a5c', '#a8714c', '#d79b6e'][i % 3], {long: i % 3 !== 0}));
export const KID = (i: number): Look => mk(['#c8402a', '#1f9a94', '#d8a02a', '#8a3a7a'][i % 4], '#fff3d6', 'cap', '#c48a5c', {scale: 0.55, long: false});
// seeded crowd on rings around (cx,cz). mode: sit | stand | up (faces the sky, hands raised) | watch (faces centre)
export const Crowd: React.FC<{t: number; c?: [number, number]; n?: number; r0?: number; r1?: number; mode?: 'sit' | 'stand' | 'up' | 'watch'; seed?: number; skip?: number; k?: number}> = ({t, c = [0, 4], n = 12, r0 = 2.2, r1 = 6, mode = 'sit', seed = 1, skip = -1, k = 1}) => <>{[...Array(n)].map((_, i) => {
  if (i === skip) return null; const a = hash(i * 3 + seed) * 6.28, r = lerp(r0, r1, hash(i * 7 + seed)); const x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r * 0.8; if (Math.hypot(x - CAMPOS[0], z - CAMPOS[2]) < 3.4) return null; const kid = i % 4 === 3; const L = kid ? KID(i) : LOOKS[(i + seed) % LOOKS.length];
  const face = Math.atan2(c[0] - x, c[1] - z) + (hash(i * 11 + seed) - 0.5) * 0.9; const br = Math.sin(t * 1.7 + i * 2.1) * 0.01;
  const up = mode === 'up' ? k : 0;
  const pose = mode === 'sit' ? REST(t, {crouch: kid ? 0.7 : 0.82, bob: br, lean: 0.12, head: 0.3 + 0.2 * Math.sin(t * 0.9 + i), hL: [0.22, 0.42, 0.24], hR: [-0.22, 0.42, 0.24]})
    : REST(t, {bob: br, head: -0.55 * up + (mode === 'watch' ? 0.1 * Math.sin(t + i) : 0.15 * Math.sin(t * 0.7 + i)), lean: -0.04 * up, hL: [0.3, lerp(0.8, 1.55, up), lerp(0.04, 0.12, up)], hR: [-0.3, lerp(0.8, 1.55 - 0.15 * (i % 3), up), lerp(0.04, 0.12, up)]});
  return <Person key={i} L={L} pose={pose} pos={[x, 0, z]} ry={mode === 'up' ? face + 0.3 : face} seed={i + seed} />; })}</>;
