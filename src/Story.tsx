// 2026-12-24 GARDEN Short (what would you say?): watercolour canvas + DOM captions/overlays (speaker tags), NOOR badge, answer card, end card.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, staticFile, delayRender, continueRender, interpolate} from 'remotion';
import {renderFrame, DUR} from './scene';
import {W, H} from './lib';
import {NoorLogo} from './NoorLogo';
import words from './words.json';
export const FPS = 30;
export const FRAMES = Math.round(DUR * FPS);
const OFF = 0.2;
type Wd = {w: string; s: number; e: number; spk: string; p: number};
const WORDS = (words as Wd[]).map((w) => ({...w, s: w.s + OFF, e: w.e + OFF}));
const CAP_FS = 68, MAXW = 750, MAXC = 22;
let mctx: CanvasRenderingContext2D | null = null;
const tw = (s: string) => { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); mctx!.font = `800 ${CAP_FS}px Alegreya`; return mctx!.measureText(s).width; };
const linesOf = (ws: Wd[]) => { const L: Wd[][] = [[]]; ws.forEach((w) => { const cur = L[L.length - 1]; const s = [...cur, w].map((x) => x.w).join(' '); if (cur.length && (s.length > MAXC || tw(s) > MAXW)) L.push([w]); else cur.push(w); }); return L; };
let PAGES: Wd[][] | null = null;
const pages = () => { if (PAGES) return PAGES; const out: Wd[][] = []; let cur: Wd[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1]; const tryCur = [...cur, w];
    if (cur.length && linesOf(tryCur).length > 2) { out.push(cur); cur = [w]; } else cur = tryCur;
    const strong = /[.!?:…]$/.test(w.w); const comma = /[,;]$/.test(w.w) && cur.map((x) => x.w).join(' ').length > 12;
    if (!nx || strong || comma || nx.spk !== w.spk || nx.s - w.e > 0.35) { out.push(cur); cur = []; } });
  PAGES = out; return out; };
const KEY = /^(garden|gardens|allah|perish|ruin|wealth|river|ma|sha|la|quwwata|morning|partner|lord|dust|power)/i;
const CAP_END = 67.7;
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.05 || t >= CAP_END) return null; const P = pages();
  const idx = P.findIndex((c, i) => { const nx = P[i + 1]; const end = nx ? Math.min(nx[0].s - 0.04, c[c.length - 1].e + 0.7) : Math.min(c[c.length - 1].e + 0.35, CAP_END); return t >= c[0].s - 0.08 && t < end; });
  if (idx < 0) return null; const c = P[idx]; const lines = linesOf(c);
  const pop = interpolate(t - (c[0].s - 0.08), [0, 0.08, 0.17], [0.84, 1.04, 1], {extrapolateRight: 'clamp'});
  const spk = c[0].spk;
  return <div style={{position: 'absolute', left: 115, width: 750, bottom: 1920 - 1180, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {spk !== 'n' && <div style={{fontFamily: 'Sansita', fontWeight: 800, fontSize: 38, letterSpacing: 4, color: '#fff7e6', background: spk === 'rich' ? '#b86a1c' : '#2f4688', padding: '2px 22px 4px', marginBottom: 10, borderRadius: 8, border: '3px solid #2a1f33', boxShadow: '0 4px 0 #2a1f33'}}>{spk === 'rich' ? 'THE OWNER' : 'HIS FRIEND'}</div>}
    <div style={{transform: `scale(${pop})`, transformOrigin: '50% 100%', textAlign: 'center', fontFamily: 'Alegreya', fontWeight: 800, fontSize: CAP_FS, lineHeight: 1.1, color: '#fff8e8', fontStyle: 'italic',
      WebkitTextStroke: '13px #2a1f33', paintOrder: 'stroke fill', textShadow: '0 6px 0 #2a1f33, 0 12px 26px rgba(0,0,0,.45)'}}>
      {lines.map((ln, li) => <div key={li} style={{whiteSpace: 'nowrap'}}>{ln.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{display: 'inline-block', opacity: on ? 1 : 0.9, color: act ? '#ffc247' : k ? '#ffe2a0' : '#fff8e8', transform: act ? 'translateY(-4px)' : undefined}}>{w.w}</span></React.Fragment>; })}</div>)}
    </div></div>;
};
const win = (t: number, a: number, b: number, f = 0.2) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
// watercolour paper tag: cream card with a pigment-pooled teal-brown border and a coloured wash corner
const Plaque: React.FC<{top: number; op: number; lines: [string, number, string][]; fill?: string; dy?: number}> = ({top, op, lines, fill = '#f6ecd6', dy = 0}) => (
  <div style={{position: 'absolute', left: 90, width: 800, top: top + dy, opacity: op, display: 'flex', justifyContent: 'center'}}>
    <div style={{position: 'relative', background: fill, border: '5px solid #2a1f33', borderRadius: 14, padding: '16px 38px 18px', boxShadow: '0 8px 0 rgba(42,31,51,0.55), 0 0 36px rgba(255,214,140,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {lines.map(([s, fs, col], i) => <div key={i} style={{fontFamily: 'Alegreya', fontWeight: 800, fontStyle: fs >= 60 ? 'normal' : 'italic', fontSize: fs, lineHeight: 1.05, letterSpacing: fs < 50 ? 4 : 1, color: col, whiteSpace: 'nowrap'}}>{s}</div>)}
      <div style={{position: 'absolute', left: -14, top: -14, width: 38, height: 38, borderRadius: 19, background: '#4aa0c8', border: '4px solid #2a1f33'}} />
    </div></div>);
const Overlays: React.FC<{t: number}> = ({t}) => {
  const end = t >= 67.65 ? interpolate(t, [67.65, 67.85], [0, 1], {extrapolateRight: 'clamp'}) : 0; const hook = win(t, 0, 2.3, 0.12);
  const ans = win(t, 60.7, 67.5, 0.3); const phrase = win(t, 34.6, 38.9, 0.3);
  return <>
    {hook > 0 && <Plaque top={292} op={t < 0.1 ? 1 : hook} dy={t < 0.25 ? (1 - t / 0.25) * -14 : 0} lines={[['YOU OWN THIS', 58, '#2a1f33'], ['GARDEN.', 96, '#2f7a4a']]} />}
    {win(t, 2.3, 5.1) > 0 && <Plaque top={292} op={win(t, 2.3, 5.1)} lines={[['WHAT DO YOU', 54, '#2a1f33'], ['SAY INSIDE?', 92, '#b86a1c']]} fill="#f6ecd6" />}
    {phrase > 0 && <Plaque top={310} op={phrase} lines={[['MA SHA ALLAH', 84, '#2f7a4a'], ['LA QUWWATA ILLA BILLAH', 44, '#2a1f33']]} fill="#fbf1d8" />}
    {ans > 0 && <Plaque top={292} op={ans} lines={[['THE ANSWER', 40, '#b86a1c'], ['MA SHA ALLAH', 84, '#2f7a4a'], ['LA QUWWATA ILLA BILLAH', 44, '#2a1f33']]} fill="#fbf1d8" />}
    {end > 0 && <Plaque top={330} op={end} dy={(1 - end) * 14} lines={[['SOURCE', 40, '#b86a1c'], ['QUR\u2019AN 18:32\u201344', 62, '#2a1f33'], ['SURAH AL-KAHF', 44, '#2f7a4a']]} />}
  </>;
};
export const Story: React.FC<{clean?: boolean}> = ({clean}) => {
  const f = useCurrentFrame(); const ref = useRef<HTMLCanvasElement>(null); const t = f / FPS;
  const [h] = useState(() => delayRender('fonts')); const [ready, setReady] = useState(false);
  useLayoutEffect(() => { Promise.all([new FontFace('Alegreya', `url(${staticFile('fonts/Alegreya.ttf')})`, {weight: '400 900'}).load(), new FontFace('Sansita', `url(${staticFile('fonts/Sansita.ttf')})`, {weight: '800'}).load(),
    new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '400 700'}).load()])
    .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); setReady(true); continueRender(h); }); }, [h]);
  useLayoutEffect(() => { if (!ready) return; renderFrame(ref.current!.getContext('2d')!, t); }, [f, ready]);
  return <AbsoluteFill style={{backgroundColor: '#f4ecdc'}}><canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />
    {ready && !clean && <NoorLogo />}{ready && !clean && <Overlays t={t} />}{ready && !clean && <Captions t={t} />}</AbsoluteFill>;
};
