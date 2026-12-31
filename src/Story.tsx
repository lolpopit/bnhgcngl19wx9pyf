// 2026-12-30 QUIZ Short "One seed, seven ears" (Quran 2:261): canvas scene + DOM chrome (QUIZ chip, A/B/C cards, 3-2-1 ring, answer stamp, captions, source plate), NOOR badge.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, staticFile, delayRender, continueRender, interpolate} from 'remotion';
import {renderFrame, DUR} from './scene';
import {W, H, clamp} from './lib';
import {NoorLogo} from './NoorLogo';
import words from './words.json';
export const FPS = 30;
export const FRAMES = Math.round(DUR * FPS);
const OFF = 0.2;
type Wd = {w: string; s: number; e: number; spk: string; p: number};
const WORDS = (words as Wd[]).map((w) => ({...w, s: w.s + OFF, e: w.e + OFF}));
const CAP_FS = 72, MAXW = 740, MAXC = 22;
let mctx: CanvasRenderingContext2D | null = null;
const tw = (s: string) => { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); mctx!.font = `900 ${CAP_FS}px Sansita`; return mctx!.measureText(s).width; };
const linesOf = (ws: Wd[]) => { const L: Wd[][] = [[]]; ws.forEach((w) => { const cur = L[L.length - 1]; const s = [...cur, w].map((x) => x.w).join(' '); if (cur.length && (s.length > MAXC || tw(s) > MAXW)) L.push([w]); else cur.push(w); }); return L; };
let PAGES: Wd[][] | null = null;
const pages = () => { if (PAGES) return PAGES; const out: Wd[][] = []; let cur: Wd[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1]; const tryCur = [...cur, w];
    if (cur.length && linesOf(tryCur).length > 2) { out.push(cur); cur = [w]; } else cur = tryCur;
    const strong = /[.!?:…]$/.test(w.w); const comma = /[,;]$/.test(w.w) && cur.map((x) => x.w).join(' ').length > 12;
    if (!nx || strong || comma || nx.s - w.e > 0.35) { out.push(cur); cur = []; } });
  PAGES = out; return out; };
const KEY = /^(three|hundred|sixty|charities?|joints?|Allah|Allahu|Akbar|Alhamdulillah|forgiveness|Fire|stone|thorn|bone|path|good|wrong)/i;
const CAP_END = 41.3;
const QUIET = (t: number) => false;
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.05 || t >= CAP_END || QUIET(t)) return null; const P = pages();
  const idx = P.findIndex((c, i) => { const nx = P[i + 1]; const end = nx ? Math.min(nx[0].s - 0.04, c[c.length - 1].e + 0.7) : Math.min(c[c.length - 1].e + 0.35, CAP_END); return t >= c[0].s - 0.08 && t < end; });
  if (idx < 0) return null; const c = P[idx]; const lines = linesOf(c);
  const pop = interpolate(t - (c[0].s - 0.08), [0, 0.08, 0.17], [0.84, 1.04, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 120, width: 760, bottom: 1920 - 1180, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{transform: `scale(${pop})`, transformOrigin: '50% 100%', textAlign: 'center', fontFamily: 'Sansita', fontWeight: 900, fontSize: CAP_FS, lineHeight: 1.06, color: '#fff6e2',
      WebkitTextStroke: '13px #1b2a45', paintOrder: 'stroke fill', textShadow: '0 6px 0 #1b2a45, 0 12px 26px rgba(0,0,0,.45)'}}>
      {lines.map((ln, li) => <div key={li} style={{whiteSpace: 'nowrap'}}>{ln.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{display: 'inline-block', opacity: on ? 1 : 0.9, color: act ? '#ffc83d' : k ? '#ffb27a' : '#fff6e2', transform: act ? 'translateY(-4px)' : undefined}}>{w.w}</span></React.Fragment>; })}</div>)}
    </div></div>;
};
const win = (t: number, a: number, b: number, f = 0.2) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
const Chip: React.FC<{top: number; op: number; children: React.ReactNode; bg?: string}> = ({top, op, children, bg = '#ff6a3d'}) => (
  <div style={{position: 'absolute', left: 120, width: 760, top, opacity: op, display: 'flex', justifyContent: 'center'}}>
    <div style={{fontFamily: 'Lilita', fontSize: 44, letterSpacing: 3, color: '#fff3d6', background: bg, padding: '8px 26px 6px', borderRadius: 14, border: '4px solid #1b2a45', boxShadow: '0 7px 0 #1b2a45'}}>{children}</div></div>);
const Card: React.FC<{k: string; label: string; on: number; correct?: number; top: number; icon: React.ReactNode}> = ({k, label, on, correct = 0, top, icon}) => (
  <div style={{position: 'absolute', left: 150, width: 700, top, height: 150, opacity: on, transform: `translateX(${(1 - on) * -60}px) scale(${correct ? 1.04 : 1})`, display: 'flex', alignItems: 'center', background: correct ? '#4aa564' : '#fff4dc', border: '5px solid #1b2a45', borderRadius: 26, boxShadow: '0 9px 0 #1b2a45'}}>
    <div style={{width: 120, height: 120, marginLeft: 16, borderRadius: 20, background: '#1d6a72', color: '#fff3d6', fontFamily: 'Lilita', fontSize: 84, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{k}</div>
    <div style={{marginLeft: 26, fontFamily: 'Fraunces', fontWeight: 900, fontSize: 58, color: correct ? '#fff6e2' : '#1b2a45', lineHeight: 1}}>{label}</div>
    <div style={{marginLeft: 'auto', marginRight: 26}}>{icon}</div></div>);
const Overlays: React.FC<{t: number}> = ({t}) => {
  const end = t >= 41.55 ? interpolate(t, [41.55, 41.75], [0, 1], {extrapolateRight: 'clamp'}) : 0;
  return <>
    {win(t, 0.05, 3.0, 0.15) > 0 && <Chip top={300} op={win(t, 0.05, 3.0, 0.15)}>EVERY MORNING</Chip>}
    {win(t, 4.55, 7.9) > 0 && <Chip top={300} op={win(t, 4.55, 7.9)} bg="#1d6a72">NOT MONEY · HADITH</Chip>}
    {win(t, 8.05, 12.6) > 0 && <Chip top={300} op={win(t, 8.05, 12.6)}>360 JOINTS</Chip>}
    {win(t, 12.8, 14.8) > 0 && <Chip top={300} op={win(t, 12.8, 14.8)} bg="#1d6a72">1 JOINT = 1 CHARITY</Chip>}
    {win(t, 15.0, 22.8) > 0 && <Chip top={300} op={win(t, 15.0, 22.8)}>5 WORDS OF DHIKR</Chip>}
    {win(t, 23.0, 26.9) > 0 && <Chip top={300} op={win(t, 23.0, 26.9)} bg="#1d6a72">CLEAR THE PATH</Chip>}
    {win(t, 27.15, 30.5) > 0 && <Chip top={300} op={win(t, 27.15, 30.5)}>ENJOIN GOOD · FORBID WRONG</Chip>}
    {win(t, 30.75, 37.2) > 0 && <Chip top={300} op={win(t, 30.75, 37.2)} bg="#4aa564">AWAY FROM THE FIRE</Chip>}
    {win(t, 37.45, 41.4) > 0 && <Chip top={300} op={win(t, 37.45, 41.4)}>YOUR DAY IS COUNTING</Chip>}
    {end > 0 && <div style={{position: 'absolute', left: 120, width: 760, top: 360, opacity: end, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: '#f6e2b4', border: '5px solid #1b2a45', borderRadius: 22, boxShadow: '0 10px 0 #1b2a45', padding: '18px 38px 20px', textAlign: 'center', transform: `translateY(${(1 - end) * 14}px)`}}>
        <div style={{fontFamily: 'Lilita', fontSize: 40, letterSpacing: 4, color: '#ff6a3d'}}>SOURCE</div>
        <div style={{fontFamily: 'Fraunces', fontWeight: 900, fontSize: 60, color: '#1b2a45', lineHeight: 1.1}}>Sahih Muslim 1007a<br />Book of Zakat</div></div></div>}
  </>;
};
export const Story: React.FC<{clean?: boolean}> = ({clean}) => {
  const f = useCurrentFrame(); const ref = useRef<HTMLCanvasElement>(null); const t = f / FPS;
  const [h] = useState(() => delayRender('fonts')); const [ready, setReady] = useState(false);
  useLayoutEffect(() => { Promise.all([new FontFace('Fraunces', `url(${staticFile('fonts/Fraunces.ttf')})`, {weight: '100 900'}).load(), new FontFace('Lilita', `url(${staticFile('fonts/LilitaOne-Regular.ttf')})`).load(),
    new FontFace('Sansita', `url(${staticFile('fonts/Sansita.ttf')})`, {weight: '400 900'}).load(), new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '400 700'}).load()])
    .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); setReady(true); continueRender(h); }); }, [h]);
  useLayoutEffect(() => { if (!ready) return; renderFrame(ref.current!.getContext('2d')!, t); }, [f, ready]);
  return <AbsoluteFill style={{backgroundColor: '#f3e8cf'}}><canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />
    {ready && !clean && <NoorLogo />}{ready && !clean && <Overlays t={t} />}{ready && !clean && <Captions t={t} />}</AbsoluteFill>;
};
