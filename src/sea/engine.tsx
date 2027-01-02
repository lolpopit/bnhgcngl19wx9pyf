// 2027-01-03 ENGINE UPGRADE: <PostFX/> = N8AO ambient occlusion (creases, feet, folds), per-shot depth of field locked to the shot's focus distance (wide shots = tilt-shift miniature), bloom on the lit highlights, ACES tone map + vignette; native 1080x1920 (was dpr 0.9); rim light per shot.
// 2026-12-31 shared shot engine (from 12-30 wall story.tsx): shots with camera paths/orbits, set palette, sub-cuts. Video time t (s) = VO time + 0.2.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree, useFrame} from '@react-three/fiber';
import {EffectComposer, RenderPass, EffectPass, BloomEffect, DepthOfFieldEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {V} from './rig3d';
import {PAL, Sky, Lights, Clouds} from './world';
import {clamp, lerp, easeIO} from '../util';

export type Cam = {p: [V, V]; l: [V, V]; fov?: number; k?: number; o?: {f: [V, V]; az: [number, number]; el: number; d: [number, number]}};
export type ShotDef = {a: number; b: number; pal: string; cams: Cam[]; R: (t: number, lt: number, u: number) => React.ReactNode; fog?: [number, number]; fill?: number};
export const lp = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const cam = (p0: V, p1: V, l0: V, l1: V, fov = 40, k = 1): Cam => ({p: [p0, p1], l: [l0, l1], fov, k});
export const orb = (f0: V, f1: V | null, az0: number, az1: number, el: number, d0: number, d1?: number, fov = 40): Cam => ({p: [f0, f0], l: [f0, f1 ?? f0], fov, o: {f: [f0, f1 ?? f0], az: [az0, az1], el, d: [d0, d1 ?? d0]}});
export const CAMPOS: [number, number, number] = [0, 0, 0];
export const FOCUS = {d: 8, aoOn: 1, dofK: 1};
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
  CAMPOS[0] = p[0]; CAMPOS[1] = p[1]; CAMPOS[2] = p[2];
  FOCUS.d = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
  camera.position.set(p[0] + n(1), p[1] + n(2), p[2] + n(3));
  (camera as THREE.PerspectiveCamera).fov = c.fov ?? 40; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.lookAt(l[0] + n(4), l[1] + n(5), l[2]);
  return null;
};

export const PostFX: React.FC = () => {
  const {gl, scene, camera} = useThree();
  const post = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const composer = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType, multisampling: 4});
    composer.setSize(1080, 1920, false);
    composer.addPass(new RenderPass(scene, cam));
    const ao = new N8AOPostPass(scene, cam, 1080, 1920);
    ao.configuration.aoRadius = 0.6; ao.configuration.distanceFalloff = 0.4; ao.configuration.intensity = 2.2; ao.configuration.color = new THREE.Color('#2a1420');
    ao.configuration.gammaCorrection = false; ao.setQualityMode('Medium');
    composer.addPass(ao);
    const dof = new DepthOfFieldEffect(cam, {worldFocusDistance: 6, worldFocusRange: 3, bokehScale: 2.2, resolutionScale: 0.75});
    composer.addPass(new EffectPass(cam, dof));
    const bloom = new BloomEffect({mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: 0.55, radius: 0.7});
    const tone = new ToneMappingEffect({mode: ToneMappingMode.ACES_FILMIC});
    const vig = new VignetteEffect({offset: 0.3, darkness: 0.45});
    composer.addPass(new EffectPass(cam, bloom, tone, vig));
    return {composer, ao, dof};
  }, [gl, scene]);
  useFrame(() => {
    const d = FOCUS.d; const wide = clamp((d - 8) / 14);
    const cc = post.dof.cocMaterial as any; cc.worldFocusDistance = d; cc.worldFocusRange = d < 3 ? d * 0.45 : d * (0.5 - 0.22 * wide);
    post.dof.bokehScale = (d < 3 ? 2.0 : 2.0 + 2.4 * wide) * FOCUS.dofK;
    post.ao.configuration.aoRadius = clamp(0.3 + d * 0.04, 0.35, 1.3);
    post.composer.render(1 / 30);
    (gl.getContext() as any).finish();
  }, 1);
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
      <directionalLight position={[-14, 7, -18]} intensity={0.55} color={p.key} />
      <PostFX />
      {S.R(t, lt, u)}
    </>;
  };
  const subCut = (t: number) => { const i = shotAt(t); const S = SHOTS[i]; const dur = S.b - S.a; const nc = S.cams.length; return {i, ci: Math.min(nc - 1, Math.floor(((t - S.a) / dur) * nc)), lt: t - S.a, sub: dur / nc}; };
  return {shotAt, Scene3D, subCut, FINAL_T: FINAL};
};
