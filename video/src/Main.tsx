import React from 'react';
import {AbsoluteFill, useCurrentFrame, staticFile, Img, delayRender, continueRender} from 'remotion';
import TL from './timeline.json';
import {BEATS} from './beats';
import {Ctx} from './beats_act1';
import {clamp, ss, eio, eout, hash, noise, back} from './lib';

// Preload fonts deterministically so headless Chrome never flashes fallback glyphs
const fontHandle = delayRender('loadV3Fonts');
if (typeof FontFace !== 'undefined' && typeof document !== 'undefined') {
  Promise.all([
    new FontFace('Bric', `url(${staticFile('fonts/Bricolage.ttf')})`, {weight: '200 800'}).load(),
    new FontFace('Cin', `url(${staticFile('fonts/Cinzel.ttf')})`, {weight: '400 900'}).load(),
  ])
    .then((loaded) => {
      loaded.forEach((f) => (document.fonts as any).add(f));
      continueRender(fontHandle);
    })
    .catch(() => continueRender(fontHandle));
} else {
  continueRender(fontHandle);
}

type Shot = {f0: number; f1: number; beat: string; k: number; n: number; line: string; sp: string};
const shots = TL.shots as Shot[];
const words = TL.words as [string, number, number, string][];
const chapters = TL.chapters as {n: number; title: string; t: number | null}[];

const bStart: number[] = [];
const bEnd: number[] = [];
shots.forEach((s, i) => {
  bStart[i] = i > 0 && shots[i - 1].beat === s.beat ? bStart[i - 1] : s.f0;
});
for (let i = shots.length - 1; i >= 0; i--) {
  bEnd[i] = i + 1 < shots.length && shots[i + 1].beat === shots[i].beat ? bEnd[i + 1] : shots[i].f1;
}

const setOf = (b: string) => (BEATS[b] ?? BEATS.shepherd_dusk).set;
const sceneIdx: number[] = [];
{
  let n = 0;
  shots.forEach((s, i) => {
    if (i > 0 && setOf(s.beat) !== setOf(shots[i - 1].beat)) n++;
    sceneIdx[i] = n;
  });
}

const NAMES: Record<string, [string, string]> = {
  M: ['HIS MOTHER', '#2b58c8'],
  J: ['JURAYJ', '#cc7a18'],
  W: ['THE WOMAN', '#b81d34'],
  NM: ['THE MOTHER', '#198b68'],
  SG: ['THE SLAVE GIRL', '#2c82b8'],
  C: ['THE CROWD', '#a84424'],
};

type Gp = {s: number; e: number; sp: string; w: [string, number, number][]};
const groups: Gp[] = [];
{
  let cur: typeof words = [];
  const flush = () => {
    if (cur.length) groups.push({s: cur[0][1], e: cur[cur.length - 1][2], sp: cur[0][3], w: cur.map((x) => [x[0], x[1], x[2]])});
    cur = [];
  };
  for (const w of words) {
    if (cur.length && (cur[0][3] !== w[3] || w[1] - cur[cur.length - 1][2] > 0.45)) flush();
    cur.push(w);
    const len = cur.map((x) => x[0]).join(' ').length;
    if (/[.!?:;]$/.test(w[0]) || (/,$/.test(w[0]) && len > 20) || len > 38) flush();
  }
  flush();
}

const find = <T extends {f0: number}>(arr: T[], f: number) => {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (arr[m].f0 <= f) lo = m;
    else hi = m - 1;
  }
  return lo;
};

const KEY = /^(mother|mother's|Jurayj|Jurayj's|prayer|three|third|baby|newborn|tower|axes|gold|mud|tyrant|answered|shepherd|father|innocence|pure|sin|chains|adultery)/i;
const MOVES = [[0, 0, 0.14], [180, 0, 0.06], [-180, 0, 0.06], [0, -110, 0.08], [0, 0, -0.12], [140, -65, 0.1], [-140, 45, 0.09]];
export const lineSeed = (line: string) => Math.floor(hash((parseFloat(line) || line.charCodeAt(1) * 3.3) + 0.37) * 1000);

export const renderShot = (si: number, f: number) => {
  const sh = shots[si];
  const def = BEATS[sh.beat] ?? BEATS.shepherd_dusk;
  const t = f / 30;
  const sd = lineSeed(sh.line);
  const st = clamp((f - sh.f0) / Math.max(1, sh.f1 - sh.f0), 0, 1.2);
  const base = def.cams[(sh.k + sd) % def.cams.length];
  const mv = MOVES[(si * 5 + sd) % MOVES.length];
  const e = st * 0.55 + eio(st) * 0.45 - 0.5;
  const c0: Ctx = {t, lt: (f - bStart[si]) / 30, st, k: sh.k, n: sh.n, line: sh.line, sd, dur: (bEnd[si] - bStart[si]) / 30, L: () => null};
  const tr = def.track ? def.track(c0) : null;
  const z = base[2] * (1 + mv[2] * e);
  const cx = (tr ? tr[0] : base[0]) + (mv[0] * e) / Math.sqrt(base[2]) + 4 * noise(t * 0.6, 1);
  const cy = (tr ? base[1] + tr[1] : base[1]) + (mv[1] * e) / Math.sqrt(base[2]) + 3 * noise(t * 0.7, 2);
  const L = (d: number, ch: React.ReactNode, key?: string) => {
    const zz = 1 + (z - 1) * Math.pow(d, 0.9);
    return (
      <g key={key} transform={`translate(960,540) scale(${zz.toFixed(4)}) translate(${(-cx * d).toFixed(2)},${(-cy * d).toFixed(2)})`}>
        {ch}
      </g>
    );
  };
  const c: Ctx = {...c0, L};
  return {
    el: <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>{def.R(c)}</svg>,
    ui: def.U ? def.U(c) : null,
  };
};

export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const si = find(shots, f);
  const sh = shots[si];
  const {el, ui} = renderShot(si, f);

  const inSc = si > 0 && sceneIdx[si] !== sceneIdx[si - 1];
  const outSc = si + 1 < shots.length && sceneIdx[si + 1] !== sceneIdx[si];
  const kind = sceneIdx[si] % 3;
  const kindOut = sceneIdx[Math.min(si + 1, shots.length - 1)] % 3;
  const fi = f - sh.f0;
  const fo = sh.f1 - f;
  let tf = '';
  let flt = '';
  let flash = 0;
  if (inSc && fi < 8) {
    const u = 1 - eout(fi / 8);
    if (kind === 0) { tf = `translateX(${u * 380}px) skewX(${-u * 6}deg)`; flt = `blur(${u * 10}px)`; }
    else if (kind === 1) { tf = `scale(${1 + u * 0.18})`; flt = `blur(${u * 8}px)`; }
    else flash = u * 0.85;
  }
  if (outSc && fo <= 7) {
    const u = 1 - fo / 7;
    const u2 = u * u;
    if (kindOut === 0) { tf = `translateX(${-u2 * 380}px) skewX(${u2 * 6}deg)`; flt = `blur(${u2 * 10}px)`; }
    else if (kindOut === 1) { tf = `scale(${1 + u2 * 0.24})`; flt = `blur(${u2 * 8}px)`; }
    else flash = Math.max(flash, u2 * 0.85);
  }

  const ch = chapters.find((x) => x.t !== null && t >= x.t! - 0.5 && t < x.t! + 2.4);
  const chA = ch ? clamp(Math.min((t - ch.t! + 0.5) / 0.4, (ch.t! + 2.4 - t) / 0.45)) : 0;
  const g = groups.find((x) => t >= x.s - 0.08 && t <= x.e + 0.28);

  return (
    <AbsoluteFill style={{background: '#111026', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: tf || undefined, filter: flt || undefined}}>{el}</AbsoluteFill>
      {ui}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(10,8,28,0) 56%, rgba(10,8,28,0.48) 100%)'}} />
      <Img src={staticFile('tex/paper.png')} style={{position: 'absolute', width: 1920, height: 1080, opacity: 0.08, mixBlendMode: 'multiply'}} />
      <Img src={staticFile('tex/grain.png')} style={{position: 'absolute', width: 1920, height: 1080, opacity: 0.04, mixBlendMode: 'overlay'}} />
      {flash > 0 && <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #fff8e0, #ffd27a 55%, #ff9a5a)', opacity: flash}} />}

      {/* Authenticity badge inside Cold Open */}
      {t > 2.2 && t < 11.5 && (
        <div style={{position: 'absolute', top: 48, left: 60, opacity: ss(2.2, 2.6, t) * (1 - ss(11.0, 11.5, t)), display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'Bric', fontWeight: 800, fontSize: 25, letterSpacing: 3, color: '#fff7e0'}}>
          <span style={{background: '#a83620', padding: '7px 16px', borderRadius: 10, boxShadow: '0 4px 14px rgba(0,0,0,0.4)'}}>TRUE STORY</span>
          <span style={{textShadow: '0 2px 10px rgba(0,0,0,0.85)'}}>SAHIH MUSLIM 2550 · SAHIH AL-BUKHARI 3436</span>
        </div>
      )}

      {/* Chapter Title Card */}
      {ch && (
        <div style={{position: 'absolute', inset: 0, opacity: chA, background: `rgba(14,10,34,${0.56 * chA})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{fontFamily: 'Bric', fontWeight: 800, fontSize: 28, letterSpacing: 14, color: '#ffd27a', transform: `translateY(${(1 - eout(chA)) * -18}px)`}}>
            {`CHAPTER ${ch.n}`}
          </div>
          <div style={{height: 8, width: 140 + 500 * eout(clamp((t - ch.t! + 0.3) / 0.6)), background: 'linear-gradient(90deg,#d85a3a,#ffb347)', borderRadius: 6, margin: '16px 0 22px'}} />
          <div style={{fontFamily: 'Cin', fontWeight: 700, fontSize: 88, color: '#fff7e6', textAlign: 'center', maxWidth: 1560, lineHeight: 1.12, textShadow: '0 6px 0 #7a261a, 0 16px 40px rgba(10,8,30,0.75)', transform: `scale(${0.94 + 0.06 * back(clamp((t - ch.t! + 0.5) / 0.55))})`}}>
            {ch.title}
          </div>
        </div>
      )}

      {/* High-Contrast Storyboard Pill Subtitles (Upcoming words >= 0.90 opacity on dark pill — zero ghost text!) */}
      {g && !ch && (
        <div style={{position: 'absolute', bottom: 48, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 60px'}}>
          {g.sp !== 'N' && (
            <div style={{fontFamily: 'Bric', fontWeight: 800, fontSize: 24, letterSpacing: 5, color: '#fff', background: NAMES[g.sp]?.[1] ?? '#333', padding: '5px 20px', borderRadius: 24, marginBottom: 10, boxShadow: '0 4px 14px rgba(0,0,0,0.4)'}}>
              {NAMES[g.sp]?.[0] ?? ''}
            </div>
          )}
          <div style={{maxWidth: 1480, textAlign: 'center', fontFamily: 'Bric', fontWeight: 800, fontSize: g.sp === 'N' ? 48 : 52, lineHeight: 1.24, fontStyle: g.sp === 'N' ? 'normal' : 'italic', background: 'rgba(12, 10, 28, 0.80)', padding: '12px 30px', borderRadius: 20, border: '1.5px solid rgba(255, 212, 120, 0.25)', boxShadow: '0 10px 30px rgba(0,0,0,0.45)'}}>
            {g.w.map(([w, s], k) => {
              const on = t >= s - 0.03;
              const cur = on && (k + 1 >= g.w.length || t < g.w[k + 1][1] - 0.03);
              const isKey = KEY.test(w);
              const pop = on ? back(clamp((t - s + 0.03) / 0.15)) : 0;
              const col = isKey ? '#ffb84d' : cur ? '#ffe17d' : on ? '#ffffff' : '#e4e0d8';
              return (
                <span
                  key={k}
                  style={{
                    display: 'inline-block',
                    marginRight: k === g.w.length - 1 ? 0 : 12,
                    color: col,
                    opacity: on ? 1 : 0.90,
                    transform: `translateY(${cur ? -3 : (1 - pop) * 3}px) scale(${cur ? 1.02 : 1})`,
                    textShadow: '0 2px 6px rgba(0,0,0,0.85)',
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
