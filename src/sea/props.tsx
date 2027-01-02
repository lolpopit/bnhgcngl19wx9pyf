// 2026-12-31 props for the two village/home Shorts: cottage with swinging door, low-table interior, bread/dishes/steam, chain, garden.
import React from 'react';
import * as THREE from 'three';
import {M, V, Look, Seg} from './rig3d';
import {Box, Cyl, Palm, Dust, House} from './world';
import {LightCol} from './fishprops';
import {hash} from '../util';
const PI2 = Math.PI / 2;

export const mk = (tunic: string, trim: string, kind: Look['kind'] = 'turban', skin = '#c48a5c', extra: Partial<Look> = {}): Look => ({tunic, trim, under: '#f2e2c4', legs: '#e8dcc0', boots: '#5a3a22', skin, wrap: kind === 'cap' ? '#7a6a5a' : '#f3e2bf', wrap2: '#8a2a1a', sash: trim, kind, ...extra});
export const Bread: React.FC<{p: V; s?: number; r?: V}> = ({p, s = 1, r = [0, 0, 0]}) => <group position={p} rotation={r} scale={s}>
  <Cyl p={[0, 0.035, 0]} s={[0.21, 0.07, 0.21]} c="#d9a35a" /><Cyl p={[0, 0.085, 0]} s={[0.17, 0.04, 0.17]} c="#e8bb6c" />
  {[-0.06, 0.0, 0.06].map((x, i) => <Box key={i} p={[x, 0.108, 0]} s={[0.025, 0.012, 0.2]} c="#b57a38" r={[0, 0.5, 0]} />)}</group>;
export const Bowl: React.FC<{p: V; s?: number; c?: string; fill?: string}> = ({p, s = 1, c = '#c9683a', fill = '#e8c06a'}) => <group position={p} scale={s}>
  <Cyl p={[0, 0.05, 0]} s={[0.17, 0.1, 0.17]} c={c} /><Cyl p={[0, 0.098, 0]} s={[0.145, 0.02, 0.145]} c={fill} /></group>;
export const Steam: React.FC<{t: number; p: V; n?: number}> = ({t, p, n = 8}) => <group position={p}>{[...Array(n)].map((_, i) => { const k = (t * 0.35 + hash(i)) % 1;
  return <mesh key={i} position={[Math.sin(t * 1.5 + i * 2) * 0.05 + (hash(i * 3) - 0.5) * 0.12, k * 0.5, (hash(i * 5) - 0.5) * 0.1]} scale={0.035 + k * 0.05}><icosahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fff4e0" transparent opacity={0.45 * (1 - k)} depthWrite={false} /></mesh>; })}</group>;
export const Dates: React.FC<{p: V}> = ({p}) => <group position={p}>{[...Array(7)].map((_, i) => <mesh key={i} position={[(hash(i) - 0.5) * 0.2, 0.025 + Math.floor(i / 4) * 0.04, (hash(i * 3) - 0.5) * 0.2]} scale={[0.04, 0.025, 0.025]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#5a2a18" flatShading /></mesh>)}</group>;
export const Door: React.FC<{open: number}> = ({open}) => <group position={[-0.55, 0, 0.18]} rotation={[0, open * 1.75, 0]}>
  <Box p={[0.55, 1.15, 0]} s={[1.1, 2.3, 0.08]} c="#7a3f2a" /><Box p={[0.55, 1.15, 0.045]} s={[0.9, 0.04, 0.02]} c="#5a2a1a" /><Box p={[0.55, 1.6, 0.045]} s={[0.9, 0.04, 0.02]} c="#5a2a1a" /><Box p={[0.55, 0.7, 0.045]} s={[0.9, 0.04, 0.02]} c="#5a2a1a" />
  <Cyl p={[0.95, 1.1, 0.07]} s={[0.04, 0.03, 0.04]} c="#e8c06a" r={[Math.PI / 2, 0, 0]} /></group>;
// cottage front facing +z; door gap 1.1 wide x 2.3 high at x=0; warm lit interior behind
export const Cottage: React.FC<{p?: V; open?: number; t: number; glow?: number}> = ({p = [0, 0, 0], open = 0, t, glow = 1}) => {
  const fl = 0.85 + 0.15 * Math.sin(t * 11) + 0.08 * Math.sin(t * 23);
  return <group position={p}>
    <Box p={[-1.625, 1.6, 0]} s={[2.15, 3.2, 0.4]} c="#e8b878" /><Box p={[1.625, 1.6, 0]} s={[2.15, 3.2, 0.4]} c="#e8b878" /><Box p={[0, 2.75, 0]} s={[1.1, 0.9, 0.4]} c="#e0a868" />
    <Box p={[0, 3.3, 0.02]} s={[5.7, 0.22, 0.7]} c="#f2e2c4" /><Box p={[-2.85, 1.6, -1.8]} s={[0.3, 3.2, 3.8]} c="#d9a060" /><Box p={[2.85, 1.6, -1.8]} s={[0.3, 3.2, 3.8]} c="#d9a060" />
    <Box p={[0, 1.6, -3.6]} s={[5.7, 3.2, 0.3]} c="#ffcf8a" em={0.9 * glow} /><Box p={[0, 3.2, -1.8]} s={[5.7, 0.2, 3.8]} c="#c88a50" /><Box p={[0, 0.02, -1.7]} s={[5.4, 0.06, 3.6]} c="#c8873f" em={0.3 * glow} />
    <Box p={[0, 0.07, 0.5]} s={[1.5, 0.14, 0.6]} c="#cdbb9a" /><Box p={[0, 0.03, 1.0]} s={[1.2, 0.06, 0.5]} c="#b8a888" />
    {[-1.75, 1.75].map((x, i) => <group key={i}><Box p={[x, 1.9, 0.22]} s={[0.8, 0.8, 0.06]} c="#ffd486" em={1.2 * glow * fl} /><Box p={[x, 1.9, 0.26]} s={[0.84, 0.05, 0.05]} c="#f2e2c4" /><Box p={[x, 1.9, 0.26]} s={[0.05, 0.84, 0.05]} c="#f2e2c4" /></group>)}
    <Door open={open} />
    <pointLight position={[0, 1.8, -0.8]} color="#ffb060" intensity={7 * glow * fl} distance={9} />
    <pointLight position={[0, 1.2, 1.6]} color="#ffc27a" intensity={2.4 * glow} distance={7} />
    {/* roof clutter + clay pots */}
    <Cyl p={[2.2, 3.6, -0.5]} s={[0.25, 0.8, 0.25]} c="#d9a060" /><Cyl p={[-2.4, 0.3, 0.9]} s={[0.28, 0.6, 0.28]} c="#c05a3a" /><Cyl p={[2.4, 0.25, 1.0]} s={[0.22, 0.5, 0.22]} c="#2f8a8a" />
  </group>;
};
export const Street: React.FC<{t: number; houses?: boolean; night?: number}> = ({t, houses = true}) => <group>
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300, 1, 1]} /><meshStandardMaterial color="#b8956a" flatShading roughness={1} /></mesh>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 14]} receiveShadow><planeGeometry args={[8, 60, 1, 1]} /><meshStandardMaterial color="#d6b888" flatShading roughness={1} /></mesh>
  {houses && [-1, 1].flatMap((sd) => [0, 1, 2, 3].map((i) => <House key={sd + '_' + i} p={[sd * (7 + hash(i + sd) * 1.5), 0, 4 + i * 6.5]} s={[3.4 + hash(i) * 1.4, 2.8 + hash(i * 5) * 1.2, 3.4]} c={['#f2d2a2', '#e8a66a', '#ffe8c8', '#d98a5a'][(i + (sd > 0 ? 1 : 0)) % 4]} ry={sd * -Math.PI / 2 + 0.05 * i} em={0.6} win="#ffd486" />))}
  {[[-10, 12], [10, 6], [-12, 24], [12, 30], [-5.5, -8], [6, -9]].map((q, i) => <Palm key={i} p={[q[0], 0, q[1]]} t={t} s={0.9 + hash(i) * 0.3} seed={i} />)}
  <Dust t={t} c={[0, 1.5, 4]} n={26} col="#f2d6a0" spread={12} />
</group>;
export const Inside: React.FC<{t: number; open?: number}> = ({t, open = 0}) => {
  const fl = 0.8 + 0.2 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29);
  return <group>
    <Box p={[0, -0.05, 0]} s={[12, 0.1, 12]} c="#a8683e" /><Box p={[0, 0.01, 0.4]} s={[7, 0.03, 4.4]} c="#9a4a32" /><Box p={[0, 0.02, 0.4]} s={[6.4, 0.03, 3.8]} c="#e0c080" /><Box p={[0, 0.03, 0.4]} s={[5.6, 0.03, 3.0]} c="#9a4a32" />
    <Box p={[0, 2.5, -4]} s={[12, 5, 0.2]} c="#e08a52" /><Box p={[-4.5, 2.5, 0]} s={[0.2, 5, 12]} c="#d27a46" /><Box p={[4.5, 2.5, 0]} s={[0.2, 5, 12]} c="#d27a46" />
    <Box p={[1.6, 2.6, -3.88]} s={[1.3, 1.6, 0.05]} c="#ffe0a0" em={1.2} />
    {[...Array(6)].map((_, i) => <Box key={i} p={[-4 + i * 1.6, 4.8, 0]} s={[0.25, 0.25, 12]} c="#6a3a22" />)}
    <Box p={[-3.0, 0.5, -3.6]} s={[1.6, 1.0, 0.6]} c="#8a5a4a" /><Box p={[-3.0, 1.1, -3.6]} s={[1.8, 0.2, 0.8]} c="#6a4030" />
    {[0, 1, 2].map((i) => <mesh key={i} position={[-3.0 + (i - 1) * 0.2, 0.55 + 0.1 * Math.sin(t * 9 + i), -3.3]} scale={[0.14, 0.35 * fl + i * 0.05, 0.14]}><coneGeometry args={[1, 1, 5]} /><meshBasicMaterial color={i === 1 ? '#ffe07a' : '#ff8a2a'} /></mesh>)}
    <pointLight position={[-3, 1.0, -2.9]} color="#ff9a4a" intensity={9 * fl} distance={9} />
    <pointLight position={[0, 3.2, 1]} color="#ffc98a" intensity={7} distance={12} />
    <Box p={[3.4, 2.2, -3.7]} s={[1.6, 0.08, 0.4]} c="#6a3a22" />{[0, 1, 2].map((i) => <Cyl key={i} p={[2.9 + i * 0.5, 2.45, -3.7]} s={[0.13, 0.4, 0.13]} c={['#2f8a8a', '#c05a3a', '#e8c06a'][i]} />)}
    {/* door in the left wall */}
    <group position={[-4.38, 0, 1.6]} rotation={[0, Math.PI / 2, 0]}><Box p={[0, 1.15, 0.0]} s={[1.3, 2.3, 0.04]} c="#ffcf8a" em={0.5 * open} /><group position={[-0.55, 0, 0.05]} rotation={[0, -open * 1.7, 0]}><Box p={[0.55, 1.15, 0]} s={[1.1, 2.3, 0.08]} c="#7a3f2a" /></group></group>
    {/* low table + cushions */}
    <Box p={[0, 0.4, 0]} s={[2.0, 0.07, 0.95]} c="#8a5a34" />{[[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]].map((q, i) => <Box key={i} p={[q[0], 0.19, q[1]]} s={[0.1, 0.38, 0.1]} c="#6a4024" />)}
    <Box p={[0, 0.425, 0]} s={[1.4, 0.01, 0.6]} c="#f2e2c4" />
    {[[-1.5, 0.1, '#2f8a8a'], [1.5, 0.1, '#c05a3a'], [-0.55, -1.15, '#d8a02a'], [0.55, -1.15, '#8a3a7a'], [-0.7, 1.15, '#3a56c8'], [0.7, 1.15, '#4a8a3a']].map((q, i) => <Cyl key={i} p={[q[0] as number, 0.07, q[1] as number]} s={[0.36, 0.14, 0.36]} c={q[2] as string} />)}
  </group>;
};
export const Chain: React.FC<{a: THREE.Vector3; b: THREE.Vector3; t: number; sag?: number}> = ({a, b, t, sag = 0.18}) => <group>{[...Array(7)].map((_, i) => { const k = (i + 0.5) / 7; const q = a.clone().lerp(b, k); q.y -= Math.sin(k * Math.PI) * (sag + 0.03 * Math.sin(t * 6 + i)); return <mesh key={i} position={q} rotation={[i * 0.9, i * 0.5, 0.3]} scale={0.04}><torusGeometry args={[1, 0.35, 4, 6]} /><meshStandardMaterial color="#5a5e68" flatShading metalness={0.6} roughness={0.5} /></mesh>; })}</group>;
export const Garden: React.FC<{t: number; feast?: boolean; light?: number}> = ({t, feast = false, light = 0}) => <group>
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300, 1, 1]} /><meshStandardMaterial color="#5fb04a" flatShading roughness={1} /></mesh>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 6]} receiveShadow><planeGeometry args={[3.2, 40, 1, 1]} /><meshStandardMaterial color="#e8d49a" flatShading roughness={1} /></mesh>
  {/* river */}
  <mesh position={[-6, 0.05, 8]} rotation={[-Math.PI / 2, 0, 0.12]}><planeGeometry args={[3.2, 60, 1, 1]} /><meshStandardMaterial color="#38b8d8" flatShading roughness={0.2} metalness={0.2} emissive="#1a6a9a" emissiveIntensity={0.4} /></mesh>
  {[...Array(16)].map((_, i) => <mesh key={i} position={[-6 + (hash(i) - 0.5) * 2.4, 0.09, 2 + ((i * 3.7 + t * 1.5) % 30)]} scale={[0.5, 0.01, 0.06]}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#e8fbff" transparent opacity={0.7} /></mesh>)}
  {[...Array(110)].map((_, i) => { const side = i % 2 ? 1 : -1; const x = side * (4.2 + hash(i * 1.7) * 11) - (side < 0 ? 4 : 0), z = -6 + hash(i * 2.3) * 46; const s = 0.7 + hash(i * 5) * 0.8;
    return i % 4 === 0 ? <Palm key={i} p={[x, 0, z]} t={t} s={s} seed={i} /> : i % 4 === 1 ? <group key={i} position={[x, 0, z]} scale={s * 0.7}><mesh position={[0, 0.6, 0]} scale={[1.3, 0.8, 1.3]} castShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#2f9a5a', '#58b84a'][i % 2]} flatShading /></mesh>{[...Array(5)].map((_, k) => <mesh key={k} position={[Math.cos(k * 1.3) * 1.0, 0.7 + hash(k + i) * 0.4, Math.sin(k * 1.3) * 1.0]} scale={0.14}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#ff6a8a', '#ffd23f', '#fff6e2'][k % 3]} flatShading emissive="#ffffff" emissiveIntensity={0.2} /></mesh>)}</group> :
    <group key={i} position={[x, 0, z]} scale={s}><Cyl p={[0, 1.0, 0]} s={[0.2, 2.0, 0.2]} c="#7a4a30" /><mesh position={[0, 2.8, 0]} scale={[1.5, 1.3, 1.5]} castShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#3fa356', '#58b84a', '#2f9a5a'][i % 3]} flatShading /></mesh>
      {[...Array(6)].map((_, k) => <mesh key={k} position={[Math.cos(k * 1.2 + i) * 1.2, 2.5 + hash(k + i) * 0.8, Math.sin(k * 1.2 + i) * 1.2]} scale={0.11}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#ff8a2a', '#e8483a', '#ffd23f'][k % 3]} flatShading emissive="#ff8a2a" emissiveIntensity={0.3} /></mesh>)}</group>; })}
  {[[-40, -30, 22], [10, -40, 26], [45, -20, 20], [-55, 10, 18], [60, 20, 24]].map((q, i) => <mesh key={'h' + i} position={[q[0], 0, q[1] - 30]} scale={[q[2] * 1.8, q[2] * 0.6, q[2]]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={['#4aa04a', '#3a9a5a', '#5ab04a'][i % 3]} flatShading /></mesh>)}
  {[...Array(24)].map((_, i) => { const x = (i % 2 ? 1 : -1) * 3.5, z = -2 + Math.floor(i / 2) * 4; return <group key={'r' + i} position={[x, 0, z]}><Cyl p={[0, 0.7, 0]} s={[0.12, 1.4, 0.12]} c="#7a4a30" /><mesh position={[0, 1.8, 0]} scale={[0.9, 0.8, 0.9]} castShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#3fa356', '#58b84a'][i % 2]} flatShading /></mesh>{[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.cos(k * 1.6) * 0.8, 1.8 + 0.1 * k, Math.sin(k * 1.6) * 0.8]} scale={0.12}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#ff6a8a', '#ffd23f', '#fff6e2', '#ff9a3a'][k]} flatShading emissive="#ffffff" emissiveIntensity={0.2} /></mesh>)}</group>; })}
  {[...Array(200)].map((_, i) => <mesh key={i} position={[(hash(i) < 0.5 ? -1 : 1) * (2.0 + hash(i * 7) * 3.6), 0.12, -3 + hash(i * 3) * 38]} scale={[0.09, 0.18 + 0.06 * Math.sin(t * 2 + i), 0.09]}><coneGeometry args={[1, 1, 4]} /><meshStandardMaterial color={['#ff6a8a', '#ffd23f', '#fff6e2', '#b06aff', '#ff9a3a'][i % 5]} flatShading emissive="#ffffff" emissiveIntensity={0.15} /></mesh>)}
  {[...Array(8)].map((_, i) => <group key={i} position={[Math.sin(t * 0.6 + i * 2) * 3 + (i - 4) * 1.2, 1.2 + Math.sin(t * 1.3 + i) * 0.4, 3 + i * 1.7]}><mesh scale={[0.12 * (0.4 + Math.abs(Math.sin(t * 11 + i))), 0.01, 0.1]}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color={['#ffb347', '#6ad0ff', '#ff7aa8'][i % 3]} /></mesh></group>)}
  {feast && <><group>{[[-2.8, 4.2], [2.8, 4.2], [-2.8, 8.2], [2.8, 8.2]].map((q, i) => <Cyl key={'pp' + i} p={[q[0], 2.0, q[1]]} s={[0.1, 4.0, 0.1]} c="#e8c06a" />)}
      <Box p={[0, 4.05, 6.2]} s={[6.2, 0.12, 4.8]} c="#ffd23f" />
      {[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((sd) => <mesh key={'dr' + i + sd} position={[sd * 2.8, 3.1, 4.2 + i * 1.0]} rotation={[0, PI2, 0.06 * Math.sin(t * 1.6 + i)]} scale={[0.9, 1.9, 0.02]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={['#12a38e', '#c04aa8', '#ffb02a', '#e8506a'][(i + (sd > 0 ? 1 : 0)) % 4]} flatShading emissive="#ffffff" emissiveIntensity={0.12} /></mesh>))}</group></>}
  {feast && <group position={[0, 0, 6]}><Box p={[0, 0.38, 0]} s={[3.2, 0.07, 1.3]} c="#8a5a34" /><Box p={[0, 0.425, 0]} s={[2.8, 0.02, 1.0]} c="#fff6e2" />
    {[[-1.1, 0.2], [-0.5, -0.2], [0.1, 0.25], [0.7, -0.15], [1.2, 0.2]].map((q, i) => <Bowl key={i} p={[q[0], 0.44, q[1]]} s={1.3} c={['#c9683a', '#2f8a8a', '#8a3a7a'][i % 3]} fill={['#e8c06a', '#c0402a', '#7ac04a'][i % 3]} />)}<Bread p={[-0.2, 0.44, 0.0]} s={1.4} /><Dates p={[0.4, 0.44, 0.0]} />
    {[[-1.2, -1.2, 0.2], [1.2, -1.2, -0.2], [0, 1.2, 0]].map((q, i) => <Cyl key={i} p={[q[0], 0.08, q[1]]} s={[0.4, 0.16, 0.4]} c={['#e8b02a', '#c8402a', '#12a38e'][i]} />)}</group>}
  <group position={[0, 0, 15]}>{[-2.4, 2.4].map((x, i) => <Cyl key={i} p={[x, 1.8, 0]} s={[0.22, 3.6, 0.22]} c="#e8c06a" />)}<Box p={[0, 3.7, 0]} s={[5.4, 0.3, 0.3]} c="#ffd23f" />{[-1.5, -0.5, 0.5, 1.5].map((x, i) => <mesh key={i} position={[x, 3.2 + 0.05 * Math.sin(t * 2 + i), 0]} scale={0.18}><icosahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fff0a8" /></mesh>)}</group>
  {light > 0 && <LightCol p={[0, 0, 6.2]} r={3.2} h={30} a={0.06 * light} c="#fff0c0" t={t} />}
  <Dust t={t} c={[0, 2, 8]} n={50} col="#fff0b0" spread={16} />
</group>;
