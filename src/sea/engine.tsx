// 2026-12-31 shared shot engine (from 12-30 wall story.tsx): shots with camera paths/orbits, set palette, sub-cuts. Video time t (s) = VO time + 0.2.
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {V} from './rig3d';
import {PAL, Sky, Lights, Clouds} from './world';
import {clamp, lerp, easeIO} from '../util';

export type Cam = {p: [V, V]; l: [V, V]; fov?: number; k?: number; o?: {f: [V, V]; az: [number, number]; el: number; d: [number, number]}};
export type ShotDef = {a: number; b: number; pal: string; cams: Cam[]; R: (t: number, lt: number, u: number) => React.ReactNode; fog?: [number, number]; fill?: number};
export const lp = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const cam = (p0: V, p1: V, l0: V, l1: V, fov = 40, k = 1): Cam => ({p: [p0, p1], l: [l0, l1], fov, k});
export const orb = (f0: V, f1: V | null, az0: number, az1: number, el: number, d0: number, d1?: number, fov = 40): Cam => ({p: [f0, f0], l: [f0, f1 ?? f0], fov, o: {f: [f0, f1 ?? f0], az: [az0, az1], el, d: [d0, d1 ?? d0]}});
const World: React.FC<{pal: string; t: number; fog?: [number, number]}> = ({pal, t, fog}) => { const p = PAL[pal];
  return <><Sky p={p} name={pal} t={t} /><fog attach="fog" args={[p.fog, fog ? fog[0] : 55, fog ? fog[1] : 300]} /><Clouds t={t} p={p} y={50} z={-120} /></>; };
const CamRig: React.FC<{c: Cam; u: number; t: number}> = ({c, u, t}) => {
  const {camera} = useThree();
  const e = u * 0.4 + easeIO(u) * 0.6;
  let p = lp(c.p[0], c.p[1], e); const l = lp(c.l[0], c.l[1], e);
  if (c.o) { const f = lp(c.o.f[0], c.o.f[1], e); const az = (lerp(c.o.az[0], c.o.az[1], e) * Math.PI) / 180, el = (c.o.el * Math.PI) / 180, d0 = lerp(c.o.d[0], c.o.d[1], e); const d = d0;
    p = [f[0] + d * Math.sin(az) * Math.cos(el), f[1] + d * Math.sin(el), f[2] + d * Math.cos(az) * Math.cos(el)]; l[0] = f[0]; l[1] = f[1]; l[2] = f[2]; }
  const drop = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) * Math.tan(((c.fov ?? 40) * Math.PI) / 360) * 0.2; l[1] -= drop;
  const n = (s: number) => Math.sin(t * 1.3 + s) * 0.015 + Math.sin(t * 2.7 + s * 2) * 0.008;
  camera.position.set(p[0] + n(1), p[1] + n(2), p[2] + n(3));
  (camera as THREE.PerspectiveCamera).fov = c.fov ?? 40; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.lookAt(l[0] + n(4), l[1] + n(5), l[2]);
  return null;
};
export const makeEngine = (SHOTS: ShotDef[], FINAL: number, fillDefault = 1.5) => {
  const shotAt = (t: number) => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].a) i++; return i; };
  const Scene3D: React.FC<{t: number}> = ({t}) => {
    const i = shotAt(t); const S = SHOTS[i]; const dur = S.b - S.a; const lt = t - S.a;
    const nc = S.cams.length; const ci = Math.min(nc - 1, Math.floor((lt / dur) * nc)); const u = clamp((lt - (ci * dur) / nc) / (dur / nc));
    const p = PAL[S.pal]; const c = S.cams[ci];
    return <>
      <CamRig c={c} u={u} t={t} />
      <World pal={S.pal} t={t} fog={S.fog} />
      <Lights p={p} target={[0, 1.5, 2]} span={15} />
      <directionalLight position={[0, 14, 40]} intensity={S.fill ?? fillDefault} color="#ffe9d2" />
      <hemisphereLight args={['#ffe6c8', '#8a6a50', 0.55]} />
      {S.R(t, lt, u)}
    </>;
  };
  const subCut = (t: number) => { const i = shotAt(t); const S = SHOTS[i]; const dur = S.b - S.a; const nc = S.cams.length; return {i, ci: Math.min(nc - 1, Math.floor(((t - S.a) / dur) * nc)), lt: t - S.a, sub: dur / nc}; };
  return {shotAt, Scene3D, subCut, FINAL_T: FINAL};
};
