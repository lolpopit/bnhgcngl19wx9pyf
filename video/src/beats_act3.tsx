import React from 'react';
import {Figure, POSE, walk, blend, LOOKS, crowdLook, Bundle, figJoints, Horse, horseSeat, Chains, ArticulatedHand} from './rig';
import {PAL, Pal, Sky, Stars, Sun, Clouds, Ridge, Hill, Palm, Birds, Dust, Rays, Moon, Acacia, RockSeat} from './env';
import {clamp, lerp, ss, hash, mix} from './lib';
import {Beat, Ctx, GY, TX, valley, fg, ether, BalanceScale} from './beats_act1';

const road = (c: Ctx, p: Pal, o: {tree?: boolean} = {}) => {
  const {t, L} = c;
  return (
    <>
      {L(0.03, <Sky p={p} id={'rd_' + c.k + '_' + c.line} />, 's')}
      {L(0.05, p.star ? <Moon x={-500} y={-520} /> : <Sun x={500} y={-420} r={64} col={p.sun} t={t} />, 'su')}
      {L(0.1, <Clouds t={t} y={-550} n={5} col="#ffffff" sh={mix(p.sky[1], '#a0b4d0', 0.3)} seed={6} op={0.8} />, 'cl')}
      {L(0.2, <Ridge y={60} amp={130} col={p.far} seed={9} sharp rim={p.light.key} />, 'r1')}
      {L(0.4, <><Hill y={150} amp={60} col={p.far2} seed={3} />{[...Array(6)].map((_, i) => <Palm key={i} x={-1500 + i * 600} y={160} s={0.45} col={p.tree} t={t} seed={i} />)}<Birds t={t} y={-380} n={4} col="#3a2a3a" /></>, 'h')}
      {L(1, <>
        <rect x={-3000} y={GY - 20} width={6000} height={1400} fill={p.ground} />
        <path d={`M-3000,${GY + 60} L3000,${GY + 20} L3000,${GY + 170} L-3000,${GY + 230}Z`} fill={mix(p.mud, '#fff2d8', 0.24)} />
        {[...Array(10)].map((_, i) => <ellipse key={i} cx={(hash(i * 3.3) - 0.5) * 3400} cy={GY + 260 + hash(i) * 110} rx={20 + hash(i * 2) * 28} ry={10} fill={mix(p.ground, p.far2, 0.4)} />)}
        {o.tree !== false && <Acacia x={-250} y={GY + 10} s={1.1} t={t} col={p.tree2} />}
        <Dust x={1200 - ((t * 60) % 2400)} y={GY + 120} t={t} s={0.5} col={p.haze} n={5} op={0.35} />
      </>, 'act')}
    </>
  );
};

// Nursing mother ALWAYS grounded on a flat sandstone RockSeat (NO air-sitting!)
const nurseOnRock = (c: Ctx, p: Pal, x: number, turn: number, look = 0) => {
  const rock = Math.sin(c.lt * 1.6);
  const seatY = GY + 78;
  const fig = {x, y: seatY - 56, s: 1.05, look: LOOKS.nurse, pose: {...POSE.sit, torso: 4 + rock * 2.5, head: lerp(22, -6, look)}, t: c.t};
  const J = figJoints({...fig, hip: true} as any);
  const bx = J.N[0] + 40;
  const by = J.N[1] + 76;
  return (
    <>
      <RockSeat x={x + 12} y={seatY} w={140} h={64} col="#9b7b56" />
      <Figure {...fig} hip aimNW={[bx + 22, by + 2]} aimFW={[bx - 6, by + 8]} light={p.light} cast={0.45} wind={0.8} />
      <Bundle x={bx} y={by - 6} s={0.96} r={lerp(-22, 16, turn)} t={c.t} wig={0.6} glow={turn > 0.5 ? (turn - 0.5) * 1.1 : 0} />
    </>
  );
};

export const B_ACT3: Record<string, Beat> = {
  cradle_three_focus: {
    set: 'ether',
    cams: [[240, -60, 1.12]],
    R: (c) => {
      const {t, L} = c;
      const on = (i: number) => (i === 2 ? 1 : 0.25);
      return (
        <>
          {ether(c)}
          {L(1, <>
            {[0, 560].map((cx, i) => (
              <g key={i} transform={`translate(${cx},${GY + 10})`}>
                <circle cx={0} cy={-60} r={160} fill="#ffe08a" opacity={0.25 * on(i + 1)} />
                <path d="M-80,-40 Q-80,0 0,6 Q80,0 80,-40 Z" fill="#b9773c" />
                <path d="M-80,-40 L80,-40" stroke="#d9a060" strokeWidth={8} />
                <Bundle x={0} y={-48} s={1.08} t={t} glow={on(i + 1) * 0.55} wig={on(i + 1)} />
              </g>
            ))}
          </>, 'c3f')}
        </>
      );
    },
  },
  road_mother_seated: {
    set: 'road',
    cams: [[-140, 42, 1.58], [-160, 48, 2.0]],
    R: (c) => <>{road(c, PAL.noon)}{c.L(1, nurseOnRock(c, PAL.noon, -160, 0), 'n')}{fg(c, PAL.noon, 6)}</>,
  },
  road_rider_clean: {
    set: 'road',
    cams: [[0, -90, 1.25]],
    track: (c) => [-820 + c.lt * 155 + 120, 0],
    R: (c) => {
      const p = PAL.noon;
      const hx = -820 + c.lt * 155;
      const [sx, sy] = horseSeat(hx, GY + 140, 0.95, 1, c.t, 1, 2.2);
      return (
        <>
          {road(c, p)}
          {c.L(1, <>
            {nurseOnRock(c, p, -160, 0, ss(-200, 0, hx + 160) * (1 - ss(400, 900, hx)))}
            <Dust x={hx - 150} y={GY + 140} t={c.t} s={0.85} col={p.haze} n={7} op={0.5} spread={1.4} />
            <Horse x={hx} y={GY + 140} s={0.95} t={c.t} gait={1} speed={2.2} />
            <Figure hip x={sx} y={sy} s={0.95} look={LOOKS.rider} pose={{...POSE.ride, torso: 2 + Math.sin(c.t * 13.8) * 2, head: -6}} holdF="stick" t={c.t} vel={155} light={p.light} wind={1.6} />
          </>, 'r')}
          {fg(c, p, 6)}
        </>
      );
    },
  },
  road_mother_look: {
    set: 'road',
    cams: [[-120, 42, 1.88]],
    R: (c) => (
      <>
        {road(c, PAL.noon)}
        {c.L(0.8, <><Horse x={360} y={GY + 140} s={0.78} t={c.t} gait={0.6} /><Figure hip x={horseSeat(360, GY + 140, 0.78, 1, c.t, 0.6)[0]} y={horseSeat(360, GY + 140, 0.78, 1, c.t, 0.6)[1]} s={0.78} look={LOOKS.rider} pose={POSE.ride} t={c.t} light={PAL.noon.light} /></>, 'bg')}
        {c.L(1, nurseOnRock(c, PAL.noon, -160, 0, 0.8), 'n')}
      </>
    ),
  },
  // Specific Hadith Callout: "putting his index finger in his mouth" (clean medallion showing index finger & lips silhouette, respectful!)
  road_finger_callout: {
    set: 'road',
    cams: [[-70, 18, 1.95]],
    R: (c) => {
      const p = PAL.noon;
      const u = ss(0.15, 0.75, c.lt);
      return (
        <>
          {road(c, p)}
          {c.L(1, <>
            {nurseOnRock(c, p, -180, 0.25, 0.4)}
            <g transform={`translate(115,${GY - 190}) scale(${lerp(0.8, 1.0, u)})`} opacity={u}>
              <circle r={120} fill="#18122e" stroke="#f2c14e" strokeWidth={5} />
              <circle r={108} fill="#261d46" />
              <ArticulatedHand x={44} y={24} s={0.55} rot={-36} curl={0.85} press={0} sleeve="#2e5bd6" />
              <text x={0} y={74} textAnchor="middle" fontFamily="Cin" fontWeight={700} fontSize={15.5} fill="#ffe6ad">SAHIH MUSLIM 2550b</text>
            </g>
          </>, 'rfg')}
        </>
      );
    },
  },
  road_baby_turn: {
    set: 'road',
    cams: [[-100, 40, 2.2], [-120, 18, 1.8]],
    R: (c) => {
      const p = PAL.noon;
      const tn = ss(0.2, 0.7, c.lt) * (1 - ss(2.6, 3.2, c.lt));
      return (
        <>
          {road(c, p)}
          {c.L(0.8, <><Horse x={420 - c.lt * 15} y={GY + 140} s={0.78} t={c.t} /><Figure hip x={horseSeat(420 - c.lt * 15, GY + 140, 0.78, 1, c.t)[0]} y={horseSeat(420 - c.lt * 15, GY + 140, 0.78, 1, c.t)[1]} s={0.78} look={LOOKS.rider} pose={POSE.ride} t={c.t} light={p.light} /></>, 'bg')}
          {c.L(1, nurseOnRock(c, p, -160, tn), 'n')}
        </>
      );
    },
  },
  // Visible iron wrist Chains + guards jostling beside her (NO sky-poking sticks!)
  girl_chains_march: {
    set: 'road',
    cams: [[0, 38, 1.45], [0, 20, 1.25]],
    track: (c) => [660 - c.lt * 58 - 100, 0],
    R: (c) => {
      const p = PAL.noon;
      const gx = 660 - c.lt * 58;
      const G = {x: gx, y: GY + 130, s: 0.96, f: -1, look: LOOKS.girl, pose: {...walk(c.lt * 5, 0.6), torso: 4, head: 8}, t: c.t};
      const gj = figJoints(G as any);
      return (
        <>
          {road(c, p, {tree: false})}
          {c.L(1, <>
            <Figure {...G} aimNW={[gj.N[0] - 22, gj.N[1] + 58]} aimFW={[gj.N[0] - 28, gj.N[1] + 52]} light={p.light} cast={0.6} vel={-58} wind={1.2} />
            <Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={c.t} />
            <Figure x={gx - 140} y={GY + 124} s={1} f={-1} look={crowdLook(2)} pose={{...walk(c.lt * 6, 0.9), torso: 12}} aimFW={[gj.N[0] - 8, gj.N[1] + 50]} t={c.t} vel={-58} light={p.light} cast={0.6} />
            {[0, 1].map((i) => (
              <Figure key={i} x={gx + 150 + i * 130} y={GY + 120 + i * 16} s={0.98} f={-1} look={crowdLook(i + 6)} pose={{...walk(c.lt * 6 + i, 0.85), shN: 16 + 14 * Math.sin(c.t * 6 + i), elN: 34}} holdN={i === 1 ? 'stick' : null} t={c.t} vel={-58} light={p.light} cast={0.6} />
            ))}
            <Dust x={gx + 90} y={GY + 140} t={c.t} s={0.9} col={p.haze} n={6} op={0.45} />
            {nurseOnRock(c, p, -820, 0, 0.5)}
          </>, 'g')}
          {fg(c, p, 6)}
        </>
      );
    },
  },
  girl_chains_close: {
    set: 'road',
    cams: [[0, -50, 2.0]],
    track: (c) => [280 - c.lt * 40, 0],
    R: (c) => {
      const p = PAL.noon;
      const gx = 280 - c.lt * 40;
      const G = {x: gx, y: GY + 130, s: 1.02, f: -1, look: LOOKS.girl, pose: {...walk(c.lt * 5, 0.6), torso: 4, head: 10}, t: c.t};
      const gj = figJoints(G as any);
      return (
        <>
          {road(c, p, {tree: false})}
          {c.L(1, <>
            <Figure {...G} aimNW={[gj.N[0] - 22, gj.N[1] + 58]} aimFW={[gj.N[0] - 28, gj.N[1] + 52]} light={p.light} cast={0.6} vel={-40} />
            <Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={c.t} />
            {[0, 1].map((i) => <Figure key={i} x={gx + 155 + i * 130} y={GY + 124} s={1} f={-1} look={crowdLook(i + 6)} pose={{...walk(c.lt * 5.2 + i, 0.8), shN: 88 + 20 * Math.sin(c.t * 6 + i), elN: 26}} t={c.t} vel={-40} light={p.light} />)}
          </>, 'gc')}
        </>
      );
    },
  },
  girl_steady_light: {
    set: 'road',
    cams: [[0, -110, 2.2], [20, -60, 1.85]],
    track: (c) => [240 - c.lt * 34 - 20, 0],
    R: (c) => {
      const p = PAL.noon;
      const gx = 240 - c.lt * 34;
      const up = ss(0.3, 1.0, c.lt);
      const G = {x: gx, y: GY + 130, s: 1.05, f: -1, look: LOOKS.girl, pose: {...walk(c.lt * 4.2, 0.5), head: lerp(14, -4, up)}, t: c.t};
      const gj = figJoints(G as any);
      return (
        <>
          {road(c, p, {tree: false})}
          {c.L(1, <>
            <circle cx={gx} cy={GY - 60} r={240} fill="#fff6d0" opacity={0.25 * up} />
            <Figure {...G} aimNW={[gj.N[0] - 22, gj.N[1] + 58]} aimFW={[gj.N[0] - 28, gj.N[1] + 52]} light={{...p.light, key: '#fff8e0'}} cast={0.6} vel={-34} wind={1.3} />
            <Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={c.t} />
            {[0, 1].map((i) => <Figure key={i} x={gx + 185 + i * 145} y={GY + 124} s={1} f={-1} look={crowdLook(i + 6)} pose={{...walk(c.lt * 4.8 + i, 0.8), shN: 96 + 24 * Math.sin(c.t * 5 + i), elN: 30}} t={c.t} vel={-34} light={{...p.light, k: 0.8}} op={0.85} />)}
          </>, 'gg')}
        </>
      );
    },
  },
  road_mother_react: {
    set: 'road',
    cams: [[-130, -40, 2.0]],
    R: (c) => <>{road(c, PAL.noon)}{c.L(1, nurseOnRock(c, PAL.noon, -160, 0.1, 0), 'nr')}{fg(c, PAL.noon, 6)}</>,
  },
  girl_baby_turn: {
    set: 'road',
    cams: [[-110, -40, 2.4]],
    R: (c) => {
      const p = PAL.noon;
      const tn = ss(0.2, 0.7, c.lt) * (1 - ss(2.6, 3.2, c.lt));
      const gx = 240 - c.lt * 25;
      const G = {x: gx, y: GY + 115, s: 0.78, f: -1, look: LOOKS.girl, pose: walk(c.lt * 5, 0.6), t: c.t};
      const gj = figJoints(G as any);
      return (
        <>
          {road(c, p)}
          {c.L(0.85, <><Figure {...G} aimNW={[gj.N[0] - 18, gj.N[1] + 45]} aimFW={[gj.N[0] - 24, gj.N[1] + 40]} light={p.light} /><Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={c.t} /></>, 'bg')}
          {c.L(1, nurseOnRock(c, p, -160, tn), 'n')}
        </>
      );
    },
  },
  road_dialogue_dusk: {
    set: 'road',
    cams: [[-140, -50, 2.0], [-110, -80, 1.65]],
    R: (c) => (
      <>
        {road(c, PAL.dusk)}
        {c.L(1, nurseOnRock(c, PAL.dusk, -160, 0.2, 0.2), 'n')}
        {fg(c, PAL.dusk, 6)}
      </>
    ),
  },
  road_flash_pair: {
    set: 'road',
    cams: [[0, -60, 1.35], [-100, -50, 1.5]],
    R: (c) => {
      const p = PAL.dusk;
      const {t, L} = c;
      const [sx, sy] = horseSeat(-300 + c.lt * 30, GY + 140, 0.9, 1, t, 0.5, 1.3);
      const G = {x: 340 - c.lt * 30, y: GY + 140, s: 0.96, f: -1, look: LOOKS.girl, pose: walk(t * 4.5, 0.6), t};
      const gj = figJoints(G as any);
      return (
        <>
          {road(c, p)}
          {L(1, <>
            <Horse x={-300 + c.lt * 30} y={GY + 140} s={0.9} t={t} gait={0.5} speed={1.3} />
            <Figure hip x={sx} y={sy} s={0.9} look={LOOKS.rider} pose={POSE.ride} t={t} light={p.light} />
            <Figure {...G} aimNW={[gj.N[0] - 20, gj.N[1] + 55]} aimFW={[gj.N[0] - 26, gj.N[1] + 50]} light={{...p.light, key: '#fff2c0'}} glow="#ffe8a0" />
            <Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={t} />
          </>, 'fp')}
          {fg(c, p, 6)}
        </>
      );
    },
  },
  // Clean Split Screen (ZERO bowing horse-tail clones!)
  split_verdict: {
    set: 'split',
    cams: [[0, 26, 1.16]],
    R: (c) => {
      const p = PAL.noon;
      const {t, L} = c;
      const [sx, sy] = horseSeat(-420, GY + 140, 0.85, 1, t, 0.2, 1);
      const G = {x: 420, y: GY + 140, s: 0.92, f: -1, look: LOOKS.girl, pose: {...POSE.stand, head: -6}, t};
      const gj = figJoints(G as any);
      return (
        <>
          {L(0.03, <><defs><radialGradient id="svL" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff0b0" stopOpacity={0.38} /><stop offset="1" stopColor="#fff0b0" stopOpacity={0} /></radialGradient><radialGradient id="svR" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#dff4ff" stopOpacity={0.38} /><stop offset="1" stopColor="#dff4ff" stopOpacity={0} /></radialGradient></defs><rect x={-2600} y={-1500} width={2600} height={3000} fill="#e0a836" /><rect x={0} y={-1500} width={2600} height={3000} fill="#2e88c4" /></>, 'bg')}
          {L(0.4, <><circle cx={-420} cy={-40} r={520} fill="url(#svL)" /><circle cx={420} cy={-40} r={520} fill="url(#svR)" /></>, 'gl')}
          {L(1, <>
            <rect x={-3000} y={GY + 60} width={6000} height={1400} fill="#1f1730" opacity={0.28} />
            <Horse x={-420} y={GY + 140} s={0.85} t={t} gait={0.2} speed={1} />
            <Figure hip x={sx} y={sy} s={0.85} look={LOOKS.rider} pose={POSE.ride} t={t} light={p.light} />
            <Figure {...G} aimNW={[gj.N[0] - 20, gj.N[1] + 54]} aimFW={[gj.N[0] - 26, gj.N[1] + 48]} light={{...p.light, key: '#fff8e0'}} glow="#ffffff" />
            <Chains x1={gj.wN[0]} y1={gj.wN[1]} x2={gj.wF[0]} y2={gj.wF[1]} t={t} />
            <rect x={-6} y={-1500} width={12} height={3000} fill="#fff7e6" />
          </>, 'sp')}
        </>
      );
    },
    U: (c) => (
      <div style={{position: 'absolute', top: 72, width: '100%', display: 'flex', justifyContent: 'space-around', fontFamily: 'Cin', fontWeight: 700, fontSize: 50, letterSpacing: 4, color: '#fff7e6', textShadow: '0 5px 0 rgba(16,12,32,0.65)', opacity: ss(0.2, 0.55, c.lt)}}>
        <span>ADMIRED ON EARTH</span>
        <span>PURE BEFORE ALLAH</span>
      </div>
    ),
  },

  // Ch 8: Bookend & Modern Night Study with Articulated 5-Finger Tap + Clean 14s Outro/End Screen
  mother_brow_bookend: {
    set: 'valley',
    cams: [[160, -80, 1.5], [140, -40, 1.85]],
    R: (c) => {
      const p = PAL.dusk;
      const m = {...POSE.stand, torso: -4, head: -30};
      const J = figJoints({x: 150, y: GY + 30, s: 1, look: LOOKS.mother, pose: m, t: c.t});
      return <>{valley(c, p, {sun: [-740, -100], lit: 1})}{c.L(1, <Figure x={150} y={GY + 30} s={1} look={LOOKS.mother} pose={m} aimNW={[J.head[0] + 34, J.head[1] - 4]} holdF="staff" t={c.t} light={p.light} cast={1.3} wind={1.2} />, 'mb')}{fg(c, p)}</>;
    },
  },
  scale_equal: {
    set: 'ether',
    cams: [[0, -40, 1.04]],
    R: (c) => (
      <>
        {ether(c)}
        {c.L(1, <BalanceScale t={c.lt + 2} tilt={0} LKind="mother" RKind="purity" lLabel="MOTHER'S PRAYER" rLabel="SERVANT'S PURITY" />, 'sq')}
      </>
    ),
  },
  ruin_to_peace: {
    set: 'valley',
    cams: [[TX - 160, -150, 1.1]],
    R: (c) => <>{valley(c, PAL.day, {build: 1.0, lit: 0.5, sheep: 6})}{fg(c, PAL.day)}</>,
  },
  night_room: {
    set: 'modern',
    cams: [[0, 88, 1.32], [40, 96, 1.56]],
    R: (c) => {
      const {t, L} = c;
      const ring = Math.sin(t * 36);
      const px = 80;
      const py = GY - 30;
      return (
        <>
          {L(0.4, <>
            <rect x={-2400} y={-1500} width={4800} height={3000} fill="#141a3a" />
            <g transform="translate(-420,-300)">
              <rect x={-300} y={-260} width={600} height={520} fill="#0a1030" />
              <Stars t={t} n={26} seed={2} />
              <Moon x={150} y={-150} r={30} />
              {[...Array(16)].map((_, i) => <rect key={i} x={-290 + i * 37} y={140 - hash(i) * 200} width={30} height={260} fill="#1c2450" />)}
              {[...Array(30)].map((_, i) => <rect key={'w' + i} x={-280 + hash(i * 3) * 560} y={0 + hash(i * 5) * 200} width={8} height={10} fill="#ffd27a" opacity={0.5 + 0.5 * Math.sin(t + i)} />)}
              <rect x={-300} y={-260} width={600} height={520} fill="none" stroke="#2a2040" strokeWidth={30} />
              <path d={`M-320,-280 Q${-260 + Math.sin(t) * 18},0 -300,280 L-380,280 L-380,-280Z`} fill="#5a2a4a" />
            </g>
          </>, 'room')}
          {L(1, <>
            <defs><radialGradient id="phGlow1" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#9fc8ff" stopOpacity={0.28} /><stop offset="1" stopColor="#9fc8ff" stopOpacity={0} /></radialGradient></defs>
            <rect x={-2600} y={GY - 20} width={5200} height={1400} fill="#261c28" />
            <rect x={-2600} y={GY - 26} width={5200} height={14} fill="#463648" />
            <circle cx={px} cy={py} r={320} fill="url(#phGlow1)" />
            {[0, 1, 2].map((i) => {
              const u = (t * 1.2 + i / 3) % 1;
              return <rect key={i} x={px - 72 - u * 60} y={py - 122 - u * 60} width={144 + u * 120} height={244 + u * 120} rx={26 + u * 20} fill="none" stroke="#bfe0ff" strokeWidth={4} opacity={(1 - u) * 0.6} />;
            })}
            <g transform={`translate(${px + ring * 2.5},${py})`}>
              <rect x={-64} y={-114} width={128} height={228} rx={20} fill="#0e0e16" />
              <rect x={-55} y={-104} width={110} height={208} rx={14} fill="#244280" />
              <circle cx={0} cy={-34} r={22} fill="#dfe8ff" />
              <text x={0} y={18} textAnchor="middle" fontFamily="Bric" fontWeight={700} fontSize={22} fill="#fff">Mother</text>
              <circle cx={-28} cy={70} r={16} fill="#e04a4a" />
              <circle cx={28} cy={70} r={16} fill="#3ac46a" />
            </g>
          </>, 'desk')}
        </>
      );
    },
  },
  // Articulated 5-finger human hand cleanly presses green Answer button -> call connects!
  night_hand_answer: {
    set: 'modern',
    cams: [[70, 96, 1.72]],
    R: (c) => {
      const {t, L} = c;
      const reach = ss(0.2, Math.max(1.2, c.dur - 1.5), c.lt);
      const tapTime = Math.max(1.2, c.dur - 1.5);
      const tapped = c.lt >= tapTime;
      const press = tapped ? ss(tapTime, tapTime + 0.16, c.lt) * (1 - ss(tapTime + 0.25, tapTime + 0.5, c.lt)) : 0;
      const px = 80;
      const py = GY - 30;
      // Green Answer button target at (px + 28, py + 70); fingertip of ArticulatedHand reaches (-108 * scale, -14 * scale) from hand center
      const hs = 0.85;
      const hx = lerp(380, px + 28 + 108 * hs, reach);
      const hy = lerp(GY + 80, py + 70 + 14 * hs, reach);
      return (
        <>
          {L(0.4, <rect x={-2400} y={-1500} width={4800} height={3000} fill="#141a3a" />, 'room')}
          {L(1, <>
            <defs><radialGradient id="phGlow2" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={tapped ? '#8ff2b4' : '#9fc8ff'} stopOpacity={0.32} /><stop offset="1" stopColor={tapped ? '#8ff2b4' : '#9fc8ff'} stopOpacity={0} /></radialGradient></defs>
            <rect x={-2600} y={GY - 20} width={5200} height={1400} fill="#261c28" />
            <rect x={-2600} y={GY - 26} width={5200} height={14} fill="#463648" />
            <circle cx={px} cy={py} r={300} fill="url(#phGlow2)" />
            <g transform={`translate(${px},${py})`}>
              <rect x={-64} y={-114} width={128} height={228} rx={20} fill="#0e0e16" />
              <rect x={-55} y={-104} width={110} height={208} rx={14} fill={tapped ? '#1b4e38' : '#244280'} />
              <circle cx={0} cy={-34} r={22} fill="#dfe8ff" />
              <text x={0} y={18} textAnchor="middle" fontFamily="Bric" fontWeight={700} fontSize={22} fill="#fff">Mother</text>
              {tapped ? (
                <text x={0} y={56} textAnchor="middle" fontFamily="Bric" fontWeight={700} fontSize={18} fill="#a8ffcb">Connected 00:01</text>
              ) : (
                <>
                  <circle cx={-28} cy={70} r={16} fill="#e04a4a" />
                  <circle cx={28} cy={70} r={16 + press * 4} fill="#3ac46a" />
                </>
              )}
            </g>
            <ArticulatedHand x={hx} y={hy} s={hs} rot={-6} curl={0.8} press={press} sleeve="#2c3358" />
          </>, 'desk')}
        </>
      );
    },
  },
  night_tower_peace: {
    set: 'valley',
    cams: [[TX - 160, -220, 1.08], [TX - 100, -280, 0.96]],
    R: (c) => {
      const p = PAL.night;
      const x = TX - 220 - c.lt * 16;
      return (
        <>
          {valley(c, p, {lit: 1})}
          {c.L(1, <Figure x={x} y={GY + 30} s={0.78} f={-1} look={LOOKS.mother} pose={walk(c.lt * 3.4, 0.55, {...POSE.stand, torso: 9})} holdN="staff" t={c.t} vel={-16} light={p.light} />, 'm')}
          {fg(c, p)}
        </>
      );
    },
  },
  // Clean 14s Outro / End Screen card (Left: engraved SOURCES; Right: clear preview window for YouTube End Screen!)
  outro_endscreen: {
    set: 'ether',
    cams: [[0, -140, 1.0]],
    R: (c) => <>{ether(c)}</>,
    U: (c) => {
      const a = ss(0.1, 0.9, c.lt);
      return (
        <div style={{position: 'absolute', inset: 0, opacity: a, background: 'rgba(10,8,26,0.58)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 110px'}}>
          <div style={{maxWidth: 820}}>
            <div style={{fontFamily: 'Cin', fontWeight: 700, fontSize: 32, letterSpacing: 10, color: '#ffd27a'}}>AUTHENTIC SOURCES</div>
            <div style={{width: 420, height: 6, margin: '18px 0 30px', background: 'linear-gradient(90deg,#e0644a,#ffd27a)', borderRadius: 4}} />
            {[
              'Sahih Muslim 2550a & 2550b',
              'Sahih al-Bukhari 3436 · 2482',
              'Imam an-Nawawi, al-Minhaj Sharh Sahih Muslim',
              'Surah at-Talaq 65:2 · Surah Maryam',
            ].map((s, i) => (
              <div key={i} style={{fontFamily: 'Bric', fontWeight: 700, fontSize: 36, color: '#fff7e6', textShadow: '0 3px 10px rgba(0,0,0,0.6)', marginBottom: 18}}>
                • {s}
              </div>
            ))}
          </div>
          <div style={{width: 560, height: 320, borderRadius: 22, border: '3px solid rgba(255,210,122,0.55)', background: 'linear-gradient(145deg, rgba(28,22,64,0.88), rgba(14,10,32,0.92))', boxShadow: '0 24px 60px rgba(0,0,0,0.55)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center'}}>
            <div style={{fontFamily: 'Bric', fontWeight: 800, fontSize: 22, letterSpacing: 5, color: '#ffd27a', marginBottom: 14}}>FIRST IN THE CRADLE</div>
            <div style={{fontFamily: 'Cin', fontWeight: 700, fontSize: 38, color: '#fff7e6', lineHeight: 1.25}}>Isa, Son of Maryam</div>
            <div style={{fontFamily: 'Bric', fontWeight: 600, fontSize: 24, color: '#cfd8ff', marginTop: 14}}>Surah Maryam · Story Continues Next</div>
          </div>
        </div>
      );
    },
  },
};
