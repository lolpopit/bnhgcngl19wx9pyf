import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, staticFile, delayRender, continueRender, Img} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene3D, SHOTS, subCut, FINAL_T} from './story';
import words from '../words.json';
import {NoorLogo} from '../NoorLogo';
import {clamp, easeIO} from '../util';

const h = delayRender('fontsSea');
Promise.all([new FontFace('Bungee', `url(${staticFile('fonts/Bungee.ttf')})`).load(), new FontFace('Barlow', `url(${staticFile('fonts/BarlowCondExB.ttf')})`, {weight: '800'}).load(), new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '700'}).load()])
  .then((fs) => { fs.forEach((f) => (document.fonts as any).add(f)); continueRender(h); }).catch(() => continueRender(h));
export const SEA_FPS = 30;
export const SEA_FRAMES = Math.round(FINAL_T * SEA_FPS);
const OFF = 0.2;
type W = {w: string; s: number; e: number; spk: string};
const WORDS = (words as W[]).map((w) => ({...w, s: w.s + OFF, e: w.e + OFF}));
const chunks: W[][] = (() => { const out: W[][] = []; let cur: W[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1];
    if (cur.length && ([...cur, w].map((x) => x.w).join(' ').length > 15 || cur[0].spk !== w.spk)) { out.push(cur); cur = []; }
    cur.push(w);
    if (/[.,!?:;]$/.test(w.w) || !nx || nx.spk !== w.spk || nx.s - w.e > 0.3) { out.push(cur); cur = []; } }); return out; })();
const KEY = /fish|sabbath|sea|allah|saved|warn|apes|despised|three|empty|full|forbidden|destroy|fear|blame|lord|shore|net/i;
const NAMES: Record<string, [string, string]> = {S: ['THE ASKER', '#8a4fd8'], W: ['THE WARNER', '#12a39a']};
const CAP_END = 55.5;
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.15 || t > CAP_END) return null;
  const idx = chunks.findIndex((c, i) => { const nx = chunks[i + 1]; const end = nx ? Math.min(nx[0].s - 0.02, c[c.length - 1].e + 0.7) : c[c.length - 1].e + 0.7; return t >= c[0].s - 0.06 && t < end; });
  if (idx < 0) return null; const c = chunks[idx]; const sp = c[0].spk;
  const local = t - (c[0].s - 0.06); const pop = interpolate(local, [0, 0.08, 0.16], [0.7, 1.1, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', top: 985, left: 120, width: 760, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {NAMES[sp] && <div style={{fontFamily: 'Bungee', fontSize: 32, color: '#fff', background: NAMES[sp][1], padding: '6px 20px', borderRadius: 10, marginBottom: 12, border: '4px solid #10203a', transform: 'rotate(-2deg)'}}>{NAMES[sp][0]}</div>}
    <div style={{transform: `scale(${pop})`, whiteSpace: 'nowrap', textAlign: 'center', fontFamily: 'Barlow', fontWeight: 800, fontSize: 104, lineHeight: 0.98, textTransform: 'uppercase', color: '#fff', WebkitTextStroke: '13px #10203a', paintOrder: 'stroke fill', letterSpacing: 1, textShadow: '0 9px 0 #10203a', fontStyle: NAMES[sp] ? 'italic' : 'normal'}}>
      {c.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}><span style={{display: 'inline-block', marginRight: i < c.length - 1 ? 34 : 0, opacity: on ? 1 : 0.5, color: act ? '#ffd23f' : k ? '#ffb347' : '#ffffff', transform: act ? 'translateY(-6px) scale(1.07)' : undefined}}>{w.w.replace(/["]/g, '')}</span></React.Fragment>; })}
    </div>
  </div>;
};
const win = (t: number, a: number, b: number, f = 0.18) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
const Pill: React.FC<{a: string; col: string; top?: number; op: number; sub?: string}> = ({a, col, top = 300, op, sub}) => <div style={{position: 'absolute', top, left: 120, width: 760, display: 'flex', justifyContent: 'center', opacity: op}}>
  <div style={{fontFamily: 'Bungee', fontSize: 46, color: '#fff', background: col, padding: '8px 28px', borderRadius: 14, border: '5px solid #10203a', boxShadow: '0 8px 0 #10203a', transform: `rotate(-1.5deg) scale(${0.9 + 0.1 * op})`}}>{a}{sub ? <span style={{color: '#ffd23f'}}> {sub}</span> : null}</div></div>;
export const SeaStory: React.FC<{clean?: boolean}> = ({clean}) => {
  const frame = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const t = frame / fps;
  const sc = subCut(t); const S = SHOTS[sc.i];
  const into = sc.lt - sc.ci * sc.sub;
  const setChange = sc.ci === 0 && sc.i > 0 && SHOTS[sc.i - 1].pal !== S.pal;
  const flash = setChange ? clamp(1 - into / 0.22) : 0;
  const punch = sc.i > 0 || sc.ci > 0 ? 1 - easeIO(clamp(into / 0.3)) : 0;
  const tf = `scale(${1 + 0.05 * punch}) rotate(${(sc.i % 2 ? 1 : -1) * 0.7 * punch}deg)`;
  const endA = clamp((t - 55.6) / 0.3);
  const cd = t >= 36.4 && t < 38.95 ? (t < 37.25 ? 3 : t < 38.05 ? 2 : 1) : 0; const cdk = cd ? (t - (36.4 + (3 - cd) * 0.8)) / 0.8 : 0;
  return <AbsoluteFill style={{background: '#10203a'}}>
    <AbsoluteFill style={{transform: tf, filter: `saturate(1.12) contrast(1.05) ${punch > 0.5 ? `blur(${(punch - 0.5) * 5}px)` : ''}`}}>
      <ThreeCanvas dpr={0.9} width={width} height={height} linear={false} flat={false} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 2, 7], near: 0.05, far: 900}}>
        <Scene3D t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 55%, rgba(16,20,58,.42) 100%)'}} />
    <Img src={staticFile('tex/grain.png')} style={{position: 'absolute', inset: 0, width, height, objectFit: 'cover', opacity: 0.05, mixBlendMode: 'overlay'}} />
    {flash > 0 && <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #fff8e0, #ffcf6a 60%, #ff8a3d)', opacity: flash * 0.8}} />}
    {!clean && <NoorLogo />}
    {!clean && t < 3.0 && <div style={{position: 'absolute', top: 300, left: 120, width: 760, textAlign: 'center', fontFamily: 'Bungee', lineHeight: 1.0, opacity: interpolate(t, [0, 0.08, 2.75, 3.0], [0, 1, 1, 0]), transform: `scale(${interpolate(t, [0, 0.2], [1.3, 1], {extrapolateRight: 'clamp'})}) rotate(-2deg)`}}>
      <div style={{fontSize: 66, color: '#fff', WebkitTextStroke: '12px #10203a', paintOrder: 'stroke fill', textShadow: '0 8px 0 #10203a'}}>FISH ONLY CAME</div>
      <div style={{fontSize: 66, color: '#fff', WebkitTextStroke: '12px #10203a', paintOrder: 'stroke fill', textShadow: '0 8px 0 #10203a'}}>ON THE</div>
      <div style={{fontSize: 104, color: '#ffd23f', WebkitTextStroke: '13px #10203a', paintOrder: 'stroke fill', textShadow: '0 9px 0 #10203a'}}>FORBIDDEN DAY</div>
    </div>}
    {!clean && win(t, 3.6, 6.2) > 0 && <div style={{position: 'absolute', top: 300, left: 120, width: 760, display: 'flex', justifyContent: 'center', opacity: win(t, 3.6, 6.2), fontFamily: 'Bungee', fontSize: 30}}>
      <span style={{background: '#ff5a1f', color: '#fff', padding: '7px 14px', borderRadius: 8}}>TRUE STORY</span><span style={{color: '#fff', background: '#10203a', padding: '7px 14px', borderRadius: 8}}>QURAN 7:163</span></div>}
    {!clean && win(t, 6.6, 9.4) > 0 && <Pill a="6 DAYS" sub="EMPTY NETS" col="#6a7aa8" op={win(t, 6.6, 9.4)} />}
    {!clean && win(t, 9.8, 12.8) > 0 && <Pill a="SABBATH" sub="NO FISHING" col="#ff5a1f" op={win(t, 9.8, 12.8)} />}
    {!clean && win(t, 20.95, 22.35) > 0 && <Pill a="FISHED" col="#ff5a1f" op={win(t, 20.95, 22.35)} />}
    {!clean && win(t, 22.45, 23.85) > 0 && <Pill a="WARNED" col="#12a39a" op={win(t, 22.45, 23.85)} />}
    {!clean && win(t, 23.95, 25.25) > 0 && <Pill a="ASKED" col="#8a4fd8" op={win(t, 23.95, 25.25)} />}
    {!clean && win(t, 34.0, 39.0, 0.25) > 0 && <div style={{position: 'absolute', top: 300, left: 120, width: 760, display: 'flex', justifyContent: 'center', gap: 10, opacity: win(t, 34.0, 39.0, 0.25), fontFamily: 'Bungee', fontSize: 28}}>
      {[['FISHERS', '#ff5a1f'], ['WARNERS', '#12a39a'], ['ASKERS', '#8a4fd8']].map(([a, c]) => <span key={a} style={{background: c, color: '#fff', padding: '8px 14px', borderRadius: 10, border: '4px solid #10203a', boxShadow: '0 6px 0 #10203a'}}>{a}</span>)}</div>}
    {!clean && cd > 0 && <div style={{position: 'absolute', top: 390, left: 120, width: 760, display: 'flex', justifyContent: 'center'}}>
      <div style={{width: 250, height: 250, borderRadius: 125, background: '#fff3dc', border: '10px solid #10203a', boxShadow: '0 12px 0 #10203a', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1.25 - 0.25 * easeIO(clamp(cdk * 4))})`}}>
        <span style={{fontFamily: 'Bungee', fontSize: 190, color: cd === 1 ? '#ff5a1f' : '#14908c', lineHeight: 1}}>{cd}</span></div></div>}
    {!clean && endA > 0 && <div style={{position: 'absolute', top: 420, left: 120, width: 760, display: 'flex', justifyContent: 'center', opacity: endA}}>
      <div style={{background: '#fff3dc', border: '8px solid #10203a', borderRadius: 26, padding: '22px 44px', textAlign: 'center', transform: `rotate(-2deg) scale(${0.9 + 0.1 * easeIO(endA)})`, boxShadow: '0 14px 0 #10203a'}}>
        <div style={{fontFamily: 'Bungee', fontSize: 40, color: '#ff5a1f', letterSpacing: 4}}>SOURCE</div>
        <div style={{fontFamily: 'Bungee', fontSize: 66, color: '#10203a'}}>QURAN · AL-A'RAF</div>
        <div style={{fontFamily: 'Bungee', fontSize: 104, color: '#14908c', lineHeight: 1}}>7:163–166</div>
      </div></div>}
    {!clean && <Captions t={t} />}
  </AbsoluteFill>;
};
