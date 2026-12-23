// 2026-12-24 ANTS Short (guess-the-ending): stained-glass canvas + DOM captions/overlays, NOOR badge, countdown 3-2-1, end card.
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
const CAP_FS = 66, MAXW = 750, MAXC = 22;
let mctx: CanvasRenderingContext2D | null = null;
const tw = (s: string) => { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); mctx!.font = `800 ${CAP_FS}px Cinzel`; return mctx!.measureText(s).width; };
const linesOf = (ws: Wd[]) => { const L: Wd[][] = [[]]; ws.forEach((w) => { const cur = L[L.length - 1]; const s = [...cur, w].map((x) => x.w).join(' '); if (cur.length && (s.length > MAXC || tw(s) > MAXW)) L.push([w]); else cur.push(w); }); return L; };
let PAGES: Wd[][] | null = null;
const pages = () => { if (PAGES) return PAGES; const out: Wd[][] = []; let cur: Wd[] = [];
  WORDS.forEach((w, i) => { const nx = WORDS[i + 1]; const tryCur = [...cur, w];
    if (cur.length && linesOf(tryCur).length > 2) { out.push(cur); cur = [w]; } else cur = tryCur;
    const strong = /[.!?:…]$/.test(w.w); const comma = /[,;]$/.test(w.w) && cur.map((x) => x.w).join(' ').length > 12;
    if (!nx || strong || comma || nx.s - w.e > 0.35) { out.push(cur); cur = []; } });
  PAGES = out; return out; };
const KEY = /^(ant|prophet|burned|burn|colony|nation|bit|fire|allah|revelation|glorifies|dwelling|bags|enough|smallest)/i;
const CAP_END = 55.5;
const Captions: React.FC<{t: number}> = ({t}) => {
  if (t < 0.05 || t >= CAP_END) return null; const P = pages();
  const idx = P.findIndex((c, i) => { const nx = P[i + 1]; const end = nx ? Math.min(nx[0].s - 0.04, c[c.length - 1].e + 0.7) : Math.min(c[c.length - 1].e + 0.35, CAP_END); return t >= c[0].s - 0.08 && t < end; });
  if (idx < 0) return null; const c = P[idx]; const lines = linesOf(c);
  const pop = interpolate(t - (c[0].s - 0.08), [0, 0.08, 0.17], [0.84, 1.04, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 115, width: 750, bottom: 1920 - 1180, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{transform: `scale(${pop})`, transformOrigin: '50% 100%', textAlign: 'center', fontFamily: 'Cinzel', fontWeight: 800, fontSize: CAP_FS, lineHeight: 1.1, color: '#fff3d6',
      WebkitTextStroke: '13px #120c18', paintOrder: 'stroke fill', textShadow: '0 6px 0 #120c18, 0 12px 26px rgba(0,0,0,.55)'}}>
      {lines.map((ln, li) => <div key={li} style={{whiteSpace: 'nowrap'}}>{ln.map((w, i) => { const on = t >= w.s - 0.05; const act = on && t < w.e + 0.06; const k = KEY.test(w.w);
        return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{display: 'inline-block', opacity: on ? 1 : 0.9, color: act ? '#ffbf3c' : k ? '#ffd98a' : '#fff3d6', transform: act ? 'translateY(-4px)' : undefined}}>{w.w}</span></React.Fragment>; })}</div>)}
    </div></div>;
};
const win = (t: number, a: number, b: number, f = 0.2) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
// stained-glass plaque: dark lead frame, jewel fill, thin gold inner line
const Plaque: React.FC<{top: number; op: number; lines: [string, number, string][]; fill?: string; dy?: number}> = ({top, op, lines, fill = '#241335', dy = 0}) => (
  <div style={{position: 'absolute', left: 90, width: 800, top: top + dy, opacity: op, display: 'flex', justifyContent: 'center'}}>
    <div style={{background: fill, border: '6px solid #120c18', outline: '2px solid #e8b64a', outlineOffset: -12, padding: '16px 38px 18px', boxShadow: '0 0 40px rgba(255,170,60,0.45), 0 9px 0 rgba(18,12,24,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {lines.map(([s, fs, col], i) => <div key={i} style={{fontFamily: 'Cinzel', fontWeight: 800, fontSize: fs, lineHeight: 1.08, letterSpacing: fs < 50 ? 5 : 2, color: col, whiteSpace: 'nowrap'}}>{s}</div>)}
    </div></div>);
const Countdown: React.FC<{t: number}> = ({t}) => { const a = 27.9, n = Math.min(2, Math.floor((t - a) / 1.0)); if (t < a || t >= 30.95) return null; const u = (t - a) % 1.0; const digit = 3 - n;
  const sc = interpolate(u, [0, 0.12, 0.4], [1.5, 0.96, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 0, width: W, top: 560, display: 'flex', justifyContent: 'center'}}>
    <div style={{position: 'relative', width: 340, height: 340, transform: `scale(${sc})`}}>
      <svg width={340} height={340} viewBox="0 0 340 340" style={{position: 'absolute', filter: 'drop-shadow(0 0 22px rgba(255,170,60,0.8))'}}>
        <circle cx={170} cy={170} r={150} fill="rgba(18,12,24,0.72)" stroke="#120c18" strokeWidth={14} /><circle cx={170} cy={170} r={150} fill="none" stroke="#e8b64a" strokeWidth={8} strokeDasharray={`${(1 - u) * 942} 942`} transform="rotate(-90 170 170)" strokeLinecap="round" /></svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Sansita', fontWeight: 800, fontSize: 210, color: '#fff3d6', WebkitTextStroke: '10px #120c18', paintOrder: 'stroke fill'}}>{digit}</div></div></div>; };
const Overlays: React.FC<{t: number}> = ({t}) => {
  const end = t >= 55.45 ? interpolate(t, [55.45, 55.65], [0, 1], {extrapolateRight: 'clamp'}) : 0; const hook = win(t, 0, 2.7, 0.12);
  return <>
    {hook > 0 && <Plaque top={292} op={t < 0.1 ? 1 : hook} dy={t < 0.25 ? (1 - t / 0.25) * -14 : 0} lines={[['ONE ANT.', 74, '#fff3d6'], ['ONE COLONY.', 74, '#ffbf3c']]} fill="#3a1228" />}
    {win(t, 2.7, 4.0) > 0 && <Plaque top={300} op={win(t, 2.7, 4.0)} lines={[['GUESS THE ENDING', 46, '#fff3d6']]} />}
    {win(t, 26.2, 31.0) > 0 && <Plaque top={296} op={win(t, 26.2, 31.0)} lines={[['WHAT DID', 50, '#fff3d6'], ['ALLAH SAY?', 84, '#ffbf3c']]} fill="#1c1a45" />}
    <Countdown t={t} />
    {win(t, 31.0, 33.4, 0.25) > 0 && <Plaque top={310} op={win(t, 31.0, 33.4, 0.25)} lines={[['THE ANSWER', 52, '#ffbf3c']]} fill="#1c3a2a" />}
    {end > 0 && <Plaque top={330} op={end} dy={(1 - end) * 14} lines={[['SOURCES', 40, '#ffbf3c'], ['SAHIH AL-BUKHARI 3319', 52, '#fff3d6'], ['SAHIH MUSLIM 2241', 52, '#fff3d6']]} fill="#241335" />}
  </>;
};
export const Story: React.FC<{clean?: boolean}> = ({clean}) => {
  const f = useCurrentFrame(); const ref = useRef<HTMLCanvasElement>(null); const t = f / FPS;
  const [h] = useState(() => delayRender('fonts')); const [ready, setReady] = useState(false);
  useLayoutEffect(() => { Promise.all([new FontFace('Cinzel', `url(${staticFile('fonts/Cinzel.ttf')})`, {weight: '400 900'}).load(), new FontFace('Sansita', `url(${staticFile('fonts/Sansita.ttf')})`, {weight: '800'}).load(),
    new FontFace('NoorSerif', `url(${staticFile('fonts/LibreCaslon.ttf')})`, {weight: '400 700'}).load()])
    .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); setReady(true); continueRender(h); }); }, [h]);
  useLayoutEffect(() => { if (!ready) return; renderFrame(ref.current!.getContext('2d')!, t); }, [f, ready]);
  return <AbsoluteFill style={{backgroundColor: '#120c18'}}><canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />
    {ready && !clean && <NoorLogo />}{ready && !clean && <Overlays t={t} />}{ready && !clean && <Captions t={t} />}</AbsoluteFill>;
};
