// Props for the Sabbath-fish Short: shoal of low-poly fish (swimming at the surface + jumping), casting/hanging nets, light column, fish pile.
import React from 'react';
import * as THREE from 'three';
import {M, V} from './rig3d';
import {Pal, seaH} from './world';
import {hash, clamp} from '../util';

const BODY = new THREE.IcosahedronGeometry(1, 0);
const TAIL = new THREE.ConeGeometry(1, 1, 4);
const FISHC = ['#d6ecf2', '#b9d8e6', '#f2dcc0', '#c8e4d8'];
export const FishMesh: React.FC<{p: V; ry: number; pitch?: number; s?: number; c?: string; flap?: number}> = ({p, ry, pitch = 0, s = 1, c = '#d6ecf2', flap = 0}) => (
  <group position={p} rotation={[pitch, ry, 0]} scale={s}>
    <mesh geometry={BODY} material={M(c, 0.18, 0.4, 0.2)} scale={[0.07, 0.085, 0.24]} castShadow />
    <mesh geometry={BODY} material={M('#f4fbff', 0.25)} position={[0, 0.045, 0]} scale={[0.012, 0.03, 0.16]} />
    <group position={[0, 0, -0.22]} rotation={[0, flap, 0]}><mesh geometry={TAIL} material={M('#ff9a4a', 0.25)} rotation={[Math.PI / 2, 0, 0]} scale={[0.01, 0.1, 0.12]} /></group>
  </group>
);
// shoal on the sea surface. dens = how many of n are shown (0..1), jump = share of fish that leap
export const Shoal: React.FC<{t: number; c: [number, number]; r?: number; n?: number; dens?: number; jump?: number; speed?: number; swirl?: number}> = ({t, c, r = 3, n = 90, dens = 1, jump = 0.25, speed = 1, swirl = 0.35}) => {
  const out: React.ReactNode[] = [];
  const cnt = Math.floor(n * dens);
  for (let i = 0; i < cnt; i++) {
    const a0 = hash(i) * Math.PI * 2, rr = Math.sqrt(hash(i * 3 + 1)) * r;
    const w = swirl * speed * (0.6 + hash(i * 7) * 0.8); const a = a0 + t * w;
    const x = c[0] + Math.cos(a) * rr + Math.sin(t * 0.7 + i) * 0.12, z = c[1] + Math.sin(a) * rr * 0.7 + Math.cos(t * 0.6 + i) * 0.1;
    const hd = Math.atan2(-Math.sin(a) * w * rr, Math.cos(a) * w * rr * 0.7); // tangent heading (x,z)
    let y = seaH(x, z, t) + 0.02; let pitch = 0; const col = FISHC[i % 4];
    if (hash(i * 11) < jump) { const per = 1.6 + hash(i * 5) * 1.4; const ph = ((t / per + hash(i * 13)) % 1); if (ph < 0.26) { const k = ph / 0.26; y += Math.sin(k * Math.PI) * (0.55 + hash(i * 17) * 0.7); pitch = (0.5 - k) * 1.5; } }
    out.push(<FishMesh key={i} p={[x, y, z]} ry={hd + Math.PI / 2} pitch={pitch} s={1.9 + hash(i * 19) * 0.8} c={col} flap={Math.sin(t * 14 + i) * 0.45} />);
  }
  return <group>{out}</group>;
};
// ring of ripples + bright shimmer patch (shoal seen from afar)
export const Shimmer: React.FC<{t: number; c: [number, number]; r?: number; p: Pal}> = ({t, c, r = 3, p}) => <group>{[...Array(26)].map((_, i) => {
  const a = hash(i) * 6.28, rr = Math.sqrt(hash(i * 3)) * r; const tw = Math.max(0, Math.sin(t * (3 + hash(i * 2) * 3) + i * 1.7));
  return <mesh key={i} position={[c[0] + Math.cos(a) * rr, seaH(c[0], c[1], t) + 0.34, c[1] + Math.sin(a) * rr * 0.7]} rotation={[-Math.PI / 2, 0, hash(i)]} scale={[0.5 + hash(i * 5) * 0.5, 0.1, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial color="#fff6dc" transparent opacity={0.85 * tw} depthWrite={false} /></mesh>;
})}</group>;
// net: wireframe fan; k = 0 (folded in the hands) .. 1 (spread on the water); hang = draped from two hands
const NETG = new THREE.CircleGeometry(1, 16, 0, Math.PI * 2);
const NETM = new THREE.MeshBasicMaterial({color: '#e8d2a0', wireframe: true, side: THREE.DoubleSide});
const NETG2 = new THREE.PlaneGeometry(1, 1, 8, 6);
export const NetCast: React.FC<{p: V; k: number; ry?: number}> = ({p, k, ry = 0}) => <group position={p} rotation={[0, ry, 0]}>
  <mesh geometry={NETG} material={NETM} rotation={[-Math.PI / 2 + (1 - k) * 0.9, 0, 0]} scale={[0.15 + 1.5 * k, 0.15 + 1.5 * k, 1]} />
  <mesh geometry={NETG} material={M('#caa56a', 0.1)} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} scale={[0.14 + 1.5 * k, 0.14 + 1.5 * k, 1]}><meshBasicMaterial color="#caa56a" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} /></mesh>
</group>;
export const NetHang: React.FC<{a: V; b: V; sag?: number; t: number; fish?: number}> = ({a, b, sag = 0.7, t, fish = 0}) => {
  const mid: V = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - sag, (a[2] + b[2]) / 2];
  const len = Math.hypot(a[0] - b[0], a[2] - b[2]) + 0.01; const ang = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const dr = Math.sin(t * 2.2) * 0.03;
  return <group>
    <group position={[mid[0], mid[1] + 0.35 + dr, mid[2]]} rotation={[0, ang + Math.PI / 2, 0]}>
      <mesh geometry={NETG2} material={NETM} scale={[len * 0.95, sag + 0.2, 1]} rotation={[0, 0, 0]} />
    </group>
    {[...Array(fish)].map((_, i) => <FishMesh key={i} p={[mid[0] + (hash(i) - 0.5) * len * 0.6, mid[1] + 0.12 + hash(i * 3) * 0.2, mid[2] + (hash(i * 5) - 0.5) * 0.2]} ry={hash(i * 7) * 3} pitch={0.2} s={1.1} c={FISHC[i % 4]} flap={Math.sin(t * 16 + i) * 0.6} />)}
  </group>;
};
export const FishPile: React.FC<{p: V; n?: number; t: number}> = ({p, n = 14, t}) => <group position={p}>{[...Array(n)].map((_, i) =>
  <FishMesh key={i} p={[(hash(i) - 0.5) * 0.7, 0.07 + Math.floor(i / 5) * 0.07, (hash(i * 3) - 0.5) * 0.5]} ry={hash(i * 5) * 6.28} pitch={(hash(i * 7) - 0.5) * 0.4} s={1.15} c={FISHC[i % 4]} flap={Math.sin(t * 15 + i * 2) * 0.5 * (i % 3 === 0 ? 1 : 0.3)} />)}</group>;
export const LightCol: React.FC<{p: V; r?: number; h?: number; a?: number; c?: string; t: number}> = ({p, r = 1.2, h = 12, a = 0.35, c = '#ffe6a0', t}) => <group position={p}>
  <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[r * 0.85, r, h, 20, 1, true]} /><meshBasicMaterial color={c} transparent opacity={a} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} fog={false} /></mesh>
  {[...Array(24)].map((_, i) => { const k = ((t * 0.18 + hash(i)) % 1); const an = hash(i * 3) * 6.28; return <mesh key={i} position={[Math.cos(an) * r * 0.7 * hash(i * 5), k * h * 0.8, Math.sin(an) * r * 0.7 * hash(i * 5)]} scale={0.05 + hash(i * 7) * 0.05}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fff4cc" transparent opacity={a * 2 * (1 - k)} fog={false} /></mesh>; })}
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={r * 1.2}><circleGeometry args={[1, 24]} /><meshBasicMaterial color={c} transparent opacity={a * 1.2} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh>
</group>;
export const Disc: React.FC<{p: V; r: number; c: string; a?: number}> = ({p, r, c, a = 0.5}) => <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={r}><ringGeometry args={[0.82, 1, 28]} /><meshBasicMaterial color={c} transparent opacity={a} depthWrite={false} side={THREE.DoubleSide} /></mesh>;
