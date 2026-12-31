// "The man who ran across the city" (Quran 36:20-27). Video time t (s) = VO time + 0.2. Messengers/prophets never shown (only the lit doorway); Allah only as a column of light.
// 2027-01-01 UPGRADES: footfall dust-trail particles (age-fading puffs along the runner's real path), chase/tracking cameras locked to the runner's speed, seeded 16-person crowd with per-person rage/relent animation + thrown stones.
import React from 'react';
import {Person, Pose, V, REST, walkPose, runPose, handsWorld} from './rig3d';
import {PAL, Box, Cyl} from './world';
import {LightCol} from './fishprops';
import {cam, orb, ShotDef, makeEngine} from './engine';
import {mk, Cottage, Street, Garden} from './props';
import {clamp, lerp, sstep, hash} from '../util';

const PI = Math.PI;
const RUN = mk('#e8b02a', '#fff3d6', 'cap', '#c48a5c');
const RUNW = mk('#fff3dc', '#ffd23f', 'cap', '#c48a5c');
const TUN = ['#c8402a', '#1f9a94', '#8a3a7a', '#3a56c8', '#4a8a3a', '#d8a02a', '#6a7a8a', '#c04aa8'];
const CROWD = [...Array(16)].map((_, i) => ({L: mk(TUN[i % 8], ['#ffd23f', '#fff3d6', '#e8c06a'][i % 3], (['turban', 'cap', 'kufiya', 'cap'] as const)[i % 4], ['#c48a5c', '#a8714c', '#b57d54', '#d79b6e'][i % 4]), x: ((i % 8) - 3.5) * 1.15 + (hash(i * 3) - 0.5) * 0.5, z: 6.2 + Math.floor(i / 8) * 1.5 + hash(i * 5) * 0.8}));
// runner path: runs from the far end of the street (z=45) toward the crowd (z≈9.5) between t=0.2 and 7.85
const RZ = (t: number) => t < 7.85 ? lerp(45, 10.5, clamp((t - 0.2) / 7.65)) : 10.5;
const RV = 4.5;
const RX = (t: number) => t < 7.85 ? 0.6 * Math.sin(t * 0.8) : 0;
const runner = (t: number, L = RUN, extra: Partial<Pose> = {}, z?: number, ry = PI) => <Person L={L} pose={runPose(t, t * 13.5, {vel: 5, ...extra})} pos={[RX(t), 0, z ?? RZ(t)]} ry={ry} seed={9} />;
// footfall dust: puffs left where the feet struck, drifting up and fading with age
const Trail: React.FC<{t: number; t0: number; t1: number}> = ({t, t0, t1}) => <group>{[...Array(26)].map((_, k) => { const age = k * 0.07 + ((t * 13.5 / PI) % 1) * 0.0; const ts = Math.min(t, t1) - age; if (ts < t0 || t > t1 + 1.2) return null;
  const x = RX(ts) + (hash(k * 3 + Math.floor(ts * 7)) - 0.5) * 0.5, z = RZ(ts) + 0.3 + age * 0.4; const a = clamp(1 - age / 1.8) * 0.5; const s = 0.18 + age * 0.55;
  return <mesh key={k} position={[x, 0.12 + age * 0.45, z]} scale={s}><icosahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#e6c898" transparent opacity={a} depthWrite={false} /></mesh>; })}</group>;
const Crowd: React.FC<{t: number; lt: number; mode: 'back' | 'angry' | 'listen' | 'relent' | 'close' | 'look-up'; face?: number; stones?: boolean; n?: number; z0?: number}> = ({t, lt, mode, face = PI, stones = true, n = 16, z0 = 0}) => <>{CROWD.slice(0, n).map((c, i) => {
  const ph = i * 1.7; const ang = Math.sin(t * 5 + ph);
  let pose: Pose; let hasStone = false; let pz = c.z + z0; let px = c.x;
  if (mode === 'angry') { pose = REST(t, {bob: 0.02 * Math.abs(ang), hR: [-0.3, 1.5 + 0.18 * ang, 0.12], hL: [0.3, 1.0 + 0.1 * Math.sin(t * 6 + ph), 0.2], head: -0.1, lean: 0.1}); hasStone = !!stones && i % 3 !== 2; }
  else if (mode === 'close') { const k = sstep(0, 3, lt); pz = c.z + z0 - 2.2 * k; px = c.x * (1 - 0.35 * k); pose = walkPose(t, t * 5 + ph, 0.3, {hR: [-0.3, 1.45 + 0.15 * ang, 0.15], hL: [0.3, 1.1, 0.2]}); hasStone = i % 2 === 0; }
  else if (mode === 'listen') pose = REST(t, {bob: Math.sin(t * 1.7 + ph) * 0.006, head: 0.12 * Math.sin(t * 0.9 + ph), hR: [-0.3, 0.85, 0.1], hL: [0.3, 0.85, 0.1]});
  else if (mode === 'relent') pose = REST(t, {head: 0.2, hL: [0.2, 0.75, 0.1], hR: [-0.2, 0.75, 0.1], lean: 0.05});
  else if (mode === 'look-up') pose = REST(t, {head: -0.5, hL: [0.2, 0.9, 0.2], hR: [-0.2, 0.9, 0.2], bob: Math.sin(t * 1.4 + ph) * 0.006});
  else pose = REST(t, {bob: Math.sin(t * 1.7 + ph) * 0.006, hR: [-0.3, 1.4 + 0.15 * ang, 0.1], hL: [0.3, 0.9, 0.2], head: 0.05 * ang});
  const ry = face + 0.25 * (hash(i * 7) - 0.5);
  const H = hasStone ? handsWorld(pose, [px, 0, pz], ry).R : null;
  return <group key={i}><Person L={c.L} pose={pose} pos={[px, 0, pz]} ry={ry} seed={i + 2} />{H && <mesh position={[H[0], H[1] + 0.03, H[2]]} scale={[0.07, 0.055, 0.065]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6a6a70" flatShading /></mesh>}</group>; })}</>;
const Door: React.FC<{t: number; a: number}> = ({t, a}) => <><Cottage t={t} open={1} /><LightCol p={[0, 0, 0.6]} r={0.9} h={14} a={0.12 * a} c="#fff0c0" t={t} /></>;
const stone = (t: number, lt: number, k: number, from: V, to: V) => { const u = clamp((lt - k) / 0.55); if (u <= 0 || u >= 1) return null; return <mesh key={k} position={[lerp(from[0], to[0], u), lerp(from[1], to[1], u) + 1.6 * Math.sin(u * PI), lerp(from[2], to[2], u)]} rotation={[t * 9, t * 7, 0]} scale={[0.09, 0.07, 0.08]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6a6a70" flatShading /></mesh>; };
const Street2: React.FC<{t: number}> = ({t}) => <><Street t={t} /></>;
export const FINAL = 62.9;
export const SHOTS: ShotDef[] = [
  // 1 runner charges the camera, dust kicked up (low angle)
  {a: 0, b: 1.6, pal: 'dusk', fog: [30, 160], cams: [cam([0.9, 0.55, 33], [0.5, 0.7, 31.5], [0, 1.0, 41], [0, 1.0, 38], 44)], R: (t) => <><Street2 t={t} />{runner(t)}<Trail t={t} t0={0.2} t1={7.85} /></>},
  // 2 side tracking at runner speed
  {a: 1.6, b: 3.4, pal: 'dusk', fog: [30, 160], cams: [cam([4.6, 1.3, RZ(1.6)], [4.6, 1.3, RZ(3.4)], [0, 1.1, RZ(1.6)], [0, 1.1, RZ(3.4)], 40, 1)], R: (t) => <><Street2 t={t} />{runner(t, RUN, {}, undefined, PI)}<Trail t={t} t0={0.2} t1={7.85} /></>},
  // 3 chase cam behind the runner
  {a: 3.4, b: 5.6, pal: 'dusk', fog: [30, 160], cams: [cam([0.2, 1.9, RZ(3.4) + 4.2], [0.2, 1.9, RZ(5.6) + 4.2], [0, 1.2, RZ(3.4) - 3], [0, 1.2, RZ(5.6) - 3], 46, 1)], R: (t) => <><Street2 t={t} />{runner(t)}<Trail t={t} t0={0.2} t1={7.85} /></>},
  // 4 crane: runner reaches the crowd's street
  {a: 5.6, b: 8.15, pal: 'dusk', cams: [cam([7, 6.5, 27], [4, 3.6, 17], [0, 1.4, 14], [0, 1.4, 10], 46)], R: (t) => <><Street2 t={t} /><Crowd t={t} lt={t - 5.6} mode="back" /><Trail t={t} t0={0.2} t1={7.85} />{runner(t)}</>},
  // 5 the lit doorway (messengers unseen), crowd backs
  {a: 8.15, b: 10.9, pal: 'dusk', cams: [cam([0.5, 2.3, 15], [-0.4, 2.0, 11.5], [0, 1.6, 1], [0, 1.6, 1], 44)], R: (t, lt) => <><Street2 t={t} /><Door t={t} a={sstep(0, 1, lt)} /><Crowd t={t} lt={lt} mode="angry" face={PI} /></>},
  // 6 angry fronts, stones in hands (camera on the porch side)
  {a: 10.9, b: 13.1, pal: 'dusk', cams: [cam([1.8, 1.4, 3.4], [-0.6, 1.5, 4.0], [0, 1.4, 7.0], [0, 1.4, 7.0], 44)], R: (t, lt) => <><Street2 t={t} /><Cottage t={t} open={1} /><Crowd t={t} lt={lt} mode="angry" face={0} /></>},
  // 7 stones fly at the doorway, low angle
  {a: 13.1, b: 15.4, pal: 'night', fog: [25, 150], fill: 0.7, cams: [orb([0, 1.6, 4.0], [0, 1.6, 3.6], 28, -22, 4, 12.5, 10, 46)], R: (t, lt) => <><Street2 t={t} /><Door t={t} a={1} /><Crowd t={t} lt={lt} mode="close" face={PI} />
    {[0, 0.35, 0.7, 1.05, 1.4].map((k, i) => stone(t, lt, k, [(i - 2) * 0.8, 1.5, 6.2], [(i - 2) * 0.3, 1.2, 0.6]))}</>},
  // 8 "So he ran in, and shouted": runner bursts through
  {a: 15.4, b: 17.25, pal: 'dusk', cams: [cam([-1.2, 0.9, 6.5], [0.4, 1.2, 8.0], [0, 1.2, 12.5], [0, 1.4, 11.2], 42)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} z0={0} />{runner(t, RUN, {hL: [0.3, 1.2 + 0.1 * Math.sin(t * 9), 0.1], hR: [-0.3, 1.5 + 0.1 * Math.sin(t * 9), 0.1], vel: 1, lean: 0.12}, lerp(15.5, 10.8, clamp((lt) / 1.6)), PI)}</>},
  // 9 first words: runner before the crowd, side two-shot
  {a: 17.25, b: 20.1, pal: 'dusk', cams: [orb([0, 1.3, 9.2], [0, 1.4, 9.2], 78, 105, 6, 8.5, 7.0, 40)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.45, 1.2 + 0.08 * Math.sin(t * 3), 0.25], hR: [-0.45, 1.25 + 0.08 * Math.sin(t * 3 + 1), 0.25], head: 0.05, lean: 0.08, bob: Math.sin(t * 2) * 0.01})} pos={[0, 0, 11.0]} ry={PI} seed={9} /></>},
  // 10 over the crowd's shoulder to the runner's pleading arms
  {a: 20.1, b: 23.17, pal: 'dusk', cams: [cam([1.2, 1.35, 8.6], [0.4, 1.5, 9.2], [0, 1.4, 11.0], [0, 1.5, 11.0], 38)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.2, 1.1, 0.35], hR: [-0.2, 1.1, 0.35], head: 0.0, lean: 0.12, bob: Math.sin(t * 2.4) * 0.012})} pos={[0, 0, 11.0]} ry={PI} seed={9} /></>},
  // 11 "worship the One who created me": hand to the sky, orbit
  {a: 23.17, b: 26.0, pal: 'dawn', cams: [orb([0, 1.5, 11.0], [0, 1.6, 11.0], 200, 135, 5, 5.2, 4.4, 42)], R: (t, lt) => <><Street2 t={t} /><LightCol p={[0, 0, 11]} r={1.6} h={22} a={0.1 * sstep(0, 1.4, lt)} c="#fff3c8" t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.25, 1.1, 0.2], hR: [-0.1, 1.95, 0.1], head: -0.4, lean: -0.05, bob: Math.sin(t * 2) * 0.01})} pos={[0, 0, 11.0]} ry={PI} seed={9} /></>},
  // 12 crowd wavers
  {a: 26.0, b: 28.76, pal: 'dawn', cams: [cam([-3.5, 1.7, 3.6], [3.5, 1.7, 3.8], [0, 1.3, 7.0], [0, 1.3, 7.0], 46)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode={lt > 1.4 ? 'relent' : 'listen'} face={0} /></>},
  // 13 "the Most Merciful wished me harm": wide push-in, dusk
  {a: 28.76, b: 31.9, pal: 'dusk', cams: [cam([-5, 2.6, 18], [-1.5, 1.8, 14.3], [0, 1.4, 10], [0, 1.4, 10], 46)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.4, 1.25, 0.25], hR: [-0.4, 1.25, 0.25], head: 0.0, lean: 0.05, bob: Math.sin(t * 2.2) * 0.01})} pos={[0, 0, 11.0]} ry={PI} seed={9} /></>},
  // 14 crowd faces: unsure, some drop stones
  {a: 31.9, b: 34.4, pal: 'dusk', cams: [cam([2.6, 1.5, 10.2], [-0.8, 1.55, 9.4], [0, 1.45, 6.0], [0, 1.4, 6.0], 42)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="angry" face={0} stones /></>},
  // 15 hand on heart: "I believe in your Lord"
  {a: 34.4, b: 36.9, pal: 'gold', cams: [cam([-0.9, 1.5, 7.6], [0.2, 1.5, 8.9], [0, 1.4, 11.0], [0, 1.4, 11.0], 36)], R: (t, lt) => <><Street2 t={t} /><LightCol p={[0, 0, 11]} r={1.4} h={20} a={0.1} c="#fff3c8" t={t} /><Crowd t={t} lt={lt} mode="listen" face={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.2, 0.85, 0.1], hR: [-0.1, 1.2, 0.2], head: -0.15, lean: 0.04, bob: Math.sin(t * 2) * 0.01})} pos={[0, 0, 11.0]} ry={PI} seed={9} /></>},
  // 16 "They did not listen": crowd closes in, wide high angle
  {a: 36.9, b: 39.3, pal: 'night', fog: [25, 150], fill: 0.6, cams: [cam([-7, 8, 21], [4, 6.5, 17.5], [0, 0.8, 10], [0, 0.8, 10], 46)], R: (t, lt) => <><Street2 t={t} /><Crowd t={t} lt={lt} mode="close" face={0} z0={0} />
    <Person L={RUN} pose={REST(t, {hL: [0.3, 1.0, 0.2], hR: [-0.3, 1.0, 0.2], head: 0.3, lean: 0.15, crouch: 0.1 * sstep(1, 2.4, lt)})} pos={[0, 0, 11.0]} ry={PI} seed={9} />
    {[0.5, 0.9, 1.3, 1.7].map((k, i) => stone(t, lt, k, [(i - 1.5) * 1.1, 1.6, 7.4], [0, 1.0, 10.8]))}</>},
  // 17 the empty street: dust settles, only the glowing doorway (nothing shown)
  {a: 39.3, b: 41.5, pal: 'night', fog: [25, 150], fill: 0.5, cams: [cam([2.4, 1.1, 14], [0.6, 1.3, 12.6], [0, 0.6, 10.5], [0, 0.6, 10.5], 40)], R: (t) => <><Street2 t={t} /><Cottage t={t} open={1} /></>},
  // 18 "Enter Paradise": light descends on the very spot
  {a: 41.5, b: 44.94, pal: 'gold', cams: [cam([-4, 1.4, 17], [-1.5, 3.8, 15], [0, 3.0, 10.5], [0, 8, 10.5], 50)], R: (t, lt) => <><Street2 t={t} /><LightCol p={[0, 0, 10.5]} r={1.5} h={30} a={0.4 * sstep(0, 1.2, lt)} c="#fff3c8" t={t} /></>},
  // 19 paradise garden reveal
  {a: 44.94, b: 47.52, pal: 'noon', cams: [cam([0, 9, 24], [0, 2.4, 15], [0, 2.4, 4], [0, 1.6, 4], 46)], R: (t) => <><Garden t={t} /></>},
  // 20 the man in white, standing in the garden, his wish
  {a: 47.52, b: 50.3, pal: 'noon', cams: [orb([0, 1.4, 6], [0, 1.5, 6], 160, 215, 8, 5.6, 4.6, 42)], R: (t, lt) => <><Garden t={t} light={1} />
    <Person L={RUNW} pose={REST(t, {hL: [0.3, 1.3, 0.2], hR: [-0.3, 1.3, 0.2], head: -0.15, bob: Math.sin(t * 1.6) * 0.01})} pos={[0, 0, 6]} ry={0.0} seed={9} /></>},
  // 21 the town below at dawn: the crowd under falling light (his wish for them)
  {a: 50.3, b: 52.79, pal: 'dawn', cams: [cam([-7, 4.5, 20], [6, 3.2, 16], [0, 1.2, 8], [0, 1.4, 8], 44)], R: (t, lt) => <><Street2 t={t} /><LightCol p={[0, 0, 8]} r={3.4} h={26} a={0.12} c="#fff3c8" t={t} /><Crowd t={t} lt={lt} mode="look-up" face={PI * 0.9} /></>},
  // 22 no anger: crowd, hands down, soft light close
  {a: 52.79, b: 55.5, pal: 'dawn', cams: [cam([2.4, 1.5, 10.8], [-1.6, 1.6, 10.2], [0, 1.45, 7.0], [0, 1.45, 7.0], 40)], R: (t, lt) => <><Street2 t={t} /><LightCol p={[0, 0, 8]} r={3.4} h={26} a={0.12} c="#fff3c8" t={t} /><Crowd t={t} lt={lt} mode="relent" face={0.2} /></>},
  // 23 high orbit over the garden
  {a: 55.5, b: 58.48, pal: 'gold', cams: [orb([0, 1.8, 6], [0, 2.0, 6], 150, 215, 14, 12, 9, 44)], R: (t) => <><Garden t={t} light={1} />
    <Person L={RUNW} pose={REST(t, {hL: [0.3, 1.3, 0.2], hR: [-0.3, 1.3, 0.2], head: -0.15, bob: Math.sin(t * 1.6) * 0.01})} pos={[0, 0, 6]} ry={0.0} seed={9} /></>},
  // 24 closing: source card over the wide garden
  {a: 58.48, b: FINAL, pal: 'gold', cams: [cam([-9, 4.5, 26], [7, 5.5, 20], [0, 2.4, 6], [0, 2.8, 6], 44), cam([7, 5.5, 20], [-6, 7.5, 18], [0, 2.8, 6], [0, 3.0, 6], 44)], R: (t) => <><Garden t={t} light={1} />
    <Person L={RUNW} pose={REST(t, {hL: [0.3, 1.3, 0.2], hR: [-0.3, 1.3, 0.2], head: -0.15, bob: Math.sin(t * 1.6) * 0.01})} pos={[0, 0, 6]} ry={0.0} seed={9} /></>},
];
const E = makeEngine(SHOTS, FINAL);
export const shotAt = E.shotAt, Scene3D = E.Scene3D, subCut = E.subCut, FINAL_T = E.FINAL_T;
