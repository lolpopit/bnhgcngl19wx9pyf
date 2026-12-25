// "Clay cave" 3D Short, 2026-12-25 (lemo-opuscar/dark-documentary adapted: single-source chiaroscuro, light shafts through the gap, matte clay figures).
// R3F in Remotion; every frame is a pure function of t. Real shadow-mapped moon/sun, tone-mapped, MSAA.
import React, {useMemo, useRef, useState, useEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, staticFile, delayRender, continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree, useFrame} from '@react-three/fiber';
import {noise2D} from '@remotion/noise';
import * as THREE from 'three';
import {CaveWorld} from './world';
import {applyWorld, camAt, END, shakeAt, flashAt} from './story';
import {NoorLogo} from '../NoorLogo';
import words from '../words.json';

export const FPS = 30;
export const FRAMES = Math.round(END * FPS);
const OFF = 0.2;
let fontsP: Promise<any> | null = null;
const loadFonts = () => (fontsP ||= Promise.all([
  new FontFace('Alegreya', `url(${staticFile('fonts/Alegreya.ttf')})`, {weight: '400 900'}).load(),
  new FontFace('Sansita', `url(${staticFile('fonts/Sansita.ttf')})`, {weight: '400 900'}).load(),
  new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '400 700'}).load(),
]).then((fs) => fs.forEach((f) => (document.fonts as any).add(f))));

const Scene: React.FC<{t: number; dbg?: any}> = ({t, dbg}) => {
  const {gl, camera} = useThree();
  const W = useMemo(() => new CaveWorld(), []);
  useMemo(() => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const tr = useRef(t); tr.current = t;
  useFrame(() => {
    const tt = tr.current; const cam = camera as THREE.PerspectiveCamera;
    const L = applyWorld(W, tt); gl.toneMappingExposure = L.exp + flashAt(tt);
    const C = camAt(tt); if (dbg) { C.pos = new THREE.Vector3(...dbg.p); C.tgt = new THREE.Vector3(...dbg.l); C.fov = dbg.fov ?? 40; }
    const d = C.pos.distanceTo(C.tgt); const a = 0.004 + 0.0011 * d + shakeAt(tt);
    const sk = shakeAt(tt) > 0.01 ? 7 : 1;
    C.pos.add(new THREE.Vector3(noise2D('cx', tt * 0.33 * sk, 0) * a, noise2D('cy', tt * 0.29 * sk, 1) * a * 0.8, noise2D('cz', tt * 0.25 * sk, 2) * a * 0.5));
    cam.setViewOffset(1080, 1920, 0, 260, 1080, 1920);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.near = 0.05; cam.far = 900; cam.aspect = 1080 / 1920; cam.up.set(0, 1, 0); cam.lookAt(C.tgt); cam.updateProjectionMatrix();
    gl.render(W.scene, camera);
    (gl.getContext() as any).finish();
  }, 1);
  return null;
};

// ---------------- captions (safe box x 120-880, y 288-1248; block bottom y 1170; <= 2 lines, <= 22 chars) ----------------
type Wd = {w: string; s: number; e: number; spk: string; p: number};
const WORDS = (words as Wd[]).map((w) => ({...w, s: w.s + OFF, e: w.e + OFF}));
const CAP_FS = 74, MAXW = 740, MAXC = 22;
let mctx: CanvasRenderingContext2D | null = null;
const tw = (s: string) => { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); mctx!.font = `900 ${CAP_FS}px Sansita`; return mctx!.measureText(s).width; };
const linesOf = (ws: Wd[]) => { const L: Wd[][] = [[]]; ws.forEach((w) => { const cur = L[L.length - 1]; const s = [...cur, w].map((x) => x.w).join(' '); if (cur.length && (s.length > MAXC || tw(s) > MAXW)) L.push([w]); else cur.push(w); }); return L; };
let PAGES: Wd[][] | null = null;
const pages = () => { if (PAGES) return PAGES; const out: Wd[][] = []; let cur: Wd[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1]; const tryCur = [...cur, w];
    if (cur.length && linesOf(tryCur).length > 2) { out.push(cur); cur = [w]; } else cur = tryCur;
    const strong = /[.!?:…]$/.test(w.w); const comma = /[,;]$/.test(w.w) && cur.map((x) => x.w).join(' ').length > 12;
    if (!nx || strong || comma || nx.spk !== w.spk || nx.s - w.e > 0.35) { out.push(cur); cur = []; } });
  PAGES = out; return out; };
const KEY = /^(rock|cave|secret|allah|free|milk|gold|wage|dawn|parents|mock|enough|sealed|walked|crying)/i;
const CAP_END = 67.2;
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.05 || t >= CAP_END) return null;
  const P = pages();
  const idx = P.findIndex((c, i) => { const nx = P[i + 1]; const end = nx ? Math.min(nx[0].s - 0.04, c[c.length - 1].e + 0.7) : Math.min(c[c.length - 1].e + 0.35, CAP_END); return t >= c[0].s - 0.08 && t < end; });
  if (idx < 0) return null; const c = P[idx]; const lines = linesOf(c); const quote = /^m\d/.test(c[0].spk);
  const local = t - (c[0].s - 0.08); const pop = interpolate(local, [0, 0.08, 0.17], [0.82, 1.05, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 120, width: 760, bottom: 1920 - 1170, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{transform: `scale(${pop})`, transformOrigin: '50% 100%', textAlign: 'center', fontFamily: 'Sansita', fontWeight: 900, fontSize: CAP_FS, lineHeight: 1.05, letterSpacing: 0, color: '#fff6e4', fontStyle: quote ? 'italic' : 'normal',
      WebkitTextStroke: '14px #120c08', paintOrder: 'stroke fill', textShadow: '0 7px 0 #120c08, 0 12px 26px rgba(0,0,0,.6)'}}>
      {lines.map((ln, li) => <div key={li} style={{whiteSpace: 'nowrap'}}>{ln.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{display: 'inline-block', opacity: on ? 1 : 0.9, color: act ? '#ffd35a' : k ? '#ffbe6a' : '#fff6e4', transform: act ? 'translateY(-4px)' : undefined}}>{w.w}</span></React.Fragment>; })}</div>)}
    </div>
  </div>;
};
const Plate: React.FC<{lines: [string, number, string][]; top: number; op: number; dy?: number; rot?: number}> = ({lines, top, op, dy = 0, rot = -1.5}) => (
  <div style={{position: 'absolute', left: 120, width: 760, top: top + dy, opacity: op, display: 'flex', justifyContent: 'center'}}>
    <div style={{transform: `rotate(${rot}deg)`, background: 'linear-gradient(100deg, rgba(246,236,214,0.97), rgba(236,220,188,0.97) 60%, rgba(246,232,204,0.95))', padding: '16px 34px 20px', borderRadius: '10px 34px 14px 30px',
      boxShadow: '0 9px 0 rgba(20,12,6,0.65), 0 20px 40px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {lines.map(([s, fs, col], i) => <div key={i} style={{fontFamily: fs < 44 ? 'Alegreya' : 'Sansita', fontWeight: 900, fontSize: fs, lineHeight: 1.04, letterSpacing: fs < 44 ? 4 : 0.5, color: col, whiteSpace: 'nowrap'}}>{s}</div>)}
    </div>
  </div>);
const Chip: React.FC<{a: string; b?: string; top: number; op: number}> = ({a, b, top, op}) => (
  <div style={{position: 'absolute', left: 120, width: 760, top, opacity: op, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - op) * -10}px)`}}>
    <div style={{fontFamily: 'Alegreya', fontWeight: 900, fontSize: 34, letterSpacing: 3, display: 'flex', boxShadow: '0 6px 0 rgba(20,12,6,0.65)', borderRadius: 8, overflow: 'hidden'}}>
      <span style={{background: '#120c08', color: '#ffcf6a', padding: '9px 16px'}}>{a}</span>{b && <span style={{background: '#f6ecd6', color: '#120c08', padding: '9px 16px'}}>{b}</span>}</div></div>);
const win = (t: number, a: number, b: number, f = 0.2) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
const Overlays: React.FC<{t: number}> = ({t}) => {
  const hook = win(t, 0, 2.6, 0.12); const end = t >= 66.95 ? interpolate(t, [66.95, 67.15], [0, 1], {extrapolateRight: 'clamp'}) : 0;
  return <>
    {hook > 0 && <Plate top={310} op={t < 0.1 ? 1 : hook} dy={t < 0.25 ? (1 - t / 0.25) * -14 : 0} lines={[['SEALED IN A CAVE', 32, '#7a4a22'], ['ONLY SECRETS', 86, '#120c08'], ['CAN MOVE IT', 86, '#b3481c']]} />}
    {win(t, 2.9, 4.65) > 0 && <Chip top={310} op={win(t, 2.9, 4.65)} a="HADITH" b="SAHIH AL-BUKHARI 2272" />}
    {win(t, 9.5, 12.5) > 0 && <Chip top={310} op={win(t, 9.5, 12.5)} a="SECRET 1/3" b="HIS PARENTS" />}
    {win(t, 27.95, 30.6) > 0 && <Chip top={310} op={win(t, 27.95, 30.6)} a="SECRET 2/3" b="THE GOLD" />}
    {win(t, 43.0, 45.6) > 0 && <Chip top={310} op={win(t, 43.0, 45.6)} a="SECRET 3/3" b="THE WAGE" />}
    {end > 0 && <Plate top={340} op={end} dy={(1 - end) * 14} rot={-1} lines={[['SOURCE', 32, '#7a4a22'], ['SAHIH AL-BUKHARI', 62, '#120c08'], ['2272', 70, '#b3481c']]} />}
  </>;
};
export const CaveStory: React.FC<{clean?: boolean; dbg?: any}> = ({clean, dbg}) => {
  const frame = useCurrentFrame(); const {width, height, fps} = useVideoConfig(); const t = dbg ? dbg.t : frame / fps;
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('cave-fonts'));
  useEffect(() => { loadFonts().then(() => { setReady(true); continueRender(h); }).catch(() => { setReady(true); continueRender(h); }); }, []);
  return <AbsoluteFill style={{background: '#0a0e1e'}}>
    {ready && <ThreeCanvas width={width} height={height} dpr={1} flat shadows={{type: THREE.PCFSoftShadowMap}} gl={{antialias: true, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance'}} camera={{fov: 40, position: [0, 3, 10], near: 0.05, far: 900}}>
      <Scene t={t} dbg={dbg} />
    </ThreeCanvas>}
    {ready && !clean && <NoorLogo />}
    {ready && !clean && <Overlays t={t} />}
    {ready && !clean && <Captions t={t} />}
  </AbsoluteFill>;
};
