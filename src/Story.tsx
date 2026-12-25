// 2026-12-25 QUIZ Short "Companions of the Elephant" (Quran 105): canvas scene + DOM chrome (QUIZ chip, A/B/C cards, 3-2-1 ring, answer stamp, captions, source plate), NOOR badge.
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
const KEY = /^(army|elephants?|birds?|stones|clay|straw|astray|destroy|destroyed|Kaaba|Abraha|mountains|answer)/i;
const CAP_END = 54.1;
const QUIET = (t: number) => t > 4.85 && t < 12.8;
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
const IconFlood = <svg width="90" height="70"><path d="M0 30 Q15 10 30 30 T60 30 T90 30 V60 H0Z" fill="#1d6a72" /><path d="M0 48 Q15 30 30 48 T60 48 T90 48" stroke="#fff4dc" strokeWidth="5" fill="none" /></svg>;
const IconPlague = <svg width="90" height="70"><circle cx="45" cy="35" r="20" fill="#6a8a2a" />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <line key={i} x1={45 + 20 * Math.cos(i * 0.785)} y1={35 + 20 * Math.sin(i * 0.785)} x2={45 + 32 * Math.cos(i * 0.785)} y2={35 + 32 * Math.sin(i * 0.785)} stroke="#6a8a2a" strokeWidth="6" strokeLinecap="round" />)}</svg>;
const IconBird = <svg width="90" height="70"><path d="M5 40 Q25 5 45 38 Q65 5 85 40 Q65 28 45 50 Q25 28 5 40Z" fill="#ff6a3d" /></svg>;
const Overlays: React.FC<{t: number}> = ({t}) => {
  const end = t >= 53.95 ? interpolate(t, [53.95, 54.15], [0, 1], {extrapolateRight: 'clamp'}) : 0;
  const cd = t >= 9.5 && t < 12.8; const k = (t - 9.6) / 3.0; const n = 3 - Math.floor(Math.max(0, t - 9.6) / 1.0);
  const stamp = t >= 12.85 && t < 15.5 ? interpolate(t, [12.85, 13.0, 13.1], [1.6, 0.92, 1], {extrapolateRight: 'clamp'}) : 0;
  const q = win(t, 0, 12.8, 0.1); const ans = t >= 12.8;
  return <>
    {q > 0 && <Chip top={300} op={t < 0.1 ? 1 : q}>QUIZ · WHAT STOPPED IT?</Chip>}
    {t >= 4.85 && t < 12.85 && <>
      <Card k="A" label="A flood" on={clamp((t - 5.0) / 0.25)} top={620} icon={IconFlood} />
      <Card k="B" label="A plague" on={clamp((t - 6.2) / 0.25)} top={810} icon={IconPlague} />
      <Card k="C" label="Tiny birds" on={clamp((t - 7.5) / 0.25)} top={1000} icon={IconBird} /></>}
    {cd && <div style={{position: 'absolute', left: 540 - 90, top: 400, width: 180, height: 180}}>
      <svg width="180" height="180"><circle cx="90" cy="90" r="78" fill="#1b2a45" stroke="#f3d38a" strokeWidth="6" /><circle cx="90" cy="90" r="66" fill="none" stroke="#ffc83d" strokeWidth="14" strokeDasharray={`${2 * Math.PI * 66}`} strokeDashoffset={`${2 * Math.PI * 66 * Math.min(1, Math.max(0, k))}`} transform="rotate(-90 90 90)" /></svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Lilita', fontSize: 104, color: '#fff3d6', transform: `scale(${1 + 0.25 * Math.max(0, 1 - ((t - 9.6) % 1.0) / 0.2)})`}}>{Math.max(1, n)}</div></div>}
    {stamp > 0 && <div style={{position: 'absolute', left: 120, width: 760, top: 330, display: 'flex', justifyContent: 'center', transform: `scale(${stamp})`}}>
      <div style={{fontFamily: 'Lilita', fontSize: 84, color: '#fff3d6', background: '#3f8a3a', padding: '6px 34px 2px', borderRadius: 18, border: '5px solid #1b2a45', boxShadow: '0 8px 0 #1b2a45', transform: 'rotate(-4deg)'}}>✓ ANSWER: C</div></div>}
    {ans && win(t, 15.65, 24.7) > 0 && <Chip top={300} op={win(t, 15.65, 24.7)} bg="#1d6a72">QURAN 105 · THE ELEPHANT</Chip>}
    {win(t, 39.3, 43.8) > 0 && <Chip top={300} op={win(t, 39.3, 43.8)} bg="#1d6a72">QURAN 105:2</Chip>}
    {win(t, 43.95, 46.8) > 0 && <Chip top={300} op={win(t, 43.95, 46.8)} bg="#1d6a72">QURAN 105:5</Chip>}
    {end > 0 && <div style={{position: 'absolute', left: 120, width: 760, top: 360, opacity: end, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: '#f6e2b4', border: '5px solid #1b2a45', borderRadius: 22, boxShadow: '0 10px 0 #1b2a45', padding: '18px 38px 20px', textAlign: 'center', transform: `translateY(${(1 - end) * 14}px)`}}>
        <div style={{fontFamily: 'Lilita', fontSize: 40, letterSpacing: 4, color: '#ff6a3d'}}>SOURCE</div>
        <div style={{fontFamily: 'Fraunces', fontWeight: 900, fontSize: 60, color: '#1b2a45', lineHeight: 1.1}}>Qur'an 105<br />Surat al-Fil</div></div></div>}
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
