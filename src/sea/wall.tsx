// Mountain pass world for "The Iron Wall" (Quran 18:92-98): two cliffs, a gap, an iron wall built in courses (k 0..1), heat glow, molten copper plating,
// furnaces + bellows, hoist crane, village far behind, levelling (lvl 0..1). All motion is a pure function of t.
import React from 'react';
import * as THREE from 'three';
import {M, V} from './rig3d';
import {Box, Cyl, Dust, House} from './world';
import {hash, lerp, clamp} from '../util';

const ICO = new THREE.IcosahedronGeometry(1, 0);
const CONE = new THREE.ConeGeometry(1, 1, 5);
const B = new THREE.BoxGeometry(1, 1, 1);
const q6 = (x: number) => Math.round(clamp(x) * 6) / 6;
const mixc = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), q6(k)).getStyle();
export const GAP = 5.4, COURSES = 12, CH = 0.78;
const Cliff: React.FC<{s: number}> = ({s}) => <group>
  <Box p={[s * (GAP + 4.5), 15, -1]} s={[9, 30, 18]} c="#8a664c" />
  <Box p={[s * (GAP + 1.2), 9, -3]} s={[3, 18, 12]} c="#a4784e" r={[0, 0.1 * s, 0.05 * s]} />
  <Box p={[s * (GAP + 2.2), 5, 4]} s={[4, 10, 6]} c="#b0845a" r={[0, 0.3 * s, 0]} />
  <Box p={[s * (GAP + 6), 24, 3]} s={[7, 20, 12]} c="#74543e" r={[0.1, 0.2 * s, 0.06 * s]} />
  {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={CONE} material={M(i % 2 ? '#7a5a44' : '#966c4c')} position={[s * (GAP + 3 + hash(i + s * 3) * 7), 30 + i * 1.6, -6 + hash(i * 3) * 10]} scale={[2.6 + hash(i) * 2, 6 + hash(i * 5) * 6, 2.6 + hash(i * 7) * 2]} castShadow />)}
  {[0, 1, 2, 3, 4].map((i) => <Box key={'l' + i} p={[s * (GAP + 0.1), 2 + i * 3.4, 1 + hash(i + 9) * 3]} s={[0.5, 0.35, 8]} c={i % 2 ? '#c49a6a' : '#6a4a38'} />)}
</group>;
export const Block: React.FC<{p: V; s?: V; c?: string; em?: number; r?: V}> = ({p, s = [1.14, 0.74, 1.3], c = '#5d6674', em = 0, r = [0, 0, 0]}) => <Box p={p} s={s} c={c} em={em} r={r} />;
export const Wall: React.FC<{k: number; heat?: number; cu?: number; lvl?: number; t?: number}> = ({k, heat = 0, cu = 0, lvl = 0, t = 0}) => {
  const rows: React.ReactNode[] = []; const nb = 9; const w = (GAP * 2 + 0.6) / nb;
  for (let j = 0; j < COURSES; j++) { const f = clamp(k * COURSES - j); if (f <= 0.001) continue;
    for (let i = 0; i < nb; i++) { const id = j * 11 + i; const lv = lvl * (0.4 + hash(id));
      const x = -GAP - 0.3 + (i + 0.5) * w + (j % 2 ? w * 0.3 : 0), y = (j + 0.5) * CH * f - lv * (j * 0.5 + 1.2); if (x > GAP + 0.4 || x < -GAP - 0.4) continue;
      const base = (i + j) % 2 ? '#5d6674' : '#6c7584'; const topY = COURSES * CH * clamp(k); const covered = cu > 0 && (j + 0.5) * CH > topY * (1 - cu) - 0.2; const cool = Math.max(0, cu - 0.7) * 3;
      const cuCol = covered ? mixc((i + j) % 2 ? '#e0803a' : '#d07030', '#b2683a', cool) : null;
      const c = cuCol ?? (heat > 0 ? mixc(base, '#ff6a24', heat * (0.75 + 0.25 * hash(id))) : base);
      rows.push(<Block key={id} p={[x, y, 0]} s={[w * 0.96, CH * 0.95 * f, 1.3]} c={c} em={covered ? q6(0.5 * (1 - cool * 0.7)) : heat > 0 ? q6(heat * 0.55) : 0} r={[0, 0, lv * (hash(id + 3) - 0.5) * 1.1]} />); } }
  const top = COURSES * CH * clamp(k);
  return <group>{rows}
    {k > 0.95 && lvl < 0.2 && <Box p={[0, top + 0.1, 0]} s={[GAP * 2 + 0.6, 0.2, 1.5]} c={heat > 0.2 || cu > 0 ? '#9a5a30' : '#7a8494'} />}
  </group>;
};
export const Furnace: React.FC<{p: V; t: number; f: number; ry?: number; pump?: number}> = ({p, t, f, ry = 0, pump = 1}) => {
  const fl = (n: number) => 0.85 + 0.25 * Math.sin(t * (11 + n * 3) + n) + 0.12 * Math.sin(t * 27 + n * 2);
  const bp = (Math.sin(t * 5.2) * 0.5 + 0.5) * pump;
  return <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, 0.7, 0]} s={[1.9, 1.4, 1.5]} c="#6a5448" /><Box p={[0, 1.45, 0]} s={[1.5, 0.12, 1.2]} c="#4a3a34" />
    <Box p={[0, 0.55, 0.78]} s={[1.0, 0.7, 0.06]} c={f > 0 ? '#ff7a22' : '#2a1a14'} em={f > 0 ? q6(0.9 * f) : 0} />
    {f > 0 && [0, 1, 2, 3].map((i) => <mesh key={i} geometry={CONE} material={M(i % 2 ? '#ff7a22' : '#ffa030', 0.9)} position={[(i - 1.5) * 0.28, 1.62 + 0.18 * f * fl(i), 0.1 * (i % 2)]} scale={[0.18, (0.5 + 0.55 * fl(i)) * f + 0.05, 0.18]} />)}
    {f > 0 && <pointLight color="#ff8a3a" intensity={9 * f} distance={9} position={[0, 1.8, 1.0]} />}
    <group position={[1.35, 0.5, 0.5]}><Box p={[0, 0, 0]} s={[1.4 - 0.5 * bp, 0.5, 0.6]} c="#7a4a2a" /><Box p={[0.85 - 0.25 * bp, 0, 0]} s={[0.5, 0.35, 0.35]} c="#3a2a22" /><Box p={[-0.7 + 0.25 * bp, 0.3, 0]} s={[0.1, 0.5, 0.1]} c="#2a1c18" r={[0, 0, 0.4 * bp - 0.2]} /></group>
  </group>;
};
export const Hoist: React.FC<{p: V; t: number; lift: number; carry?: boolean}> = ({p, t, lift, carry = true}) => {
  const y = lerp(0.9, 6.6, lift); const sw = Math.sin(t * 2) * 0.05;
  return <group position={p}>
    <Cyl p={[-1.4, 3.6, 0]} s={[0.12, 7.4, 0.12]} c="#7a5030" r={[0, 0, 0.18]} /><Cyl p={[1.4, 3.6, 0]} s={[0.12, 7.4, 0.12]} c="#7a5030" r={[0, 0, -0.18]} />
    <Box p={[0, 7.0, 0]} s={[2.4, 0.18, 0.18]} c="#5a3a22" /><Cyl p={[0, (7.0 + y) / 2, 0]} s={[0.03, 7.0 - y, 0.03]} c="#d8c08a" />
    {carry && <group position={[sw, y - 0.5, 0]}><Block p={[0, 0, 0]} /></group>}
  </group>;
};
export const Pass: React.FC<{t: number; k?: number; heat?: number; cu?: number; lvl?: number; hoist?: number; fire?: number; village?: boolean; pour?: number; plat?: boolean}> = ({t, k = 0, heat = 0, cu = 0, lvl = 0, hoist = 0, fire = 0, village = true, pour = 0, plat = false}) => {
  const stones: V[] = []; for (let i = 0; i < 26; i++) stones.push([(hash(i) - 0.5) * 36, 0, 4 + hash(i * 3) * 26]);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><planeGeometry args={[300, 300, 1, 1]} /><meshStandardMaterial color="#b89466" flatShading roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 12]} receiveShadow><planeGeometry args={[7.5, 60, 1, 1]} /><meshStandardMaterial color="#dcc08c" flatShading roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -14]} receiveShadow><planeGeometry args={[22, 28, 1, 1]} /><meshStandardMaterial color="#6e5a4a" flatShading roughness={1} /></mesh>
    <Cliff s={-1} /><Cliff s={1} />
    {[-1, 1].map((s) => <Box key={s} p={[s * (GAP + 0.6), 14, -0.4]} s={[0.8, 28, 2.2]} c="#8a664c" />)}
    {stones.map((p, i) => Math.abs(p[0]) > 3.6 ? <mesh key={i} geometry={ICO} material={M(i % 2 ? '#8a6a50' : '#a4825e')} position={[p[0], 0.2 + hash(i) * 0.15, p[2]]} scale={[0.5 + hash(i * 7) * 0.8, 0.35 + hash(i * 5) * 0.4, 0.5 + hash(i * 9) * 0.6]} castShadow receiveShadow /> : null)}
    <Wall k={k} heat={heat} cu={cu} lvl={lvl} t={t} />
    {plat && <><Box p={[-4.9, 8.6, 0.3]} s={[2.4, 0.2, 2.0]} c="#7a5030" /><Box p={[4.9, 8.6, 0.3]} s={[2.4, 0.2, 2.0]} c="#7a5030" /></>}
    {pour > 0 && (() => { const T = COURSES * CH * clamp(k); const H = Math.max(0.25, T * pour); return <><mesh geometry={B} material={M('#ffb040', 1.6)} position={[0, T - H / 2, 0.8]} scale={[0.32 + 0.1 * Math.sin(t * 20), H, 0.16]} /><pointLight color="#ff9a40" intensity={14} distance={12} position={[0, Math.max(1, T - H), 2.4]} /></>; })()}
    {(fire > 0 || k < 1) && <><Furnace p={[-3.4, 0, 3.6]} t={t} f={fire} ry={0.5} pump={fire > 0 ? 1 : 0} /><Furnace p={[3.4, 0, 3.6]} t={t} f={fire} ry={-0.5} pump={fire > 0 ? 1 : 0} /></>}
    {hoist > 0 && <Hoist p={[-2.8, 0, 3.4]} t={t} lift={hoist} carry={hoist < 1} />}
    {[0, 1, 2, 3, 4].map((i) => <Block key={'pile' + i} p={[-7 + (i % 3) * 1.3, 0.37 + Math.floor(i / 3) * 0.75, 7 + (i % 2) * 0.2]} />)}
    {[0, 1, 2].map((i) => <Block key={'pile2' + i} p={[7 - (i % 2) * 1.3, 0.37 + Math.floor(i / 2) * 0.75, 6.6]} />)}
    {village && [...Array(6)].map((_, i) => <House key={i} p={[-18 + i * 7.2 + hash(i) * 2, 0, 34 + hash(i * 3) * 10]} s={[3.2 + hash(i) * 1.5, 2.6 + hash(i * 5), 3.2]} c={['#f2d2a2', '#e8a66a', '#ffe8c8', '#d98a5a'][i % 4]} />)}
    <Dust t={t} c={[0, 2, 8]} n={30} col="#f2d6a0" spread={14} />
  </group>;
};
export const Spark: React.FC<{t: number; c: V; n?: number; a?: number; h?: number}> = ({t, c, n = 30, a = 1, h = 3}) => <group>{[...Array(n)].map((_, i) => { const k = (t * (0.5 + hash(i) * 0.6) + hash(i * 3)) % 1;
  return <mesh key={i} position={[c[0] + (hash(i * 5) - 0.5) * 1.2 + Math.sin(t * 3 + i) * 0.2, c[1] + k * h, c[2] + (hash(i * 7) - 0.5) * 0.8]} scale={0.035 + hash(i) * 0.03}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#ffb040" transparent opacity={a * (1 - k)} fog={false} /></mesh>; })}</group>;
