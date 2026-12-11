import React from 'react';
import {Figure, POSE, walk, pray, blend, LOOKS, crowdLook, Bundle, figJoints} from './rig';
import {PAL, Light, Sky, Ridge, Tower, House, Dust, Debris, Rays, Motes, Rings} from './env';
import {clamp, lerp, ss, eio, hash, mix} from './lib';
import {Beat, Ctx, GY, TX, valley, fg, cell, PRL, TagLine, ether} from './beats_act1';

// Desynchronized multi-phase crowd ring (ZERO identical clone bowing/pumping!)
const asyncCrowd = (
  c: Ctx, n: number, cx: number,
  o: {raise?: number; lean?: number; skip?: number[]; s?: number; spread?: number; look?: number} = {},
) => (
  <>
    {[...Array(n)].map((_, i) => {
      if (o.skip?.includes(i)) return null;
      const side = i % 2 ? 1 : -1;
      const ph = hash(i * 3.7 + 1) * 6.28;
      const spd = 2.6 + hash(i * 5.1 + 2) * 2.4;
      const x = cx + side * (210 + Math.floor(i / 2) * 118 * (o.spread ?? 1)) + (hash(i) - 0.5) * 48;
      const up = (o.raise ?? 0) * (0.45 + 0.55 * Math.sin(c.t * spd + ph));
      const ln = (o.lean ?? 0) * (7 + hash(i * 2.3) * 8);
      return (
        <Figure
          key={i}
          x={x}
          y={GY + 20 + (i % 3) * 22 - Math.floor(i / 2) * 6}
          s={(o.s ?? 0.95) * (0.94 + hash(i * 7.3) * 0.12)}
          f={-side}
          look={crowdLook(i + (o.look ?? 0))}
          pose={{...POSE.stand, torso: ln, head: -4 + Math.sin(c.t * 2 + ph) * 5, shN: 12 + up * 140, elN: 12 + up * 22, shF: 6 + up * 36, elF: 28}}
          holdN={i % 3 === 0 ? 'axe' : i % 3 === 1 ? 'spade' : 'stick'}
          t={c.t}
          light={PAL.ruin.light}
          cast={0.9}
          wind={0.8 + hash(i) * 0.4}
        />
      );
    })}
  </>
);

export const B_ACT2: Record<string, Beat> = {
  mob_arming: {
    set: 'town',
    cams: [[0, -60, 1.45], [-140, -80, 1.85]],
    R: (c) => {
      const p = PAL.ruin;
      const {t, L} = c;
      return (
        <>
          {L(0.03, <Sky p={p} id={'mg_' + c.k} />, 's')}
          {L(0.3, <>{[...Array(12)].map((_, i) => <House key={i} x={-1700 + i * 300} y={156} s={0.7} p={p} seed={i + 2} t={t} dome={i % 4 === 0} />)}</>, 'h')}
          {L(1, <>
            <rect x={-3000} y={GY - 20} width={6000} height={1400} fill={mix(p.mud, '#e8d8b8', 0.35)} />
            <rect x={-700} y={GY - 260} width={1400} height={250} fill={mix(p.mud, '#fff', 0.15)} />
            {[...Array(7)].map((_, i) => {
              const tp = i * 0.42;
              const taken = c.lt > tp + 0.65;
              return taken ? null : (
                <g key={i} transform={`translate(${-420 + i * 140},${GY - 20}) rotate(${-12 + (i % 2) * 8})`}>
                  <rect x={-5} y={-170} width={10} height={170} fill="#7a4e2b" />
                  <path d={i % 2 ? 'M-5,-170 l-40,-12 q-6,24 6,42z' : 'M-14,-176 l28,0 l4,38 l-36,0z'} fill="#8f98a3" />
                </g>
              );
            })}
            {[...Array(7)].map((_, i) => {
              const tp = i * 0.42;
              const u = ss(tp, tp + 0.65, c.lt);
              const raise = ss(tp + 0.85, tp + 1.3, c.lt);
              const x = -420 + i * 140 + lerp(160, -40, u) + (i % 2 ? 30 : -20);
              return (
                <Figure
                  key={i} x={x} y={GY + 60 + (i % 3) * 20} s={0.95} f={-1} look={crowdLook(i)}
                  pose={{...POSE.stand, torso: lerp(20, -4, raise) - raise * 4 * Math.sin(t * 4.5 + i), shN: lerp(lerp(30, 140, u), 160 + 18 * Math.sin(t * 5 + i * 1.4), raise), elN: 14, head: -raise * 10}}
                  holdN={u > 0.9 ? (i % 2 ? 'axe' : 'spade') : null} t={t} light={p.light} cast={0.8}
                />
              );
            })}
            <Dust x={0} y={GY + 40} t={t} s={1.4} col={p.haze} n={6} op={0.35} />
          </>, 'm')}
        </>
      );
    },
  },
  mob_march: {
    set: 'valley',
    cams: [[0, -60, 1.25], [0, -100, 1.05]],
    track: (c) => [-580 + c.lt * 72, 0],
    R: (c) => {
      const p = PAL.ruin;
      const base = -880 + c.lt * 72;
      return (
        <>
          {valley(c, p, {sheep: 0, birds: true})}
          {c.L(1, <>
            {[...Array(14)].map((_, i) => {
              const x = base - (i % 7) * 116 - Math.floor(i / 7) * 58 + hash(i) * 44;
              const spd = 6.2 + hash(i * 2.7) * 2.2;
              return <Figure key={i} x={x} y={GY + 30 + Math.floor(i / 7) * 56 + (i % 2) * 10} s={0.86} look={crowdLook(i)} pose={{...walk(c.lt * spd + i * 1.1, 0.9), shN: 155 + Math.sin(c.t * 6.5 + i) * 14, elN: 20}} holdN={i % 2 ? 'axe' : 'spade'} t={c.t} vel={72} light={p.light} cast={0.9} />;
            })}
            <Dust x={base - 480} y={GY + 60} t={c.t} s={2.2} col={p.haze} n={9} op={0.5} spread={1.6} />
          </>, 'mob')}
          {fg(c, p)}
        </>
      );
    },
  },
  mob_call_loud: {
    set: 'valley',
    cams: [[TX - 80, -160, 1.2], [TX - 160, -40, 1.65]],
    R: (c) => {
      const p = PAL.ruin;
      return (
        <>
          {valley(c, p, {lit: 0.8})}
          {c.L(1, <>
            <g transform={`translate(${TX},${GY - 442})`}><Figure x={0} y={0} s={0.2} look={LOOKS.jurayj} pose={POSE.qiyam} t={c.t} light={p.light} /></g>
            <Rings x0={TX - 280} y0={GY - 220} x1={TX} y1={GY - 470} t={c.t} col="#fff0d0" n={6} />
            {asyncCrowd(c, 10, TX - 60, {raise: 1, spread: 0.85})}
          </>, 'mc')}
          {fg(c, p)}
        </>
      );
    },
  },
  cell_mob_outside: {
    set: 'cell',
    cams: [[0, 20, 1.5], [40, -20, 1.85]],
    R: (c) => <>{cell(c, {mob: true})}{c.L(1, <Figure x={20} y={GY + 30} s={1.15} look={LOOKS.jurayj} pose={POSE.qiyam} t={c.t} light={PRL} cast={-0.9} />, 'j')}</>,
  },
  ruin_axes_real: {
    set: 'ruin',
    cams: [[TX - 120, -40, 1.7], [TX - 40, 20, 2.2]],
    R: (c) => {
      const p = PAL.ruin;
      const dmg = clamp(0.15 + (c.lt / Math.max(3, c.dur)) * 0.45);
      const men = [{x: TX - 140, ph: 0}, {x: TX - 305, ph: 0.42}, {x: TX + 175, ph: 0.82, f: -1}];
      let shake = 0;
      const parts = men.map((m, i) => {
        const u = (((c.t + m.ph) / 0.92) % 1 + 1) % 1;
        const a = u < 0.55 ? lerp(70, 205, eio(u / 0.55)) : u < 0.7 ? lerp(205, 58, (u - 0.55) / 0.15) : lerp(58, 70, (u - 0.7) / 0.3);
        const last = Math.floor((c.t + m.ph) / 0.92) * 0.92 - m.ph + 0.68 * 0.92;
        if (c.t - last >= 0 && c.t - last < 0.22) shake = Math.max(shake, 1 - (c.t - last) / 0.22);
        return (
          <React.Fragment key={i}>
            <Figure x={m.x} y={GY + 40 + i * 6} s={1} f={(m as any).f ?? 1} look={crowdLook(i * 2)} pose={{...POSE.stand, hipN: 14, hipF: -14, torso: u < 0.55 ? -6 : 18, shN: a, elN: 14, shF: clamp(a * 0.35, -10, 65), elF: 28}} holdN="axe" t={c.t} light={p.light} cast={0.8} />
            <Debris x={TX + ((m as any).f ? 58 : -58)} y={GY - 80 - i * 25} t={c.t} t0={last} n={6} col={p.mud} seed={i * 11 + Math.floor(last)} gy={120} />
          </React.Fragment>
        );
      });
      return <>{valley(c, p, {dmg, shake, lit: 0.2, dustAmt: 0.4})}{c.L(1, <>{asyncCrowd(c, 6, TX, {raise: 0.8, skip: [0, 1], spread: 1.4, look: 5})}{parts}</>, 'ax')}{fg(c, p)}</>;
    },
  },
  // TRUE tower collapse into jagged waist-high ruins + broad fallen bricks!
  ruin_collapse_real: {
    set: 'ruin',
    cams: [[TX, -160, 1.15], [TX - 80, -210, 1.45]],
    R: (c) => {
      const p = PAL.ruin;
      const rb = clamp(0.15 + (c.lt / Math.max(2, c.dur)) * 0.85);
      return (
        <>
          {valley(c, p, {dmg: 0.85, rubble: rb, shake: 0.6, lit: 0, dustAmt: 0.85})}
          {c.L(1, <>{[0, 1, 2, 3, 4].map((k) => <Debris key={k} x={TX + (k - 2) * 32} y={GY - 420 + k * 40} t={c.t} t0={Math.floor(c.t / 0.65) * 0.65 - k * 0.14} n={6} col={p.mud} seed={k * 5 + Math.floor(c.t / 0.65)} gy={420} />)}<Dust x={TX} y={GY - 40} t={c.t} s={2.6} col={p.haze} n={12} op={0.75} spread={1.4} />{asyncCrowd(c, 8, TX, {raise: 0.2, lean: -1.4, spread: 1.5})}</>, 'co')}
          {fg(c, p)}
        </>
      );
    },
  },
  ruin_drag_real: {
    set: 'ruin',
    cams: [[0, -40, 1.6]],
    track: (c) => [TX - 280 - c.lt * 55, 0],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 260 - c.lt * 55;
      const J = {x: jx, y: GY + 40, s: 1, f: -1, look: LOOKS.jurayj, pose: {...walk(c.lt * 4.5, 0.5), torso: -12, head: 18}, t: c.t};
      const jj = figJoints(J as any);
      return (
        <>
          {valley(c, p, {dmg: 0.9, rubble: 1.0, lit: 0, dustAmt: 0.5})}
          {c.L(1, <>
            <Figure {...J} light={p.light} cast={0.8} vel={-55} />
            <Figure x={jx - 130} y={GY + 46} s={1} f={-1} look={crowdLook(2)} pose={{...walk(c.lt * 6, 0.8), torso: 18}} aimFW={[jj.N[0] - 10, jj.N[1] + 50]} t={c.t} vel={-55} light={p.light} cast={0.8} />
            <Figure x={jx - 76} y={GY + 70} s={1.02} f={-1} look={crowdLook(5)} pose={{...walk(c.lt * 6 + 2, 0.8), torso: 16}} aimFW={[jj.N[0] + 10, jj.N[1] + 58]} t={c.t} vel={-55} light={p.light} cast={0.8} />
            <Dust x={jx} y={GY + 50} t={c.t} s={1.2} col={p.haze} n={6} op={0.5} />
          </>, 'dr')}
          {fg(c, p)}
        </>
      );
    },
  },
  ruin_beat_stand: {
    set: 'ruin',
    cams: [[TX - 250, -30, 1.8], [TX - 250, 20, 2.2]],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 250;
      const J = {x: jx, y: GY + 40, s: 1, look: LOOKS.jurayj, pose: {...POSE.stand, torso: -8, head: 14, shN: 130, elN: 55, shF: 120, elF: 65}, t: c.t};
      const jj = figJoints(J as any);
      return (
        <>
          {valley(c, p, {dmg: 0.9, rubble: 1.0, lit: 0, dustAmt: 0.55})}
          {c.L(1, <>
            {[-1, 1].map((sd, i) => <Figure key={i} x={jx + sd * 130 - sd * (0.5 + 0.5 * Math.sin(c.t * 4 + i * 2)) * 24} y={GY + 40 + i * 6} s={1} f={-sd as any} look={crowdLook(i + 1)} pose={{...POSE.stand, torso: 16, hipN: 14, hipF: -12}} aimNW={[jj.N[0] + sd * 16, jj.N[1] + 44]} t={c.t} light={p.light} cast={0.8} />)}
            <Figure {...J} light={p.light} cast={0.8} />
            {asyncCrowd(c, 6, jx, {raise: 0.9, skip: [0, 1], spread: 1.5, look: 4})}
          </>, 'bt')}
          {fg(c, p)}
        </>
      );
    },
  },
  // Woman holds ONLY newborn baby (NO shovel!), Jurayj stands amidst rubble
  ruin_accuse_real: {
    set: 'ruin',
    cams: [[TX - 180, -40, 1.5], [TX - 60, -60, 1.9]],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 280;
      const wf = {x: jx + 480, y: GY + 34, s: 1, f: -1, look: LOOKS.woman, pose: {...POSE.stand, head: 14}, t: c.t};
      const wj = figJoints(wf as any);
      return (
        <>
          {valley(c, p, {dmg: 0.9, rubble: 1.0, lit: 0, dustAmt: 0.4})}
          {c.L(1, <>
            <Figure x={jx} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 10, head: 12}} t={c.t} light={p.light} cast={0.8} />
            <Figure x={jx + 185} y={GY + 46} s={1.02} f={-1} look={crowdLook(3)} pose={{...POSE.stand, shN: 92 + 4 * Math.sin(c.t * 5), elN: 10}} t={c.t} light={p.light} cast={0.8} />
            <Figure {...wf} aimNW={[wj.N[0] - 40, wj.N[1] + 84]} aimFW={[wj.N[0] - 10, wj.N[1] + 90]} light={p.light} cast={0.8} />
            <Bundle x={wj.N[0] - 26} y={wj.N[1] + 82} s={0.88} r={185} t={c.t} />
            {asyncCrowd(c, 8, jx + 90, {raise: 0.75, skip: [0, 1], spread: 1.65, look: 2})}
          </>, 'ac')}
          {fg(c, p)}
        </>
      );
    },
  },
  ruin_wide_still: {
    set: 'ruin',
    cams: [[TX - 220, -40, 1.4], [TX - 240, -60, 1.75]],
    R: (c) => {
      const p = {...PAL.dusk, ground: '#5e5248', mid: '#565452', near: '#403c3c'};
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, sun: [-700, -40], birds: false})}
          {c.L(1, <><Figure x={TX - 240} y={GY + 40} s={1.02} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 14, head: 18, shN: 10, elN: 14}} t={c.t} light={p.light} cast={1.4} /><Motes t={c.t} n={34} col="#e8cfa8" area={[TX - 600, -300, 1200, 600]} seed={4} rise={4} /></>, 'lw')}
          {fg(c, p)}
        </>
      );
    },
  },
  // LITERAL VISUAL TRUTH: Jurayj standing in collapsed rubble LOOKING STRAIGHT AT the crimson woman!
  ruin_stand_stare: {
    set: 'ruin',
    cams: [[TX - 110, -50, 1.55], [TX - 40, -40, 1.85]],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 260;
      const wf = {x: TX + 140, y: GY + 36, s: 1.02, f: -1, look: LOOKS.woman, pose: {...POSE.stand, head: 6}, t: c.t};
      const wj = figJoints(wf as any);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, dustAmt: 0.35})}
          {c.L(1, <>
            <Figure x={jx} y={GY + 40} s={1.02} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 8, head: 6}} t={c.t} light={p.light} cast={1.2} />
            <Figure {...wf} aimNW={[wj.N[0] - 40, wj.N[1] + 84]} aimFW={[wj.N[0] - 10, wj.N[1] + 90]} light={p.light} cast={1.2} />
            <Bundle x={wj.N[0] - 26} y={wj.N[1] + 82} s={0.88} r={185} t={c.t} />
            <line x1={jx + 28} y1={GY - 190} x2={TX + 110} y2={GY - 190} stroke="#ffe094" strokeWidth={3} strokeDasharray="10 10" opacity={0.45} />
          </>, 'stare')}
          {fg(c, p)}
        </>
      );
    },
  },
  ruin_mother_echo: {
    set: 'ruin',
    cams: [[TX - 80, -60, 1.45]],
    R: (c) => {
      const p = PAL.dusk;
      const jx = TX - 260;
      const wf = {x: TX + 140, y: GY + 36, s: 1.02, f: -1, look: LOOKS.woman, pose: {...POSE.stand, head: 6}, t: c.t};
      const wj = figJoints(wf as any);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, sun: [-700, -40]})}
          {c.L(0.6, <g opacity={0.42}><Rays x={TX - 60} y={-850} a={0} len={950} w={200} t={c.t} col="#ffd89a" op={0.35} /><Figure x={TX - 60} y={GY - 120} s={0.9} look={LOOKS.mother} pose={{...POSE.stand, shN: 150, elN: 20, shF: 140, elF: 20}} t={c.t} light={p.light} /></g>, 'echo')}
          {c.L(1, <>
            <Figure x={jx} y={GY + 40} s={1.02} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 8, head: 6}} t={c.t} light={p.light} cast={1.2} />
            <Figure {...wf} aimNW={[wj.N[0] - 40, wj.N[1] + 84]} aimFW={[wj.N[0] - 10, wj.N[1] + 90]} light={p.light} cast={1.2} />
            <Bundle x={wj.N[0] - 26} y={wj.N[1] + 82} s={0.88} r={185} t={c.t} />
          </>, 'rs')}
          {fg(c, p)}
        </>
      );
    },
  },

  // Ch 5: Pray First -> Miracle
  pray_ask_calm: {
    set: 'ruin',
    cams: [[TX - 260, -60, 1.85], [TX - 200, -20, 1.5]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0.1, 1.1, c.lt);
      return <>{valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, dustAmt: 0.25})}{c.L(1, <><Figure x={TX - 260} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, shN: lerp(10, 82, u), elN: 10, head: 0}} t={c.t} light={p.light} cast={0.8} />{asyncCrowd(c, 8, TX - 200, {raise: 0.15, spread: 1.45})}</>, 'pa')}{fg(c, p)}</>;
    },
  },
  pray_bring_baby: {
    set: 'ruin',
    cams: [[TX - 150, -60, 1.6], [TX - 60, -90, 2.0]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0, 2.2, c.lt);
      const man = {x: lerp(TX + 320, TX - 60, u), y: GY + 44, s: 1, f: -1, look: crowdLook(7), pose: u < 1 ? walk(c.lt * 5, 0.7) : POSE.stand, t: c.t};
      const mj = figJoints(man as any);
      const bx = mj.N[0] - 44;
      const by = mj.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, dustAmt: 0.25})}
          {c.L(1, <>
            <Figure x={TX - 340} y={GY + 40} s={1} look={LOOKS.jurayj} pose={POSE.stand} t={c.t} light={p.light} cast={0.8} />
            <Figure {...man} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={p.light} cast={0.8} vel={-40} />
            <Bundle x={bx} y={by - 6} s={0.88} r={185} t={c.t} />
            {asyncCrowd(c, 6, TX - 100, {raise: 0.08, skip: [0, 1], spread: 1.7})}
          </>, 'pb')}
          {fg(c, p)}
        </>
      );
    },
  },
  pray_leave_space: {
    set: 'ruin',
    cams: [[TX - 260, -60, 1.55], [TX - 260, -20, 2.0]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0.2, 0.7, c.lt);
      const bk = ss(0.5, 1.8, c.lt);
      return <>{valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, dustAmt: 0.2})}{c.L(1, <><Figure x={TX - 260} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, shN: lerp(6, 108, u), elN: lerp(10, -35, u)}} t={c.t} light={p.light} cast={0.8} />{asyncCrowd(c, 8, TX - 260, {spread: 1.2 + bk * 0.6, lean: -bk * 0.8})}</>, 'pl')}{fg(c, p)}</>;
    },
  },
  wudu_clean: {
    set: 'ruin',
    cams: [[TX - 280, 50, 2.5], [TX - 260, 20, 1.85]],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 300;
      const rub = Math.sin(c.lt * 5);
      const J = {x: jx, y: GY + 40, s: 1, look: LOOKS.jurayj, pose: {...POSE.kneel, torso: 20, head: 26}, t: c.t};
      const jj = figJoints(J as any);
      const hx = jj.N[0] + 68;
      const hy = jj.N[1] + 116;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure {...J} aimNW={[hx + rub * 8, hy]} aimFW={[hx - 20, hy - 86]} holdF="jug" light={p.light} cast={0.8} />
            {[...Array(12)].map((_, i) => {
              const u = (c.t * 2.4 + i / 12) % 1;
              return <ellipse key={i} cx={hx - 16 + Math.sin(i) * 3} cy={hy - 68 + u * 78} rx={4} ry={9} fill="#bfe6ff" opacity={0.85} />;
            })}
            <ellipse cx={hx} cy={GY + 44} rx={58} ry={8} fill="#7ab8d8" opacity={0.45} />
          </>, 'wu')}
        </>
      );
    },
  },
  pray_salah_clean: {
    set: 'ruin',
    cams: [[TX - 280, 42, 1.58], [TX - 280, 52, 1.92], [TX - 220, -40, 1.18]],
    R: (c) => {
      const p = {...PAL.ruin, light: {...PAL.ruin.light, key: '#ffe6b8'}};
      const jx = TX - 300;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Rays x={jx} y={-900} a={8} len={1180} w={220} t={c.t} col="#fff2c8" op={0.25} />
            <rect x={jx - 40} y={GY + 36} width={190} height={14} rx={5} fill="#8c2626" />
            <Figure x={jx} y={GY + 40} s={1} look={LOOKS.jurayj} pose={pray(c.lt * 1.15)} t={c.t} light={p.light} cast={0.8} />
            {asyncCrowd(c, 10, jx, {spread: 1.7})}
            <Motes t={c.t} n={28} col="#fff0c0" area={[jx - 400, -400, 800, 700]} seed={9} rise={10} />
          </>, 'ps')}
          {fg(c, p)}
        </>
      );
    },
  },
  speak_approach: {
    set: 'ruin',
    cams: [[TX - 200, -60, 1.6]],
    track: (c) => [TX - 380 + ss(0, 2.5, c.lt) * 140 + 120, 0],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0, 2.5, c.lt);
      const jx = lerp(TX - 380, TX - 240, u);
      const eld = {x: TX - 50, y: GY + 40, s: 1.02, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: 6}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 44;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure x={jx} y={GY + 40} s={1} look={LOOKS.jurayj} pose={u < 1 ? walk(c.lt * 5, 0.7) : POSE.stand} t={c.t} light={p.light} cast={0.8} vel={30} />
            <Figure {...eld} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={p.light} cast={0.8} />
            <Bundle x={bx} y={by - 6} s={0.88} r={180} t={c.t} />
            {asyncCrowd(c, 8, TX - 150, {skip: [0, 1], spread: 1.8})}
          </>, 'sw')}
          {fg(c, p)}
        </>
      );
    },
  },
  // Proportionate close reach (no rubber noodle arm stretch!)
  speak_touch_gentle: {
    set: 'ruin',
    cams: [[TX - 130, -40, 2.3], [TX - 150, -60, 1.8]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0.2, 1.0, c.lt);
      const eld = {x: TX - 60, y: GY + 40, s: 1.02, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: 8}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 46;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure x={TX - 210} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: lerp(4, 16, u), head: lerp(6, 20, u), hipN: 8, kneeN: 10}} aimNW={u > 0.25 ? [bx + 16 + Math.sin(c.t * 4) * 3, by - 10] : null} t={c.t} light={p.light} cast={0.8} />
            <Figure {...eld} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={p.light} cast={0.8} />
            <Bundle x={bx} y={by - 6} s={0.92} r={180} t={c.t} wig={1 + u} />
            {asyncCrowd(c, 6, TX - 130, {skip: [0, 1], spread: 1.9, lean: 0.7})}
          </>, 'st')}
        </>
      );
    },
  },
  speak_ask_close: {
    set: 'ruin',
    cams: [[TX - 130, -60, 2.2]],
    R: (c) => {
      const p = PAL.ruin;
      const eld = {x: TX - 60, y: GY + 40, s: 1.02, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: 8}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 46;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure x={TX - 210} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 14, head: 18}} aimNW={[bx + 16, by - 8]} t={c.t} light={p.light} cast={0.8} />
            <Figure {...eld} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={p.light} cast={0.8} />
            <Bundle x={bx} y={by - 6} s={0.95} r={180} t={c.t} glow={0.3} />
          </>, 'sa')}
        </>
      );
    },
  },
  speak_hush: {
    set: 'ruin',
    cams: [[TX - 110, -60, 2.0]],
    R: (c) => {
      const p = {...PAL.ruin, light: {...PAL.ruin.light, k: 0.72}};
      const eld = {x: TX - 50, y: GY + 40, s: 1.02, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: 8}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 46;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <rect x={-3000} y={-1600} width={6000} height={3200} fill="#140c20" opacity={0.34} />
            <Figure x={TX - 220} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 16, head: 20}} t={c.t} light={p.light} />
            <Figure {...eld} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={p.light} />
            <Bundle x={bx} y={by - 6} s={0.92} r={180} t={c.t} glow={0.35 + 0.2 * Math.sin(c.t * 4)} />
            {asyncCrowd(c, 6, TX - 150, {skip: [0, 1], spread: 1.9, lean: 0.9})}
          </>, 'sh')}
        </>
      );
    },
  },
  speak_miracle: {
    set: 'ruin',
    cams: [[TX - 110, -80, 1.9], [TX - 110, -120, 1.4]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0, 0.7, c.lt);
      const eld = {x: TX - 50, y: GY + 40, s: 1.02, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: lerp(8, -6, u)}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 46;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0, sun: [-700, -40]})}
          {c.L(1, <>
            <rect x={-3000} y={-1600} width={6000} height={3200} fill="#140c20" opacity={0.38 * (1 - u * 0.55)} />
            {[...Array(4)].map((_, i) => {
              const r = (c.t * 0.75 + i / 4) % 1;
              return <circle key={i} cx={bx} cy={by} r={40 + r * 620} fill="none" stroke="#fff0b0" strokeWidth={9 * (1 - r)} opacity={(1 - r) * u * 0.85} />;
            })}
            <Figure x={TX - 230} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: lerp(16, 0, u), head: 10}} t={c.t} light={{...p.light, key: '#fff2c0', dir: 1}} />
            <Figure {...eld} aimNW={[bx - 14, by]} aimFW={[bx + 14, by + 6]} light={{...p.light, key: '#fff2c0', dir: -1}} />
            <Bundle x={bx} y={by - 6} s={0.95} r={180} t={c.t} glow={1} />
            {asyncCrowd(c, 8, TX - 150, {skip: [0, 1], spread: 1.9 + u * 0.3, lean: -u * 1.4, raise: u * 0.35})}
            <Motes t={c.t} n={45} col="#fff2c0" area={[bx - 500, by - 500, 1000, 900]} seed={12} rise={40} />
          </>, 'gl')}
        </>
      );
    },
  },
  speak_react_natural: {
    set: 'ruin',
    cams: [[TX - 160, -80, 1.35], [TX - 60, -40, 1.8]],
    R: (c) => {
      const p = PAL.ruin;
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure x={TX - 260} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, head: 6}} t={c.t} light={p.light} cast={0.8} />
            {[...Array(8)].map((_, i) => {
              const side = i % 2 ? 1 : -1;
              const dly = hash(i * 4.3) * 1.1;
              const kn = i % 3 === 0 ? ss(dly, dly + 0.9, c.lt) : 0;
              const pose0 = {...POSE.stand, torso: -8 - hash(i) * 8, head: -6, shN: 110 + hash(i * 2) * 45, elN: 30, shF: 90 + hash(i * 5) * 40, elF: 30};
              const pose1 = {...POSE.kneel, torso: 20 + hash(i * 3) * 12, head: 24};
              return <Figure key={i} x={TX - 150 + side * (250 + Math.floor(i / 2) * 125)} y={GY + 30 + (i % 3) * 20} s={0.95} f={-side as any} look={crowdLook(i)} pose={blend(pose0, pose1, kn)} t={c.t} light={p.light} cast={0.8} />;
            })}
          </>, 'rc')}
          {fg(c, p)}
        </>
      );
    },
  },
  speak_shepherd_bow: {
    set: 'ruin',
    cams: [[TX + 280, -40, 1.6], [TX + 200, -80, 1.3]],
    R: (c) => {
      const p = PAL.ruin;
      const u = ss(0.3, 1.3, c.lt);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure x={TX + 520} y={GY + 30} s={1} f={-1} look={LOOKS.shepherd} pose={blend(POSE.stand, {...POSE.slump, head: 34}, u)} holdF="staff" t={c.t} light={p.light} cast={0.8} />
            {[...Array(7)].map((_, i) => <Figure key={i} x={TX - 200 + i * 94} y={GY + 40 + (i % 2) * 24} s={0.95} f={u > 0.4 ? 1 : -1} look={crowdLook(i + 2)} pose={{...POSE.stand, head: -4 + hash(i) * 6}} t={c.t} light={p.light} cast={0.8} />)}
          </>, 'rv')}
          {fg(c, p)}
        </>
      );
    },
  },
  cradle_two_highlight: {
    set: 'ether',
    cams: [[0, -60, 1.08]],
    R: (c) => <>{B_ACT1_THREE_HELPER(c, 2)}</>,
    U: (c) => <TagLine text="THE SECOND IN THE CRADLE" lt={c.lt} top={84} />,
  },

  // Ch 6: Asynchronous crowd reverence -> Gold/Mud -> Continuous Rebuilding (ZERO regression!)
  rebuild_rush_varied: {
    set: 'ruin',
    cams: [[TX - 260, -60, 1.6], [TX - 260, -20, 2.1]],
    R: (c) => {
      const p = PAL.gold;
      const jx = TX - 260;
      const J = {x: jx, y: GY + 40, s: 1, look: LOOKS.jurayj, pose: {...POSE.stand, shN: 36, elN: 32, shF: 28, elF: 32}, t: c.t};
      const jj = figJoints(J as any);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <Figure {...J} light={p.light} cast={-1} />
            {[...Array(7)].map((_, i) => {
              const side = i % 2 ? 1 : -1;
              const ph = hash(i * 4.7);
              const u = ss(ph * 0.8, ph * 0.8 + 1.0, c.lt);
              const targetX = jx + side * (125 + Math.floor(i / 2) * 95 + ph * 20);
              const x = lerp(jx + side * 660, targetX, u);
              const bow = ss(ph * 0.8 + 1.0, ph * 0.8 + 1.7, c.lt);
              // Distinct organic postures: some kneel gently, some stoop, varied hands!
              const basePose = i % 3 === 0 ? blend(POSE.stand, {...POSE.kneel, torso: 14, head: 22}, bow) : {...POSE.stand, torso: bow * (16 + i * 3), head: bow * 18};
              return (
                <Figure
                  key={i} x={x} y={GY + 40 + (i % 3) * 18} s={0.94 + ph * 0.08} f={-side as any} look={crowdLook(i + 1)}
                  pose={u < 1 ? walk(c.lt * (7 + ph * 2) + i, 0.9) : basePose}
                  aimNW={u > 0.9 && i < 3 ? [jj.wN[0] + side * (10 + i * 8), jj.wN[1] + i * 6] : null}
                  t={c.t} vel={-side * 110 * (1 - u)} light={p.light} cast={-1}
                />
              );
            })}
          </>, 'rr')}
          {fg(c, p)}
        </>
      );
    },
  },
  rebuild_gold_vision: {
    set: 'ruin',
    cams: [[TX - 100, -180, 1.15], [TX - 160, -60, 1.55]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0.15, 1.1, c.lt);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <g opacity={0.55 * u}><Tower x={TX} y={GY} p={p} t={c.t} gold={1} lit={0} /></g>
            <Figure x={TX - 320} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, head: -10}} t={c.t} light={p.light} cast={-1} />
            {[0, 1, 2, 3].map((i) => <Figure key={i} x={TX - 140 + i * 110} y={GY + 46 + (i % 2) * 14} s={0.97} f={-1} look={crowdLook(i + 2)} pose={{...POSE.stand, torso: 8, shN: 80 + Math.sin(c.t * 3 + i * 1.8) * 10, elN: 12}} holdN="coin" t={c.t} light={p.light} cast={-1} />)}
          </>, 'gd')}
          {fg(c, p)}
        </>
      );
    },
  },
  rebuild_mud_refuse: {
    set: 'ruin',
    cams: [[TX - 260, -60, 1.85], [TX - 160, -140, 1.35]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0.2, 0.7, c.lt);
      const fall = ss(0.7, 2.3, c.lt);
      return (
        <>
          {valley(c, p, {dmg: 0.92, rubble: 1.0, lit: 0})}
          {c.L(1, <>
            <g opacity={0.55 * (1 - fall)}><Tower x={TX} y={GY + fall * 50} p={p} t={c.t} gold={1 - fall} lit={0} /></g>
            <Figure x={TX - 320} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, shN: lerp(6, 98, u), elN: lerp(10, -42, u), head: 6 * Math.sin(c.t * 5) * (1 - ss(1.2, 1.8, c.lt))}} t={c.t} light={p.light} cast={-1} />
            {[0, 1, 2].map((i) => <Figure key={i} x={TX - 140 + i * 120} y={GY + 46} s={0.97} f={-1} look={crowdLook(i + 2)} pose={{...POSE.stand, torso: lerp(8, -4, u), shN: lerp(78, 12, u), elN: 12}} t={c.t} light={p.light} cast={-1} />)}
          </>, 'rf')}
          {fg(c, p)}
        </>
      );
    },
  },
  rebuild_work_chain: {
    set: 'valley',
    cams: [[TX - 200, -120, 1.3], [TX - 280, -40, 1.65]],
    R: (c) => {
      const p = PAL.gold;
      const build = clamp(0.18 + (c.lt / Math.max(4, c.dur)) * 0.72);
      const per = 1.35;
      const ph = (c.t % per) / per;
      const men = [0, 1, 2, 3].map((i) => ({x: TX - 540 + i * 130}));
      return (
        <>
          {valley(c, p, {build, lit: 0})}
          {c.L(1, <>
            <Figure x={TX - 740} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, head: 4}} t={c.t} light={p.light} cast={-1} />
            {men.map((m, i) => {
              const pLoc = ((c.t + i * 0.18) % per) / per;
              const reachL = pLoc < 0.5;
              const tx2 = m.x + (reachL ? -58 : 58);
              return <Figure key={i} x={m.x} y={GY + 40 + (i % 2) * 14} s={0.96} f={reachL ? -1 : 1} look={crowdLook(i + 4)} pose={{...POSE.stand, torso: 14 + 6 * Math.sin(pLoc * Math.PI * 2)}} aimNW={[tx2, GY - 110]} aimFW={[tx2 + (reachL ? 16 : -16), GY - 104]} t={c.t} light={p.light} cast={-1} />;
            })}
            {[0, 1, 2, 3].map((i) => {
              const x = lerp(TX - 600 + i * 130, TX - 480 + i * 130, eio(ph));
              return <g key={i} transform={`translate(${x},${GY - 116 - Math.sin(ph * Math.PI) * 26})`}><rect x={-22} y={-12} width={44} height={22} rx={3} fill={p.mud} /></g>;
            })}
          </>, 'bk')}
          {fg(c, p)}
        </>
      );
    },
  },
  rebuild_done_ext: {
    set: 'valley',
    cams: [[TX - 120, -180, 1.15]],
    R: (c) => {
      const p = PAL.gold;
      return (
        <>
          {valley(c, p, {build: 1.0, lit: 0.4, sheep: 4, sun: [-740, -180]})}
          {c.L(1, <Figure x={TX - 340} y={GY + 36} s={0.96} look={LOOKS.jurayj} pose={POSE.stand} t={c.t} light={p.light} cast={-1} />, 'rde')}
          {fg(c, p)}
        </>
      );
    },
  },
  rebuild_enter_door: {
    set: 'valley',
    cams: [[TX - 100, -150, 1.25], [TX - 40, -60, 1.7]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0, 3.0, c.lt);
      const x = lerp(TX - 340, TX, u);
      return (
        <>
          {valley(c, p, {build: 1.0, lit: ss(2.8, 3.8, c.lt), sun: [-760, -160]})}
          {c.L(1, <Figure x={x} y={GY + 30} s={0.95} look={LOOKS.jurayj} pose={walk(c.lt * 5, 0.7 * (1 - ss(2.8, 3.1, c.lt)))} t={c.t} light={p.light} cast={-1.2} op={1 - ss(2.9, 3.3, c.lt)} vel={30} />, 'cl')}
          {fg(c, p)}
        </>
      );
    },
  },
  tower_intact_justice: {
    set: 'valley',
    cams: [[TX - 140, -160, 1.1], [TX - 80, -180, 1.28]],
    R: (c) => <>{valley(c, PAL.day, {build: 1.0, lit: 0.5, sheep: 5})}{fg(c, PAL.day)}</>,
  },
  wayout_single: {
    set: 'ether',
    cams: [[0, -60, 1.12], [0, -100, 1.4]],
    R: (c) => {
      const {t, L} = c;
      const u = ss(0, Math.max(2, c.dur), c.lt);
      const gap = lerp(70, 400, u);
      return (
        <>
          {L(0.03, <rect x={-2600} y={-1500} width={5200} height={3000} fill="#120c24" />, 'b')}
          {L(0.3, <><rect x={-2600} y={-1500} width={5200} height={3000} fill="#ffb347" opacity={0.48} /><circle cx={0} cy={-100} r={280 + u * 540} fill="#ffd27a" opacity={0.7} /><circle cx={0} cy={-100} r={140 + u * 280} fill="#fff6d8" opacity={0.9} /></>, 'l')}
          {L(0.7, <><path d={`M${-gap - 1600},-1400 L${-gap},-1400 L${-gap - 60},-300 L${-gap + 40},400 L${-gap - 1600},400Z`} fill="#2a1a3a" stroke="#ff9a5a" strokeWidth={6} /><path d={`M${gap + 1600},-1400 L${gap},-1400 L${gap + 70},-300 L${gap - 30},400 L${gap + 1600},400Z`} fill="#2a1a3a" stroke="#ff9a5a" strokeWidth={6} /></>, 'w')}
          {L(1, <><rect x={-3000} y={GY - 10} width={6000} height={1400} fill="#1c1430" /><Figure x={-180 + u * 180} y={GY + 40} s={0.92} look={LOOKS.jurayj} pose={walk(c.lt * 5, 0.7)} t={t} light={{dir: 1, key: '#fff0c0', shade: '#0a0818', rim: '#fff6d8', k: 0.75}} vel={30} /></>, 'f')}
        </>
      );
    },
    U: (c) => <TagLine text="SURAH AT-TALAQ 65:2" lt={c.lt} top={80} />,
  },
};

function B_ACT1_THREE_HELPER(c: Ctx, focusIdx: number) {
  const {t, L} = c;
  const CradleEl: React.FC<{x: number; on: number}> = ({x, on}) => (
    <g transform={`translate(${x},${GY + 10})`}>
      <circle cx={0} cy={-60} r={160} fill="#ffe08a" opacity={0.25 * on} />
      <path d="M-80,-40 Q-80,0 0,6 Q80,0 80,-40 Z" fill="#b9773c" />
      <path d="M-80,-40 L80,-40" stroke="#d9a060" strokeWidth={8} />
      <Bundle x={0} y={-48} s={1.08} t={t} glow={on * 0.55} wig={on} />
    </g>
  );
  return (
    <>
      {ether(c)}
      {L(1, <>
        <g opacity={0.28}><Rays x={-560} y={-900} a={0} len={1180} w={120} t={t} col="#fff2c0" op={0.35} /></g>
        <CradleEl x={0} on={focusIdx === 2 ? 1 : 0.28} />
        <CradleEl x={560} on={focusIdx === 3 ? 1 : 0.28} />
      </>, 'crh')}
    </>
  );
}
export {B_ACT1_THREE_HELPER};
