// "She searched a crowd of prisoners for one baby" (Sahih al-Bukhari 5999). Video time t (s) = VO time + 0.2. The Prophet is never shown or voiced by a character: his place is a glowing tent; Allah = light column only. No faces.
// 2027-01-03 ENGINE UPGRADES (engine.tsx/rig3d.tsx): N8AO ambient occlusion + per-shot depth of field + bloom + ACES + vignette (PostFX), native 1080x1920, soft radial contact shadows, rim light.
// New set/props (camp.tsx): tents, live brazier flames, swaddled bundle, seeded crowd sit/stand/look-up.
import React from 'react';
import * as THREE from 'three';
import {Person, Pose, V, REST, walkPose, handsWorld, toWorld, Ball} from './rig3d';
import {Box, Dust} from './world';
import {LightCol} from './fishprops';
import {cam, orb, ShotDef, makeEngine} from './engine';
import {mk, Cottage, Street} from './props';
import {Plain, Tent, Fire, Bundle, Mat, Crowd, KID} from './camp';
import {clamp, lerp, sstep, hash} from '../util';

const PI = Math.PI;
const MOM = mk('#b8392a', '#ffd23f', 'veil', '#c48a5c', {long: true, wrap: '#f2e6d0'});
const ELDER = mk('#4a6a8a', '#d8c8a0', 'veil', '#a8714c', {long: true, wrap: '#d8d0c0'});
const MEN = ['#3a56c8', '#4a8a3a', '#8a3a7a', '#c8702a', '#1f7a7a', '#7a5a3a', '#6a6a9a'].map((c, i) => mk(c, ['#ffd23f', '#fff3d6'][i % 2], (['turban', 'kufiya', 'cap'] as const)[i % 3], ['#c48a5c', '#a8714c', '#d79b6e'][i % 3]));
const TRAVELER = mk('#5a6a8a', '#d8c8a0', 'turban', '#c48a5c');
const KIDS = ['#3a56c8', '#c8402a', '#2f9a6a', '#d8a02a'];
const HOLD = {hL: [0.17, 1.04, 0.27] as V, hR: [-0.17, 1.04, 0.27] as V};
const Shafts: React.FC<{p: V; ry?: number; len?: number; w?: number; a?: number; t: number; n?: number}> = ({p, ry = 0, len = 5, w = 1.2, a = 0.16, t, n = 4}) => <group position={p} rotation={[0, ry, 0]}>
  {[...Array(n)].map((_, i) => <mesh key={i} position={[(i - (n - 1) / 2) * w * 0.35, -len * 0.3, len * 0.42]} rotation={[0.85, 0, (i - (n - 1) / 2) * 0.06]}><planeGeometry args={[w * (0.5 + 0.2 * hash(i)), len * 1.1]} /><meshBasicMaterial color="#fff0c0" transparent opacity={a * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 1.9))} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} /></mesh>)}
  {[...Array(30)].map((_, i) => { const k = (t * 0.12 + hash(i)) % 1; return <mesh key={'m' + i} position={[(hash(i * 3) - 0.5) * w * 1.3, -k * len * 0.6, k * len * 0.9]} scale={0.016 + hash(i * 5) * 0.018}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fff6d0" transparent opacity={0.9 * Math.sin(k * PI)} fog={false} /></mesh>; })}
</group>;
// mother: pose + optional held swaddle that follows her real hands
const mom = (t: number, pos: V, ry: number, pose: Partial<Pose> = {}, bundle?: string, walk?: Pose) => {
  const P = walk ? {...walk, ...pose} : REST(t, {bob: Math.sin(t * 1.9) * 0.01, ...pose}); const H = handsWorld(P, pos, ry);
  return <><Person L={MOM} pose={P} pos={pos} ry={ry} seed={2} />{bundle && <Bundle p={[(H.L[0] + H.R[0]) / 2, (H.L[1] + H.R[1]) / 2 + 0.05, (H.L[2] + H.R[2]) / 2]} ry={ry + PI / 2} c={bundle} r={[0.3, 0, 0]} s={1.15} />}</>; };
const E_ = makeEngine; void E_;
export const FINAL = 59.2;
const SHOTS_: ShotDef[] = [
  // 1 she presses a baby to her heart (close, push-in)
  {a: 0, b: 1.9, pal: 'gold', fill: 2.2, cams: [cam([0.5, 1.5, 8.8], [0.15, 1.4, 7.6], [0, 1.1, 4.3], [0, 1.15, 4.3], 34)], R: (t) => <><Plain t={t} /><Crowd t={t} c={[0, 4]} n={12} r0={3} r1={7} seed={2} />{mom(t, [0, 0, 4.3], 0, {...HOLD, head: 0.35, lean: 0.05}, KIDS[0])}</>},
  // 2 second baby from a mat on the ground
  {a: 1.9, b: 3.5, pal: 'gold', fill: 2.2, cams: [cam([-0.6, 0.9, 5.2], [-1.4, 1.05, 4.5], [-3, 0.85, 2.2], [-3, 0.95, 2.1], 38)], R: (t, lt) => { const k = sstep(0.1, 1.1, lt); const P = REST(t, {crouch: 0.75 * (1 - k), lean: 0.12, head: 0.4, ...HOLD, hL: [0.17, lerp(0.55, 1.04, k), 0.27], hR: [-0.17, lerp(0.55, 1.04, k), 0.27]}); const H = handsWorld(P, [-3, 0, 2.2], 0.3);
    return <><Plain t={t} /><Crowd t={t} c={[-1, 3]} n={12} r0={3.2} r1={7} seed={5} /><Mat p={[-2.95, 0, 2.7]} /><Person L={MOM} pose={P} pos={[-3, 0, 2.2]} ry={0.3} seed={2} />
      <Bundle p={k < 1 ? [lerp(-2.95, (H.L[0] + H.R[0]) / 2, k), lerp(0.08, (H.L[1] + H.R[1]) / 2 + 0.05, k), lerp(2.7, (H.L[2] + H.R[2]) / 2, k)] : [(H.L[0] + H.R[0]) / 2, (H.L[1] + H.R[1]) / 2 + 0.05, (H.L[2] + H.R[2]) / 2]} ry={0.3 + PI / 2} c={KIDS[1]} s={1.15} /></>; }},
  // 3 a third one, she hurries on (side track)
  {a: 3.5, b: 5.1, pal: 'gold', fill: 2.2, cams: [cam([4.2, 1.4, 3.4], [3.6, 1.35, 2.5], [0, 1.1, 1.4], [-0.6, 1.1, 1.3], 40)], R: (t, lt) => { const x = lerp(1.2, -1.6, lt / 1.6); return <><Plain t={t} /><Crowd t={t} c={[0, 3]} n={12} r0={3.4} r1={7} seed={8} />{mom(t, [x, 0, 1.4], -PI / 2, {...HOLD, head: 0.4}, KIDS[2], walkPose(t, t * 8, 0.55, {...HOLD}))}</>; }},
  // 4 crane up: she sets the child down and straightens, scanning: one mother, a huge crowd
  {a: 5.1, b: 7.2, pal: 'gold', fill: 2.2, cams: [cam([3, 1.2, 7], [5.5, 8, 17], [0, 1.2, 4], [0, 1.2, 1], 42)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 3]} n={18} r0={3} r1={9} seed={11} />{mom(t, [0, 0, 4.4], 0, {head: 0.55 * Math.sin(lt * 2.2), hL: [0.3, 0.8, 0.05], hR: [-0.3, 0.8, 0.05]})}<Mat p={[0.9, 0, 4.5]} c="#3a56c8" /></>},
  // 5 prisoners arrive: column of walkers passes the glowing tent
  {a: 7.2, b: 9.9, pal: 'gold', fill: 2.0, cams: [cam([-8, 1.7, 13], [-1, 1.7, 13.5], [3, 1.4, 4], [3, 1.5, 4], 44)], R: (t) => <><Plain t={t} tents={false} /><Tent p={[0, 0, -3]} s={1.7} c="#f2e6c8" glow={1} t={t} /><Tent p={[-8, 0, -3]} s={1.1} /><Tent p={[8, 0, -4]} s={1.2} c="#d9bd8a" />
    {[...Array(10)].map((_, i) => { const x = ((((t * 1.15 + i * 1.6) % 17) + 17) % 17) - 9; const kid = i % 4 === 3; return <Person key={i} L={kid ? KID(i) : MEN[i % 7]} pose={walkPose(t, t * 5 + i, kid ? 0.3 : 0.4, {head: 0.35, lean: 0.14, hL: [0.27, 0.8, 0.0], hR: [-0.27, 0.8, 0.0]})} pos={[x, 0, 4 + (i % 3) * 0.9 + hash(i) * 0.4]} ry={PI / 2} seed={i + 1} />; })}<Dust t={t} c={[0, 1, 5]} n={30} spread={16} col="#f2d6a0" /></>},
  // 6 among them, one mother: orbit in the crowd
  {a: 9.9, b: 11.1, pal: 'gold', fill: 2.2, cams: [orb([0, 1.4, 5], null, 24, -10, 5, 5.2, 3.8, 38)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 5]} n={14} r0={2.2} r1={6} mode="stand" seed={3} />{mom(t, [0, 0, 5], 0.2, {head: 0.6 * Math.sin(lt * 3), hL: [0.3, 0.85, 0.1], hR: [-0.3, 0.85, 0.1]})}</>},
  // 7 who lost her son: empty hands, an empty blanket on the ground
  {a: 11.1, b: 14.1, pal: 'gold', fill: 2.2, cams: [cam([0.1, 1.3, 9.4], [0.0, 1.3, 8.2], [0, 1.0, 5], [0, 1.0, 5], 34), cam([-1.6, 0.6, 6.5], [-1.2, 0.8, 5.8], [0, 0.35, 5.3], [0, 0.4, 5.3], 36)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 5]} n={12} r0={3} r1={7} mode="stand" seed={3} />
    {mom(t, [0, 0, 5], 0, {head: 0.55, lean: 0.05, hL: [0.12, 1.0 - 0.05 * Math.sin(t * 2), 0.32], hR: [-0.12, 1.0 - 0.05 * Math.sin(t * 2), 0.32]})}<Mat p={[0.35, 0, 5.3]} c="#c8402a" ry={0.3} /><Dust t={t} c={[0, 1.2, 5]} n={26} spread={4} /></>},
  // 8 she searches in a panic (chase cam through the seated crowd)
  {a: 14.1, b: 16.8, pal: 'gold', fill: 2.0, cams: [cam([2.6, 1.7, 9], [1.2, 1.5, 5.2], [0, 1.2, 4.5], [-2.2, 1.1, 1.5], 44)], R: (t, lt) => { const u = lt / 2.7; const x = lerp(0, -2.4, u), z = lerp(5, 1.4, u); return <><Plain t={t} /><Crowd t={t} c={[0, 3]} n={16} r0={2.5} r1={7} mode="sit" seed={13} />{mom(t, [x, 0, z], -PI / 2 + 0.5 - 0.5 * u - 0.3, {head: 0.7 * Math.sin(t * 4.5), hL: [0.4, 0.95, 0.1], hR: [-0.4, 0.95, 0.1]}, undefined, walkPose(t, t * 9, 0.72, {lean: 0.16, head: 0.7 * Math.sin(t * 4.5)}))}</>; }},
  // 9 she finds a lost infant on a mat
  {a: 16.8, b: 18.8, pal: 'gold', fill: 2.2, cams: [cam([2.3, 1.1, 5.0], [1.7, 1.0, 4.2], [-0.2, 0.55, 0.6], [-0.2, 0.55, 0.5], 40)], R: (t, lt) => { const k = sstep(0.2, 1.5, lt); return <><Plain t={t} /><Crowd t={t} c={[0, 2]} n={12} r0={3} r1={7} mode="sit" seed={21} /><Mat p={[-0.2, 0, 0.5]} c="#2f9a6a" /><Bundle p={[-0.2, 0.09, 0.5]} ry={0.4} c={KIDS[3]} r={[0, 0, Math.sin(t * 9) * 0.06]} s={1.15} />
    <Person L={MOM} pose={REST(t, {crouch: 0.3 + 0.5 * k, lean: 0.25 * k, head: 0.5, hL: [0.16, lerp(0.9, 0.5, k), 0.3], hR: [-0.16, lerp(0.9, 0.5, k), 0.3]})} pos={[0.2, 0, lerp(2.6, 1.6, k)]} ry={PI + 0.4} seed={2} /></>; }},
  // 10 she swept him up and held him close (orbit)
  {a: 18.8, b: 21.3, pal: 'gold', fill: 2.2, cams: [orb([0, 1.0, 0.6], null, 70, -25, 8, 5.6, 4.2, 38)], R: (t, lt) => { const k = sstep(0.2, 1.1, lt); const P = REST(t, {crouch: 0.8 * (1 - k), lean: 0.2 * (1 - k), head: 0.4, hL: [0.16, lerp(0.42, 1.04, k), 0.27], hR: [-0.16, lerp(0.42, 1.04, k), 0.27]}); const H = handsWorld(P, [0, 0, 0.6], 0);
    return <><Plain t={t} /><Crowd t={t} c={[0, 2]} n={12} r0={3} r1={7} mode="sit" seed={21} /><Mat p={[0.3, 0, 0.9]} c="#2f9a6a" /><Person L={MOM} pose={P} pos={[0, 0, 0.6]} ry={0} seed={2} /><Bundle p={[(H.L[0] + H.R[0]) / 2, (H.L[1] + H.R[1]) / 2 + 0.05, (H.L[2] + H.R[2]) / 2]} ry={PI / 2} c={KIDS[3]} s={1.15} r={[0.3, 0, 0]} /></>; }},
  // 11 nursing him: warm pool of light, gentle rocking
  {a: 21.3, b: 23.4, pal: 'gold', fill: 2.0, cams: [cam([1.8, 1.25, 3.9], [1.1, 1.15, 3.0], [0, 0.85, -0.2], [0, 0.9, -0.25], 36)], R: (t) => { const rk = Math.sin(t * 2.2) * 0.04; return <><Plain t={t} /><Crowd t={t} c={[0, 0]} n={10} r0={3} r1={6} mode="sit" seed={31} /><pointLight position={[0.6, 1.6, 0.8]} color="#ffc878" intensity={5} distance={5} />
    {mom(t, [0, 0, -0.2], 0, {crouch: 0.78, lean: 0.15 + rk, head: 0.6, hL: [0.15, 0.62, 0.27], hR: [-0.15, 0.64, 0.27]}, KIDS[3])}<Dust t={t} c={[0, 1, 0]} n={18} spread={3} col="#ffe6a0" /></>; }},
  // 12 she could not rest: up again, scanning, low angle against the sun
  {a: 23.4, b: 25.6, pal: 'gold', fill: 2.4, cams: [cam([1.2, 0.6, 6.8], [0.6, 0.9, 5.8], [0, 1.5, 1.8], [0, 1.7, 1.6], 44)], R: (t, lt) => { const k = sstep(0.0, 0.7, lt); return <><Plain t={t} /><Crowd t={t} c={[0, 1]} n={14} r0={2.8} r1={7} mode="stand" seed={41} />
    {mom(t, [0, 0, 1.8], 0, {crouch: 0.7 * (1 - k), lean: 0.1 * (1 - k), head: -0.2 + 0.8 * Math.sin(lt * 3.4), hL: [0.35, lerp(0.6, 1.5, k), 0.1], hR: [-0.35, lerp(0.6, 1.2, k), 0.15]})}<Dust t={t} c={[0, 1.4, 2]} n={34} spread={5} /></>; }},
  // 13 wide crane: a small figure in a vast camp, walking away
  {a: 25.6, b: 27.9, pal: 'gold', fill: 1.8, cams: [cam([-6, 2.2, 14], [-2.5, 9, 22], [0, 1.0, 1.6], [0, 1.5, -0.5], 42)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 1]} n={20} r0={2.5} r1={10} mode="sit" seed={51} />{mom(t, [lerp(0, 1.2, lt / 2.3), 0, lerp(1.8, -2.4, lt / 2.3)], PI + 0.2, {}, undefined, walkPose(t, t * 8, 0.66, {lean: 0.12, head: 0.5 * Math.sin(t * 3.5)}))}</>},
  // 14 the listeners seen from behind, facing the lit tent: "The Prophet turned to those beside him" (unseen, light only)
  {a: 27.9, b: 30.0, pal: 'dusk', fill: 1.4, cams: [cam([2.6, 1.5, 6.0], [1.2, 1.4, 3.8], [0, 1.0, -5], [0, 1.3, -5], 42)], R: (t, lt) => <><Plain t={t} tents={false} /><Tent p={[0, 0, -5]} s={1.7} c="#f2e6c8" glow={1.2} t={t} /><Shafts p={[0, 3.2, -3.2]} len={5} w={1.6} a={0.14} t={t} />
    {[-3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.4].map((x, i) => <Person key={i} L={MEN[i]} pose={REST(t, {crouch: 0.8, bob: Math.sin(t * 1.6 + i) * 0.008, head: 0.05 - (i === 3 ? 0.0 : 0), headY: (x > 0 ? 1 : -1) * 0.35 * sstep(0.2, 0.9, lt), hL: [0.22, 0.4, 0.2], hR: [-0.22, 0.4, 0.2]})} pos={[x, 0, -0.6 + Math.abs(x) * 0.22]} ry={PI + x * -0.06} seed={i + 4} />)}
    <Fire p={[4.5, 0, -1.2]} t={t} s={0.7} k={0.7} /></>},
  // 15 "Do you think she would ever throw her son...": mother with her child, a brazier beside her
  {a: 30.0, b: 32.6, pal: 'dusk', fill: 1.5, cams: [orb([0.3, 1.2, 4], null, 40, 55, 8, 6.4, 4.6, 38)], R: (t) => <><Plain t={t} /><Crowd t={t} c={[0, 4]} n={10} r0={3.6} r1={7} mode="stand" seed={61} /><Fire p={[1.5, 0, 3.0]} t={t} s={1} />
    {mom(t, [0, 0, 4], 0.4, {...HOLD, head: 0.5, lean: 0.06}, KIDS[3])}</>},
  // 16 ...into a fire? push to the flames; she turns her body to shield the child
  {a: 32.6, b: 34.5, pal: 'dusk', fill: 1.5, cams: [cam([1.3, 0.9, 5.2], [1.4, 1.0, 4.2], [1.5, 1.0, 3.0], [1.1, 1.05, 3.0], 36)], R: (t, lt) => <><Plain t={t} /><Fire p={[1.5, 0, 3.0]} t={t} s={1.15} k={1.1} />
    {mom(t, [0.2 - 0.5 * sstep(0, 1.6, lt), 0, 4.8], 0.4 + PI * 0.6 * sstep(0.2, 1.6, lt), {...HOLD, head: 0.4}, KIDS[3])}<Dust t={t} c={[1, 1.4, 3.4]} n={24} spread={3} col="#ffb860" /></>},
  // 17 "They said: Never." The listeners shake their heads
  {a: 34.5, b: 37.2, pal: 'dusk', fill: 1.6, cams: [cam([0, 1.25, 8.4], [0.4, 1.3, 7.0], [0, 1.0, 2], [0, 1.1, 2], 40)], R: (t, lt) => <><Plain t={t} tents={false} /><Fire p={[4.2, 0, 3.0]} t={t} s={0.8} k={0.8} />
    {[-3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.4].map((x, i) => <Person key={i} L={MEN[i]} pose={REST(t, {crouch: 0.8, bob: Math.sin(t * 1.6 + i) * 0.008, headY: 0.55 * Math.sin((lt - 0.7 + i * 0.05) * 9) * sstep(0.6, 0.9, lt) * (1 - sstep(1.8, 2.2, lt)), head: 0.04, hL: [0.22, 0.4, 0.2], hR: [-0.22, 0.4, 0.2]})} pos={[x, 0, 2.0 + Math.abs(x) * 0.2]} ry={x * 0.05} seed={i + 4} />)}</>},
  // 18 "Not if she had any power to stop it": she stands tall between child and fire
  {a: 37.2, b: 39.6, pal: 'dusk', fill: 1.5, cams: [orb([0, 1.2, 4], null, -38, 8, 8, 6.4, 5.0, 38)], R: (t, lt) => <><Plain t={t} /><Fire p={[0, 0, 1.9]} t={t} s={1.3} k={1.2} /><Crowd t={t} c={[0, 4]} n={10} r0={3.6} r1={7} mode="stand" seed={61} />
    {mom(t, [0, 0, 4.0], PI + 0.0, {...HOLD, head: -0.15 - 0.2 * Math.sin(lt * 2), lean: -0.04}, KIDS[3])}</>},
  // 19 "Then he said:" a column of light opens over the camp
  {a: 39.6, b: 41.6, pal: 'gold', fill: 1.8, cams: [cam([0, 0.8, 11], [0, 1.7, 10.5], [0, 4, 2], [0, 10, 2], 46)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 3]} n={16} r0={2.8} r1={9} mode="up" k={sstep(0.4, 1.6, lt)} seed={71} /><LightCol p={[0, 0, 3]} r={3.2} h={46} a={0.16 * sstep(0, 1.2, lt)} c="#fff3c8" t={t} />{mom(t, [1.2, 0, 5.4], 0.2, {...HOLD, head: -0.4}, KIDS[3])}</>},
  // 20 "Allah is more merciful to His servants": crowd faces up, hands raised, dolly across
  {a: 41.6, b: 44.0, pal: 'gold', fill: 1.8, cams: [cam([-5.4, 1.4, 11], [4.8, 1.6, 10.4], [0, 2.2, 2], [0, 2.4, 2], 44)], R: (t) => <><Plain t={t} /><Crowd t={t} c={[0, 3]} n={18} r0={2.4} r1={7.5} mode="up" k={1} seed={71} /><LightCol p={[0, 0, 3]} r={2.4} h={46} a={0.16} c="#fff3c8" t={t} /><Dust t={t} c={[0, 3, 3]} n={60} spread={10} col="#fff0b8" /></>},
  // 21 "than this mother is to her child": her, in the light
  {a: 44.0, b: 46.8, pal: 'gold', fill: 2.0, cams: [orb([0, 1.3, 4], null, 40, -18, 8, 6.2, 4.4, 38)], R: (t, lt) => <><Plain t={t} /><Crowd t={t} c={[0, 4]} n={10} r0={3.4} r1={7} mode="up" k={1} seed={71} /><LightCol p={[0, 0, 4]} r={1.8} h={46} a={0.14} c="#fff3c8" t={t} />
    {mom(t, [0, 0, 4], 0.3, {...HOLD, head: -0.45, lean: -0.04}, KIDS[3])}<Dust t={t} c={[0, 2, 4]} n={70} spread={6} col="#fff0b8" /></>},
  // 22 night: a man with a heavy sack walks toward a glowing door: "Whatever you carry tonight"
  {a: 46.8, b: 49.8, pal: 'night', fill: 0.5, fog: [25, 150], cams: [cam([-4.6, 1.5, 15], [-3.2, 1.5, 10], [0, 1.3, 9.5], [0, 1.3, 5.5], 40)], R: (t, lt) => { const z = lerp(11.5, 4.4, clamp(lt / 3.0)); const pos: V = [0, 0, z]; const P = walkPose(t, t * 4.2, 0.4, {lean: 0.2, head: 0.3, hL: [0.27, 0.95, 0.0], hR: [-0.22, 1.42, -0.1]}); const sk = toWorld([-0.16, 1.5, -0.14], pos, PI);
    return <><Street t={t} /><Cottage t={t} open={0} glow={1.2} /><Person L={TRAVELER} pose={P} pos={pos} ry={PI} seed={9} /><Ball p={new THREE.Vector3(sk[0], sk[1], sk[2])} r={[0.22, 0.27, 0.2]} c="#8a6a44" /></>; }},
  // 23 he arrives, sets the weight down; it dissolves into gold; the door opens
  {a: 49.8, b: 52.6, pal: 'night', fill: 0.5, fog: [25, 150], cams: [cam([2.8, 1.3, 9.2], [1.4, 1.4, 7.2], [0, 1.3, 1], [0, 1.5, 0.9], 40)], R: (t, lt) => { const d = sstep(0.6, 1.8, lt); const sk = sstep(0.3, 1.0, lt); const pos: V = [0, 0, 3.3]; const P = REST(t, {head: 0.05 - 0.2 * d, lean: 0.12 * (1 - sk), hR: [-0.22, lerp(1.4, 0.55, sk), -0.05], hL: [0.27, 0.8, 0.05], crouch: 0.3 * Math.sin(sk * PI)}); const fade = 1 - sstep(1.0, 1.7, lt);
    return <><Street t={t} /><Cottage t={t} open={d} glow={1.2 + d} /><Person L={TRAVELER} pose={P} pos={pos} ry={PI} seed={9} />{fade > 0.01 && <Ball p={new THREE.Vector3(-0.3, lerp(1.5, 0.27, sk), 2.95)} r={[0.22 * fade, 0.27 * fade, 0.2 * fade]} c="#8a6a44" />}
      {[...Array(28)].map((_, i) => { const u = clamp((lt - 1.0) / 1.6); if (u <= 0) return null; return <mesh key={i} position={[-0.3 + (hash(i) - 0.5) * 0.6 * (1 + u), 0.4 + u * (1 + 2 * hash(i * 3)), 2.95 + (hash(i * 5) - 0.5) * 0.6]} scale={0.03 + 0.03 * hash(i * 7)}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#ffd870" transparent opacity={1 - u * 0.6} fog={false} /></mesh>; })}
      <Shafts p={[0, 3.2, 0.9]} len={5.5} w={2.2} a={0.22 * d} t={t} /></>; }},
  // 24 closing wide: the camp under the light, mother and child, crowd looking up; slow crane
  {a: 52.6, b: FINAL, pal: 'gold', fill: 1.9, cams: [cam([-4.5, 3.2, 17], [3.5, 8, 24], [0, 2.0, 3], [0, 3.5, 2], 44)], R: (t) => <><Plain t={t} /><Crowd t={t} c={[0, 4]} n={18} r0={2.8} r1={8} mode="up" k={1} seed={71} /><LightCol p={[0, 0, 4]} r={2.2} h={50} a={0.14} c="#fff3c8" t={t} />{mom(t, [0, 0, 4], 0.2, {...HOLD, head: -0.4}, KIDS[3])}<Dust t={t} c={[0, 3, 4]} n={80} spread={12} col="#fff0b8" /></>},
];
export const SHOTS = SHOTS_;
const E = makeEngine(SHOTS, FINAL);
export const shotAt = E.shotAt, Scene3D = E.Scene3D, subCut = E.subCut, FINAL_T = E.FINAL_T;
