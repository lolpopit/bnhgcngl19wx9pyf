// Low-poly golden-hour world: faceted animated sea, gradient sky dome + sun, harbour town, pier, ships, palms, gulls, clouds,
// log with hole/plug, coins, purse, tools, interior room with fire. All motion from t only (deterministic).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {M, V} from './rig3d';
import {clamp, hash, lerp} from '../util';

export type Pal = {top: string; mid: string; hor: string; sun: string; sunPos: V; sea: string; sea2: string; sand: string; amb: string; key: string; keyI: number; fog: string; ambI: number; stars?: number};
export const PAL: Record<string, Pal> = {
  gold: {top: '#1d3f6e', mid: '#ff8f4a', hor: '#ffd58a', sun: '#fff1b8', sunPos: [-60, 9, -120], sea: '#127a86', sea2: '#2fb4b0', sand: '#efb06a', amb: '#ffd2b0', key: '#ffb46a', keyI: 3.2, fog: '#ffb27a', ambI: 0.75},
  dusk: {top: '#2a1a5e', mid: '#d2407a', hor: '#ffa060', sun: '#ffd0a0', sunPos: [50, 5, -120], sea: '#2a3f86', sea2: '#7a4fb0', sand: '#f2c494', amb: '#e8b8d8', key: '#ffb08a', keyI: 2.6, fog: '#c0508a', ambI: 0.7},
  dawn: {top: '#3a6ab8', mid: '#ff9ab0', hor: '#ffe6b0', sun: '#fff6d8', sunPos: [70, 12, -120], sea: '#1a8fa0', sea2: '#6fd0c8', sand: '#f2c48a', amb: '#ffe0e0', key: '#ffd0a0', keyI: 3.0, fog: '#ffc0b8', ambI: 0.85},
  night: {top: '#050a26', mid: '#14286a', hor: '#3a5aa8', sun: '#f4f0dc', sunPos: [-40, 30, -120], sea: '#0e2a5a', sea2: '#2a5aa0', sand: '#6a6a8a', amb: '#6a80d0', key: '#a8c0ff', keyI: 1.6, fog: '#1a2a6a', ambI: 0.6, stars: 1},
  noon: {top: '#1a6fd0', mid: '#6cc0f0', hor: '#e8f6ff', sun: '#ffffff', sunPos: [40, 60, -60], sea: '#0f8fa8', sea2: '#40d0d0', sand: '#f0c890', amb: '#e8f0ff', key: '#fff0d8', keyI: 3.2, fog: '#c8e8f8', ambI: 0.9},
};

const skyMat = (p: Pal) => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {a: {value: new THREE.Color(p.top)}, b: {value: new THREE.Color(p.mid)}, c: {value: new THREE.Color(p.hor)}},
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vp; void main(){ float h = clamp(vp.y,0.0,1.0); vec3 col = mix(c, b, smoothstep(0.0,0.18,h)); col = mix(col, a, smoothstep(0.18,0.75,h)); gl_FragColor = vec4(col,1.0);} '});
const skyCache: Record<string, THREE.ShaderMaterial> = {};
export const Sky: React.FC<{p: Pal; name: string; t: number}> = ({p, name, t}) => {
  if (!skyCache[name]) skyCache[name] = skyMat(p);
  const stars = useMemo(() => { const g = new THREE.BufferGeometry(); const a: number[] = []; for (let i = 0; i < 500; i++) { const th = hash(i) * Math.PI * 2, ph = 0.08 + hash(i * 3.3) * 1.2; a.push(Math.cos(th) * Math.cos(ph) * 300, Math.sin(ph) * 300, Math.sin(th) * Math.cos(ph) * 300); } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; }, []);
  return <group>
    <mesh material={skyCache[name]}><sphereGeometry args={[400, 24, 16]} /></mesh>
    <mesh position={p.sunPos}><circleGeometry args={[p.stars ? 4 : 7, 20]} /><meshBasicMaterial color={p.sun} fog={false} /></mesh>
    <mesh position={[p.sunPos[0], p.sunPos[1], p.sunPos[2] + 1]}><circleGeometry args={[16, 20]} /><meshBasicMaterial color={p.sun} transparent opacity={0.22} fog={false} depthWrite={false} /></mesh>
    {p.stars && <points geometry={stars}><pointsMaterial color="#fff6dc" size={1.4} sizeAttenuation={false} transparent opacity={0.6 + 0.3 * Math.sin(t * 2)} fog={false} /></points>}
  </group>;
};

// faceted animated sea (non-indexed, recomputed normals each frame)
const seaGeo = (() => { const g = new THREE.PlaneGeometry(260, 260, 64, 64).toNonIndexed(); g.rotateX(-Math.PI / 2); return g; })();
const seaBase = Float32Array.from(seaGeo.attributes.position.array as Float32Array);
export const seaH = (x: number, z: number, t: number, amp = 1) => amp * (0.22 * Math.sin(x * 0.35 + t * 1.3) + 0.16 * Math.sin(z * 0.42 - t * 1.1 + x * 0.12) + 0.08 * Math.sin((x + z) * 0.9 + t * 2.1));
export const Sea: React.FC<{p: Pal; t: number; y?: number; amp?: number; cx?: number; cz?: number}> = ({p, t, y = 0, amp = 1, cx = 0, cz = 0}) => {
  const pos = seaGeo.attributes.position.array as Float32Array;
  for (let i = 0; i < pos.length; i += 3) { const x = seaBase[i] + cx, z = seaBase[i + 2] + cz; const d = Math.hypot(seaBase[i], seaBase[i + 2]); pos[i + 1] = seaH(x, z, t, amp) * clamp(1.4 - d / 120, 0.2, 1); }
  seaGeo.attributes.position.needsUpdate = true; seaGeo.computeVertexNormals();
  return <group position={[cx, y, cz]}>
    <mesh geometry={seaGeo} receiveShadow><meshStandardMaterial color={p.sea} flatShading roughness={0.35} metalness={0.15} emissive={p.sea2} emissiveIntensity={0.12} /></mesh>
  </group>;
};
export const Glints: React.FC<{p: Pal; t: number; n?: number; z0?: number}> = ({p, t, n = 60, z0 = -20}) => <group>{[...Array(n)].map((_, i) => {
  const x = (hash(i) - 0.5) * 60 + p.sunPos[0] * 0.15, z = z0 - hash(i * 7) * 70; const tw = Math.max(0, Math.sin(t * (2 + hash(i * 3) * 3) + i));
  return <mesh key={i} position={[x, 0.32, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.5 + hash(i * 5), 0.08, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial color={p.sun} transparent opacity={0.8 * tw} depthWrite={false} /></mesh>;
})}</group>;

export const Lights: React.FC<{p: Pal; target?: V; span?: number}> = ({p, target = [0, 0, 0], span = 14}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []); tgt.position.set(...target); tgt.updateMatrixWorld();
  const sp = p.sunPos; const d = Math.hypot(sp[0], sp[1], sp[2]); const lp: V = [target[0] + (sp[0] / d) * 40, Math.max(6, (sp[1] / d) * 40 + 8), target[2] + (sp[2] / d) * 40];
  return <>
    <hemisphereLight args={[p.amb, p.sand, p.ambI]} />
    <directionalLight position={lp} target={tgt} color={p.key} intensity={p.keyI} castShadow shadow-mapSize-width={1536} shadow-mapSize-height={1536} shadow-bias={-0.0006}
      shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-near={1} shadow-camera-far={120} />
    <primitive object={tgt} />
  </>;
};

// ---------- props ----------
const B = new THREE.BoxGeometry(1, 1, 1);
const C6 = new THREE.CylinderGeometry(1, 1, 1, 7);
const CONE = new THREE.ConeGeometry(1, 1, 6);
const ICO = new THREE.IcosahedronGeometry(1, 0);
export const Box: React.FC<{p: V; s: V; c: string; r?: V; em?: number}> = ({p, s, c, r = [0, 0, 0], em = 0}) => <mesh geometry={B} material={M(c, em)} position={p} scale={s} rotation={r} castShadow receiveShadow />;
export const Cyl: React.FC<{p: V; s: V; c: string; r?: V; em?: number}> = ({p, s, c, r = [0, 0, 0], em = 0}) => <mesh geometry={C6} material={M(c, em)} position={p} scale={s} rotation={r} castShadow receiveShadow />;

export const Palm: React.FC<{p: V; t: number; s?: number; seed?: number}> = ({p, t, s = 1, seed = 0}) => {
  const sw = Math.sin(t * 1.2 + seed) * 0.05;
  return <group position={p} scale={s}>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={C6} material={M(i % 2 ? '#8a5a3a' : '#7a4a30')} position={[sw * i * 0.6 + i * 0.06, 0.45 + i * 0.9, 0]} rotation={[0, 0, -0.06 - sw]} scale={[0.17 - i * 0.015, 0.92, 0.17 - i * 0.015]} castShadow />)}
    <group position={[0.3 + sw * 3, 4.6, 0]}>
      {[...Array(7)].map((_, i) => <group key={i} rotation={[0, (i / 7) * Math.PI * 2 + seed, 0]}><group rotation={[0, 0, 1.0 + Math.sin(t * 2.3 + i + seed) * 0.08]}>
        <mesh geometry={B} material={M(i % 2 ? '#2f8a4a' : '#3fa356')} position={[0, 1.0, 0]} scale={[0.08, 2.0, 0.42]} castShadow /></group></group>)}
    </group>
  </group>;
};
export const House: React.FC<{p: V; s?: V; c: string; roof?: 'dome' | 'flat'; rc?: string; ry?: number; win?: string; em?: number}> = ({p, s = [3, 2.6, 3], c, roof = 'flat', rc = '#f2e6cf', ry = 0, win = '#3a2a3a', em = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, s[1] / 2, 0]} s={s} c={c} />
    <Box p={[0, s[1] + 0.08, 0]} s={[s[0] + 0.2, 0.16, s[2] + 0.2]} c={rc} />
    {roof === 'dome' && <mesh geometry={ICO} material={M(rc)} position={[0, s[1] + 0.2, 0]} scale={[s[0] * 0.38, s[0] * 0.38, s[0] * 0.38]} castShadow />}
    {[-0.28, 0.28].map((x, i) => <group key={i}><Box p={[x * s[0], s[1] * 0.62, s[2] / 2 + 0.02]} s={[0.36, 0.55, 0.05]} c={win} em={em} /><Box p={[x * s[0], s[1] * 0.92, s[2] / 2 + 0.02]} s={[0.36, 0.12, 0.06]} c={rc} /></group>)}
    <Box p={[0, 0.65, s[2] / 2 + 0.03]} s={[0.6, 1.3, 0.05]} c={'#7a3f2a'} />
  </group>
);
export const Pier: React.FC<{z0: number; z1: number; x?: number; w?: number}> = ({z0, z1, x = 0, w = 2.2}) => {
  const n = Math.floor((z0 - z1) / 0.5);
  return <group position={[x, 0, 0]}>
    {[...Array(n)].map((_, i) => <Box key={i} p={[0, 0.62, z0 - i * 0.5 - 0.25]} s={[w, 0.1, 0.44]} c={i % 3 ? '#b07a4a' : '#9a6a40'} r={[0, (hash(i) - 0.5) * 0.04, 0]} />)}
    {[...Array(Math.floor(n / 4) + 1)].map((_, i) => [-1, 1].map((sd) => <Cyl key={i + '' + sd} p={[sd * (w / 2 - 0.05), 0.2, z0 - i * 2]} s={[0.12, 1.4, 0.12]} c={'#6a4228'} />))}
  </group>;
};
export const Ship: React.FC<{p: V; ry?: number; t: number; s?: number; sail?: string; hull?: string; billow?: number}> = ({p, ry = 0, t, s = 1, sail = '#fff2dc', hull = '#7a3f2a', billow = 1}) => {
  const roll = Math.sin(t * 1.1 + p[0]) * 0.05, pitch = Math.sin(t * 0.8 + p[2]) * 0.03, hv = Math.sin(t * 1.3 + p[0]) * 0.08;
  const bl = 1 + billow * 0.12 * Math.sin(t * 2.2 + p[2]);
  return <group position={[p[0], p[1] + hv, p[2]]} rotation={[pitch, ry, roll]} scale={s}>
    <mesh material={M(hull)} castShadow position={[0, 0.5, 0]} scale={[1.3, 0.8, 4.2]}><cylinderGeometry args={[1, 0.55, 1, 8, 1, false, 0, Math.PI * 2]} /></mesh>
    <Box p={[0, 0.95, 0]} s={[2.4, 0.12, 7.6]} c={'#c08a50'} />
    <Box p={[0, 1.35, -3.3]} s={[2.2, 0.7, 1.2]} c={'#a05a30'} />
    <Cyl p={[0, 3.6, 0.3]} s={[0.1, 5.4, 0.1]} c={'#5a3a22'} />
    <Box p={[0, 5.6, 0.3]} s={[3.6, 0.1, 0.1]} c={'#5a3a22'} r={[0, 0, 0.06]} />
    <mesh material={M(sail)} position={[0, 3.8, 0.3 + 0.35 * bl]} scale={[3.3, 3.4, 0.9 * bl]} castShadow><sphereGeometry args={[0.5, 6, 4, 0, Math.PI, 0, Math.PI]} /></mesh>
    <mesh material={M('#ff7a3d')} position={[0, 6.6, 0.3]} rotation={[0, Math.sin(t * 4) * 0.4, 0]} scale={[0.6, 0.35, 0.05]}><boxGeometry args={[1, 1, 1]} /></mesh>
  </group>;
};
export const Gulls: React.FC<{t: number; n?: number; c?: V; r?: number; h?: number}> = ({t, n = 7, c = [0, 8, -10], r = 8, h = 2}) => <group>{[...Array(n)].map((_, i) => {
  const a = t * (0.25 + hash(i) * 0.2) + i * 2.1; const x = c[0] + Math.cos(a) * r * (0.6 + hash(i * 3)), z = c[2] + Math.sin(a) * r * 0.6, y = c[1] + Math.sin(a * 1.7 + i) * h * 0.4 + hash(i * 5) * h;
  const fl = Math.sin(t * 9 + i * 1.3) * 0.6;
  return <group key={i} position={[x, y, z]} rotation={[0, -a, 0]}>
    <mesh material={M('#fffaf0')} rotation={[0, 0, fl]} position={[0.22, 0, 0]} scale={[0.45, 0.03, 0.14]}><boxGeometry args={[1, 1, 1]} /></mesh>
    <mesh material={M('#fffaf0')} rotation={[0, 0, -fl]} position={[-0.22, 0, 0]} scale={[0.45, 0.03, 0.14]}><boxGeometry args={[1, 1, 1]} /></mesh>
    <mesh material={M('#f2e8dc')} scale={[0.08, 0.07, 0.25]}><boxGeometry args={[1, 1, 1]} /></mesh>
  </group>;
})}</group>;
export const Clouds: React.FC<{t: number; p: Pal; n?: number; y?: number; z?: number}> = ({t, p, n = 7, y = 40, z = -150}) => <group>{[...Array(n)].map((_, i) => {
  const x = ((hash(i) * 400 + t * (1.5 + hash(i * 2) * 1.5)) % 400) - 200; const yy = y + hash(i * 3) * 30; const s = 6 + hash(i * 4) * 8;
  const col = new THREE.Color(p.hor).lerp(new THREE.Color(p.mid), 0.35).getStyle();
  return <group key={i} position={[x, yy, z - hash(i * 9) * 60]} scale={s}>
    {[[-1, 0, 0, 0.9], [0, 0.35, 0, 1.2], [1.1, 0, 0, 0.85], [0.4, -0.2, 0.3, 0.8]].map(([a, b, c2, r], k) => <mesh key={k} geometry={ICO} position={[a, b, c2]} scale={r}><meshBasicMaterial color={col} fog={false} /></mesh>)}
  </group>;
})}</group>;

// log with hollow + plug; coins visible through 'xray' glow
export const Log: React.FC<{p: V; r?: V; open?: number; plug?: number; glow?: number; split?: number; s?: number}> = ({p, r = [0, 0, 0], open = 0, plug = 1, glow = 0, split = 0, s = 1}) => (
  <group position={p} rotation={r} scale={s}>
    {[-1, 1].map((sd) => <group key={sd} position={[0, 0, sd * split * 0.25]} rotation={[sd * split * 0.25, 0, 0]}>
      <mesh material={M('#8a5a34')} position={[0, 0, sd * 0.38]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.76, 0.2]} castShadow><cylinderGeometry args={[1, 1, 1, 8]} /></mesh>
      <mesh material={M('#e2b277')} position={[0, 0, sd * 0.765]} rotation={[Math.PI / 2, 0, 0]} scale={[0.17, 0.01, 0.17]}><cylinderGeometry args={[1, 1, 1, 8]} /></mesh>
      {[0.2, 0.55].map((zz, k) => <mesh key={k} material={M('#6a4024')} position={[0, 0, sd * zz]} rotation={[Math.PI / 2, 0, 0]} scale={[0.205, 0.03, 0.205]}><cylinderGeometry args={[1, 1, 1, 8]} /></mesh>)}
    </group>)}
    {open > 0 && <mesh material={M('#3a2214')} position={[0, 0.19, 0]} scale={[0.09 * open, 0.03, 0.22 * open]}><boxGeometry args={[1, 1, 1]} /></mesh>}
    {plug > 0 && open > 0 && <mesh material={M('#c08a52')} position={[0, 0.2 + (1 - plug) * 0.5, 0]} scale={[0.09, 0.05, 0.22]}><boxGeometry args={[1, 1, 1]} /></mesh>}
    {glow > 0 && <mesh position={[0, 0, 0]} scale={[0.32, 0.32, 0.6]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#ffd76a" transparent opacity={0.35 * glow} depthWrite={false} /></mesh>}
    {glow > 0 && <pointLight color="#ffc64a" intensity={6 * glow} distance={4} />}
  </group>
);
const COIN = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 8);
const GOLD = new THREE.MeshStandardMaterial({color: '#ffc63a', metalness: 0.7, roughness: 0.25, flatShading: true, emissive: new THREE.Color('#ff9a1a'), emissiveIntensity: 0.35});
export const Coins: React.FC<{pts: V[]; rs?: V[]}> = ({pts, rs}) => <group>{pts.map((q, i) => <mesh key={i} geometry={COIN} material={GOLD} position={q} rotation={rs ? rs[i] : [hash(i) * 3, hash(i * 2) * 3, 0]} castShadow />)}</group>;
export const Purse: React.FC<{p: V; s?: number; c?: string}> = ({p, s = 1, c = '#8a3a2a'}) => <group position={p} scale={s}>
  <mesh material={M(c)} scale={[0.16, 0.15, 0.13]} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>
  <mesh material={M('#ffc63a', 0.2)} position={[0, 0.14, 0]} scale={[0.07, 0.04, 0.07]}><torusGeometry args={[1, 0.4, 4, 8]} /></mesh>
  <mesh material={M(c)} position={[0, 0.2, 0]} scale={[0.06, 0.07, 0.06]}><coneGeometry args={[1, 1, 6]} /></mesh>
</group>;
export const Letter: React.FC<{p: V; r?: V; open?: number}> = ({p, r = [0, 0, 0], open = 0}) => <group position={p} rotation={r}>
  <mesh material={M('#fff3d6', 0.15)} scale={[0.04 + 0.26 * open, 0.008, 0.18]} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
  {open > 0.5 && [0, 1, 2, 3].map((i) => <mesh key={i} material={M('#6a3a2a')} position={[0, 0.006, -0.06 + i * 0.04]} scale={[0.2 * open, 0.002, 0.008]}><boxGeometry args={[1, 1, 1]} /></mesh>)}
  {[-1, 1].map((sd) => <mesh key={sd} material={M('#efdcb4')} position={[sd * (0.02 + 0.13 * open), 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.025, 0.19, 0.025]}><cylinderGeometry args={[1, 1, 1, 6]} /></mesh>)}
</group>;
export const Mallet: React.FC<{p: V; r: V}> = ({p, r}) => <group position={p} rotation={r}><Cyl p={[0, 0.15, 0]} s={[0.02, 0.3, 0.02]} c="#7a4a2a" /><Box p={[0, 0.32, 0]} s={[0.16, 0.08, 0.08]} c="#9a6a3a" /></group>;
export const Chisel: React.FC<{p: V; r: V}> = ({p, r}) => <group position={p} rotation={r}><Cyl p={[0, 0.06, 0]} s={[0.02, 0.12, 0.02]} c="#7a4a2a" /><Box p={[0, -0.04, 0]} s={[0.03, 0.1, 0.01]} c="#b8c0c8" /></group>;
export const Saw: React.FC<{p: V; r: V}> = ({p, r}) => <group position={p} rotation={r}><Box p={[0, 0, 0.3]} s={[0.012, 0.12, 0.62]} c="#c8d0d8" /><Box p={[0, 0.04, -0.05]} s={[0.04, 0.14, 0.12]} c="#8a4a2a" /></group>;
export const Crate: React.FC<{p: V; s?: number; ry?: number}> = ({p, s = 0.5, ry = 0}) => <group position={p} rotation={[0, ry, 0]}><Box p={[0, s / 2, 0]} s={[s, s, s]} c="#b4834e" /><Box p={[0, s / 2, s / 2 + 0.005]} s={[s * 0.9, 0.05, 0.01]} c="#7a5030" /></group>;
export const Splash: React.FC<{p: V; k: number}> = ({p, k}) => k <= 0 || k >= 1 ? null : <group position={p}>{[...Array(14)].map((_, i) => {
  const a = (i / 14) * Math.PI * 2; const r = 0.3 + k * 1.6 * (0.6 + hash(i) * 0.6); const y = Math.sin(k * Math.PI) * (1.2 + hash(i * 3) * 1.3);
  return <mesh key={i} geometry={ICO} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={0.09 * (1 - k) + 0.03}><meshStandardMaterial color="#eafcff" flatShading emissive="#bff" emissiveIntensity={0.3} /></mesh>;
})}<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]} scale={0.5 + k * 3}><ringGeometry args={[0.8, 1, 16]} /><meshBasicMaterial color="#e8ffff" transparent opacity={1 - k} /></mesh></group>;
export const Dust: React.FC<{t: number; c?: V; n?: number; col?: string; spread?: number}> = ({t, c = [0, 1.5, 0], n = 40, col = '#fff0c8', spread = 6}) => <group>{[...Array(n)].map((_, i) => {
  const x = c[0] + (hash(i) - 0.5) * spread + Math.sin(t * 0.3 + i) * 0.4, y = c[1] + ((hash(i * 2) * 3 + t * 0.15 * (0.5 + hash(i * 3))) % 3) - 1, z = c[2] + (hash(i * 4) - 0.5) * spread;
  return <mesh key={i} position={[x, y, z]} scale={0.02 + hash(i * 6) * 0.025}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color={col} transparent opacity={0.6} /></mesh>;
})}</group>;
// interior: room with window shaft + hearth fire
export const Room: React.FC<{t: number}> = ({t}) => {
  const fl = 0.8 + 0.2 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29);
  return <group>
    <Box p={[0, -0.05, 0]} s={[12, 0.1, 12]} c="#a8683e" />
    <Box p={[0, 2.5, -4]} s={[12, 5, 0.2]} c="#e08a52" />
    <Box p={[-4.5, 2.5, 0]} s={[0.2, 5, 12]} c="#d27a46" />
    <Box p={[4.5, 2.5, 0]} s={[0.2, 5, 12]} c="#d27a46" />
    <Box p={[1.6, 2.6, -3.88]} s={[1.3, 1.6, 0.05]} c="#ffe0a0" em={1.2} />
    {[...Array(6)].map((_, i) => <Box key={i} p={[-4 + i * 1.6, 4.8, 0]} s={[0.25, 0.25, 12]} c="#6a3a22" />)}
    {/* hearth */}
    <Box p={[-3.0, 0.5, -3.6]} s={[1.6, 1.0, 0.6]} c="#8a5a4a" />
    <Box p={[-3.0, 1.1, -3.6]} s={[1.8, 0.2, 0.8]} c="#6a4030" />
    {[0, 1, 2].map((i) => <mesh key={i} position={[-3.0 + (i - 1) * 0.2, 0.55 + 0.1 * Math.sin(t * 9 + i), -3.3]} scale={[0.14, 0.35 * fl + i * 0.05, 0.14]}><coneGeometry args={[1, 1, 5]} /><meshBasicMaterial color={i === 1 ? '#ffe07a' : '#ff8a2a'} /></mesh>)}
    <pointLight position={[-3, 1.0, -2.9]} color="#ff9a4a" intensity={9 * fl} distance={9} />
    {/* window light shaft */}
    <mesh position={[0.8, 1.6, -1.6]} rotation={[0.55, 0, 0.25]} scale={[1.2, 5, 0.6]}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#ffe6b0" transparent opacity={0.1} depthWrite={false} /></mesh>
    {/* shelves + jars */}
    <Box p={[3.4, 2.2, -3.7]} s={[1.6, 0.08, 0.4]} c="#6a3a22" />
    {[0, 1, 2].map((i) => <Cyl key={i} p={[2.9 + i * 0.5, 2.45, -3.7]} s={[0.13, 0.4, 0.13]} c={['#2f8a8a', '#c05a3a', '#e8c06a'][i]} />)}
    {/* trestle table */}
    <Box p={[0, 0.85, 0]} s={[2.2, 0.1, 0.9]} c="#8a5a34" />
    {[-0.9, 0.9].map((x) => <Box key={x} p={[x, 0.42, 0]} s={[0.1, 0.85, 0.8]} c="#6a4024" />)}
  </group>;
};
