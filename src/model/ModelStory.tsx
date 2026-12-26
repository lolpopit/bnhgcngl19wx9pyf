// "White model" 3D Short, 2026-12-16: a plaster maquette of a village in a dark room, lit only by a projector.
// Render loop from 2026-12-13 PaperStory (useFrame priority 1 takes over rendering; every frame a pure function of t)
// + starter-kit post: N8AO (ambient occlusion in every plaster crease), depth of field (tilt-shift miniature on wide
// shots, shallow focus on inserts), bloom on gold/lamps, AgX tone mapping, vignette, static grain; real shutter
// motion blur (sub-frame accumulation) on the fast moves only; @remotion/noise handheld drift.
import React, {useMemo, useRef, useState, useEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, staticFile, delayRender, continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree, useFrame} from '@react-three/fiber';
import {noise2D} from '@remotion/noise';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer, RenderPass, EffectPass, BloomEffect, DepthOfFieldEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, Effect, BlendFunction} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {World} from './world';
import {applyWorld, camAt, END} from './story';
import {NoorLogo} from '../NoorLogo';
import {seg, sm, clamp} from './util';
import words from '../words.json';

export const FPS = 30;
export const FRAMES = Math.round(END * FPS);
const OFF = 0.2; // VO delay (mix adelay=200)
// ---------------- fonts ----------------
let fontsP: Promise<any> | null = null;
const loadFonts = () => (fontsP ||= Promise.all([
  new FontFace('Inter Tight', `url(${staticFile('fonts/InterTight.ttf')})`, {weight: '100 900'}).load(),
  new FontFace('Plex Mono', `url(${staticFile('fonts/PlexMono.ttf')})`, {weight: '100 700'}).load(),
  new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '700'}).load(),
]).then((fs) => fs.forEach((f) => (document.fonts as any).add(f))));

// ---------------- finishing effect: cut flash + static grain + slight warm grade ----------------
class FinishEffect extends Effect {
  constructor() {
    super('Finish', `uniform float flash; uniform float warm;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec3 c = inputColor.rgb;
  c *= vec3(1.0 + 0.04 * warm, 1.0 + 0.01 * warm, 1.0 - 0.05 * warm);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.18), 0.0);
  c = mix(c, vec3(1.0, 0.97, 0.92), flash);
  c += (h21(floor(uv * resolution)) - 0.5) * 0.016;   // STATIC grain (same pattern every frame: no file bloat)
  outputColor = vec4(c, inputColor.a); }`, {blendFunction: BlendFunction.NORMAL, uniforms: new Map<string, THREE.Uniform>([['flash', new THREE.Uniform(0)], ['warm', new THREE.Uniform(0)]])});
  }
}
// fast moves that get real shutter motion blur (5 sub-frames over a 180-degree shutter)
const BLUR: [number, number][] = [[5.2, 6.5], [35.3, 37.6]];
const blurAt = (t: number) => BLUR.some(([a, b]) => t >= a && t < b);
const FLASH = (t: number, C: {i: number; into: number}) => Math.max(0, 1 - C.into / 0.2) * (C.i === 14 ? 0.6 : C.i === 2 ? 0.35 : C.i === 4 ? 0.4 : C.i === 17 ? 0.3 : 0);

const Scene: React.FC<{t: number; test?: number}> = ({t}) => {
  const {gl, camera} = useThree();
  const W = useMemo(() => {
    const w = new World();
    // the gold alone gets a soft studio reflection (procedural RoomEnvironment, no downloaded asset): it must sparkle
    const pm = new THREE.PMREMGenerator(gl); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; w.goldMat.envMap = env; w.goldMat.envMapIntensity = 1.6; w.goldMat.needsUpdate = true;
    return w;
  }, [gl]);
  const tr = useRef(t); tr.current = t;
  const post = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera; cam.near = 0.05; cam.far = 140;
    const composer = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType, multisampling: 4});
    composer.setSize(1080, 1920, false);
    composer.addPass(new RenderPass(W.scene, cam));
    const ao = new N8AOPostPass(W.scene, cam, 1080, 1920);
    ao.configuration.aoRadius = 0.55; ao.configuration.distanceFalloff = 0.35; ao.configuration.intensity = 2.6; ao.configuration.color = new THREE.Color('#0b0c12');
    ao.configuration.gammaCorrection = false; ao.setQualityMode('Medium');
    composer.addPass(ao);
    const dof = new DepthOfFieldEffect(cam, {worldFocusDistance: 4, worldFocusRange: 2, bokehScale: 3, resolutionScale: 0.75});
    composer.addPass(new EffectPass(cam, dof));
    const bloom = new BloomEffect({mipmapBlur: true, luminanceThreshold: 0.82, luminanceSmoothing: 0.2, intensity: 0.85, radius: 0.72});
    const tone = new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL});
    const vig = new VignetteEffect({offset: 0.32, darkness: 0.55});
    const fin = new FinishEffect();
    composer.addPass(new EffectPass(cam, bloom, tone, vig, fin));
    // motion-blur accumulation
    const fbTex = new THREE.FramebufferTexture(1080, 1920);
    const acc = new THREE.WebGLRenderTarget(1080, 1920, {type: THREE.HalfFloatType});
    const quad = (map: THREE.Texture, add: boolean) => { const m = new THREE.ShaderMaterial({uniforms: {tMap: {value: map}, w: {value: 1}}, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: 'uniform sampler2D tMap; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tMap, vUv).rgb * w, 1.0); }', depthTest: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NoBlending, transparent: add});
      const s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return {s, m}; };
    return {composer, ao, dof, bloom, fin, fbTex, acc, addQ: quad(fbTex, true), outQ: quad(acc.texture, false), oc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)};
  }, [W]);
  const renderAt = (tt: number) => {
    const cam = camera as THREE.PerspectiveCamera;
    let C: {pos: THREE.Vector3; tgt: THREE.Vector3; fov: number; focus: number; i: number; into: number};
    {
      applyWorld(W, tt); C = camAt(tt);
      // @remotion/noise handheld drift (deterministic), scaled by distance so wide shots breathe and inserts stay steady
      const d = C.focus; const a = 0.006 + 0.0012 * d;
      C.pos = C.pos.clone().add(new THREE.Vector3(noise2D('cx', tt * 0.35, 0) * a, noise2D('cy', tt * 0.31, 1) * a * 0.8, noise2D('cz', tt * 0.27, 2) * a * 0.5));
    }
    cam.setViewOffset(1080, 1920, 0, 300, 1080, 1920);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.near = 0.05; cam.far = 140; cam.aspect = 1080 / 1920; cam.up.set(0, 1, 0); cam.lookAt(C.tgt); cam.updateProjectionMatrix();
    // focus on the shot's subject; wide shots (d > 12) = narrow focus band = tilt-shift miniature
    const d = C.focus; const wide = clamp((d - 8) / 14);
    const cc = post.dof.cocMaterial as any; cc.worldFocusDistance = d; cc.worldFocusRange = d < 3.0 ? d * 0.34 : wide > 0 ? d * (0.32 - 0.2 * wide) : d * 0.42;
    post.dof.bokehScale = d < 3.0 ? 2.2 : 2.2 + 2.6 * wide;
    post.ao.configuration.aoRadius = clamp(0.25 + d * 0.035, 0.3, 1.2);
    const fu = post.fin.uniforms; fu.get('flash')!.value = FLASH(tt, C); fu.get('warm')!.value = sm(22.9, 23.6, tt) * (1 - sm(34.3, 34.6, tt)) * 0.8 + sm(41.6, 43.6, tt) * 0.7;
    post.composer.render(1 / 30);
  };
  useFrame(() => {
    const tt = tr.current;
    if (blurAt(tt)) {
      const N = 5; gl.setRenderTarget(post.acc); gl.setClearColor(0x000000, 1); gl.clear(); gl.setRenderTarget(null);
      for (let k = 0; k < N; k++) {
        renderAt(tt + (k / (N - 1) - 0.5) * (0.5 / 30));
        gl.setRenderTarget(null); gl.copyFramebufferToTexture(post.fbTex, new THREE.Vector2(0, 0));
        (post.addQ.m.uniforms.w as any).value = 1 / N; gl.setRenderTarget(post.acc); gl.autoClear = false; gl.render(post.addQ.s, post.oc); gl.autoClear = true;
      }
      gl.setRenderTarget(null); gl.render(post.outQ.s, post.oc);
      applyWorld(W, tt); // leave the world at the exact frame time
    } else renderAt(tt);
    (gl.getContext() as any).finish();
  }, 1);
  return null;
};

// ---------------- captions (safe box x 120-880, y 288-1248; block bottom ~y 1165; lines <= 760 px, <= 25 chars, <= 2 lines) ----------------
type Wd = {w: string; s: number; e: number; spk: string; p: number};
const WORDS = (words as Wd[]).map((w) => ({...w, s: w.s + OFF, e: w.e + OFF}));
const CAP_FS = 74, MAXW = 740, MAXC = 22;
let measureCtx: CanvasRenderingContext2D | null = null;
const tw = (s: string) => { if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d'); measureCtx!.font = `900 ${CAP_FS}px "Inter Tight"`; return measureCtx!.measureText(s).width; };
const linesOf = (ws: Wd[]) => { const L: Wd[][] = [[]]; ws.forEach((w) => { const cur = L[L.length - 1]; const s = [...cur, w].map((x) => x.w).join(' '); if (cur.length && (s.length > MAXC || tw(s) > MAXW)) L.push([w]); else cur.push(w); }); return L; };
// pages: phrase boundaries, speaker changes, pauses; max 2 lines
let PAGES: Wd[][] | null = null;
const pages = () => { if (PAGES) return PAGES; const out: Wd[][] = []; let cur: Wd[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1]; const tryCur = [...cur, w];
    if (cur.length && (linesOf(tryCur).length > 2)) { out.push(cur); cur = [w]; } else cur = tryCur;
    const strong = /[.!?:]$/.test(w.w); const comma = /[,;]$/.test(w.w) && cur.map((x) => x.w).join(' ').length > 12;
    if (!nx || strong || comma || nx.spk !== w.spk || nx.s - w.e > 0.35) { out.push(cur); cur = []; } });
  PAGES = out; return out; };
const KEY = /^(gold|keys|key|treasure|earth|swallow|allah|reward|fortune|army|help|strongest|splendor|knowledge|gloat|arrogant|woe|kind|swallowed|heavy|open|opened)/i;
const SPK: Record<string, [string, string]> = {W: ['HIS PEOPLE', '#2fb6ff'], Q: ['QARUN', '#ffb340'], C: ['THE CROWD', '#ff4f8b']};
const CAP_END = 52.1; // captions gone before the end card enters
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.05 || t >= CAP_END) return null;
  const P = pages();
  const idx = P.findIndex((c, i) => { const nx = P[i + 1]; const end = nx ? Math.min(nx[0].s - 0.04, c[c.length - 1].e + 0.7) : Math.min(c[c.length - 1].e + 0.3, CAP_END); return t >= c[0].s - 0.08 && t < end; });
  if (idx < 0) return null; const c = P[idx]; const sp = SPK[c[0].spk]; const lines = linesOf(c);
  const local = t - (c[0].s - 0.08); const pop = interpolate(local, [0, 0.08, 0.17], [0.8, 1.05, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 120, width: 760, bottom: 1920 - 1165, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {sp && <div style={{fontFamily: 'Plex Mono', fontWeight: 700, fontSize: 30, letterSpacing: 3, color: '#0d0f14', background: '#f4f2ec', padding: '6px 18px 6px 14px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 5px 0 rgba(0,0,0,0.55)'}}>
      <span style={{display: 'inline-block', width: 16, height: 16, borderRadius: 8, background: sp[1]}} />{sp[0]}</div>}
    <div style={{transform: `scale(${pop})`, transformOrigin: '50% 100%', textAlign: 'center', fontFamily: 'Inter Tight', fontWeight: 900, fontSize: CAP_FS, lineHeight: 1.06, letterSpacing: -0.5, color: '#f6f4ee',
      WebkitTextStroke: '14px #0d0f14', paintOrder: 'stroke fill', textShadow: '0 7px 0 #0d0f14, 0 12px 26px rgba(0,0,0,.55)'}}>
      {lines.map((ln, li) => <div key={li} style={{whiteSpace: 'nowrap'}}>{ln.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{display: 'inline-block', opacity: on ? 1 : 0.9, color: act ? '#ffc440' : k ? (sp ? sp[1] : '#ffd98a') : '#f6f4ee', transform: act ? 'translateY(-4px)' : undefined}}>{w.w.replace(/["]/g, '')}</span></React.Fragment>; })}</div>)}
    </div>
  </div>;
};
// model-label plates (architectural maquette tags), all inside the safe box
const Plate: React.FC<{lines: [string, number, string][]; top: number; op: number; dy?: number}> = ({lines, top, op, dy = 0}) => (
  <div style={{position: 'absolute', left: 120, width: 760, top: top + dy, opacity: op, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{background: '#f4f2ec', padding: '14px 26px 16px', boxShadow: '0 8px 0 rgba(0,0,0,0.6), 0 18px 40px rgba(0,0,0,0.45)', borderTop: '6px solid #ffc440', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4}}>
      {lines.map(([s, fs, col], i) => <div key={i} style={{fontFamily: i === 0 && fs < 40 ? 'Plex Mono' : 'Inter Tight', fontWeight: i === 0 && fs < 40 ? 700 : 900, fontSize: fs, lineHeight: 1.02, letterSpacing: fs < 40 ? 3 : -1, color: col, whiteSpace: 'nowrap'}}>{s}</div>)}
    </div>
  </div>);
const Overlays: React.FC<{t: number}> = ({t}) => {
  const hook = t < 2.95 ? interpolate(t, [0, 0.06, 2.75, 2.95], [0.0, 1, 1, 0], {extrapolateRight: 'clamp'}) : 0;
  const hy = t < 0.25 ? (1 - t / 0.25) * -18 : 0;
  const src = t > 6.9 && t < 10.4 ? interpolate(t, [6.9, 7.15, 10.1, 10.4], [0, 1, 1, 0]) : 0;
  const end = t >= 52.15 ? interpolate(t, [52.15, 52.33], [0, 1], {extrapolateRight: 'clamp'}) : 0;
  return <>
    {t < 2.95 && <Plate top={300} dy={hy} op={t < 2.75 ? 1 : hook} lines={[['TOO HEAVY FOR', 32, '#5a5e68'], ['STRONG MEN', 90, '#0d0f14'], ['TO CARRY', 90, '#d98a00']]} />}
    {src > 0 && <div style={{position: 'absolute', left: 120, width: 760, top: 300, opacity: src, display: 'flex', justifyContent: 'center'}}>
      <div style={{fontFamily: 'Plex Mono', fontWeight: 700, fontSize: 30, letterSpacing: 2, display: 'flex', boxShadow: '0 6px 0 rgba(0,0,0,0.55)'}}>
        <span style={{background: '#ffc440', color: '#0d0f14', padding: '8px 14px'}}>TRUE STORY</span><span style={{background: '#f4f2ec', color: '#0d0f14', padding: '8px 14px'}}>QURAN 28:76</span></div></div>}
    {end > 0 && <Plate top={330} op={end} dy={(1 - end) * 14} lines={[['SOURCE', 32, '#5a5e68'], ['QURAN · SURAH AL-QASAS', 46, '#0d0f14'], ['28:76–82', 76, '#d98a00']]} />}
  </>;
};
export const ModelStory: React.FC<{clean?: boolean; test?: boolean}> = ({clean}) => {
  const frame = useCurrentFrame(); const {width, height, fps} = useVideoConfig(); const t = frame / fps;
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('model-fonts'));
  useEffect(() => { loadFonts().then(() => { setReady(true); continueRender(h); }).catch(() => { setReady(true); continueRender(h); }); }, []);
  return <AbsoluteFill style={{background: '#06070a'}}>
    {ready && <ThreeCanvas width={width} height={height} dpr={1} flat shadows={{type: THREE.PCFSoftShadowMap}} gl={{antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance'}} camera={{fov: 40, position: [0, 3, 10], near: 0.05, far: 140}}>
      <Scene t={t} />
    </ThreeCanvas>}
    {ready && !clean && <NoorLogo />}
    {ready && !clean && <Overlays t={t} />}
    {ready && !clean && <Captions t={t} />}
  </AbsoluteFill>;
};
