import React from 'react';
import {Figure, POSE, walk, pray, blend, LOOKS, crowdLook, Bundle, Sheep, figJoints, Pose, ArticulatedHand} from './rig';
import {PAL, Pal, Light, Sky, Stars, Sun, Clouds, Ridge, Hill, Cypress, Olive, Palm, Grass, Birds, Motes, Fire, Tower, House, Awning, Dust, Debris, Rays, Moon, Rings, DivanSeat} from './env';
import {clamp, lerp, ss, eio, eout, hash, mix, D, back} from './lib';

export type Ctx = {
  t: number; lt: number; st: number; k: number; n: number; line: string; sd: number; dur: number;
  L: (d: number, ch: React.ReactNode, key?: string) => React.ReactNode;
};
export type Beat = {
  set: string; cams: number[][];
  R: (c: Ctx) => React.ReactNode;
  U?: (c: Ctx) => React.ReactNode;
  track?: (c: Ctx) => number[];
};

export const GY = 260;
export const TX = 470;

export const valley = (
  c: Ctx, p: Pal,
  o: {tower?: number; dmg?: number; build?: number; rubble?: number; lit?: number; sheep?: number; birds?: boolean; sun?: number[]; clouds?: boolean; shake?: number; gold?: number; noTower?: boolean; dustAmt?: number} = {},
) => {
  const {t, L} = c;
  const tx = o.tower ?? TX;
  return (
    <>
      {L(0.03, <><Sky p={p} id={'sky_' + c.line + '_' + c.k} />{p.star && <Stars t={t} seed={3} />}</>, 'sky')}
      {L(0.06, p.star ? <Moon x={-520} y={-540} /> : <Sun x={o.sun?.[0] ?? -480} y={o.sun?.[1] ?? -330} r={64} col={p.sun} t={t} />, 'sun')}
      {o.clouds !== false && L(0.11, <Clouds t={t} y={-550} n={7} col={mix(p.sky[2], '#ffffff', 0.45)} sh={mix(p.sky[1], p.light.shade, 0.16)} seed={c.sd % 7} op={p.star ? 0.28 : 0.88} />, 'cl')}
      {L(0.18, <Ridge y={44} amp={170} col={p.far} seed={1} sharp rim={p.light.key} />, 'r1')}
      {L(0.32, <Ridge y={114} amp={110} col={p.far2} seed={5} />, 'r2')}
      {L(
        0.52,
        <>
          <Hill y={172} amp={78} col={p.mid} seed={2} light={p.light.rim} />
          {[...Array(5)].map((_, i) => (
            <House key={'v' + i} x={-1150 + i * 95} y={162 - (i % 2) * 10} s={0.44} p={p} seed={i} t={t} dome={i === 2} lit={p.star ? 1 : 0} />
          ))}
          {[...Array(9)].map((_, i) => (
            <Cypress key={i} x={-1700 + i * 420 + (hash(i) - 0.5) * 120} y={175 - hash(i * 3) * 26} s={0.55 + hash(i * 5) * 0.2} col={p.tree} col2={p.tree2} t={t} seed={i} />
          ))}
        </>,
        'h1',
      )}
      {L(
        0.74,
        <>
          <Hill y={222} amp={40} col={mix(p.mid, p.near, 0.5)} seed={4} />
          {[...Array(6)].map((_, i) => (
            <Olive key={i} x={-1500 + i * 560} y={232} s={0.72 + hash(i * 2) * 0.28} col={p.tree2} col2={p.tree} t={t} seed={i} />
          ))}
          <Birds t={t} y={-420} n={o.birds === false ? 0 : 6} col={mix(p.light.shade, '#000000', 0.25)} />
        </>,
        'h2',
      )}
      {L(
        1.0,
        <>
          <rect x={-3200} y={GY - 10} width={6400} height={1500} fill={p.ground} />
          <rect x={-3200} y={GY - 10} width={6400} height={18} fill={mix(p.ground, p.light.key, 0.22)} opacity={0.55} />
          <path d={`M-1600,${GY + 700} C-700,${GY + 260} ${tx - 500},${GY + 90} ${tx - 30},${GY + 6} L${tx + 40},${GY + 6} C${tx - 380},${GY + 120} -500,${GY + 330} -1100,${GY + 760}Z`} fill={mix(p.ground, p.mud, 0.45)} opacity={0.85} />
          {[...Array(14)].map((_, i) => (
            <ellipse key={'r' + i} cx={(hash(i * 4.1) - 0.5) * 3200} cy={GY + 30 + hash(i * 2.3) * 200} rx={14 + hash(i) * 26} ry={8 + hash(i * 3) * 10} fill={mix(p.far2, p.ground, 0.4)} />
          ))}
          {!o.noTower && (
            <Tower x={tx} y={GY} p={p} t={t} dmg={o.dmg ?? 0} build={o.build ?? 1} rubble={o.rubble ?? 0} lit={o.lit ?? (p.star ? 1 : 0.6)} shake={o.shake ?? 0} gold={o.gold ?? 0} />
          )}
          {[...Array(o.sheep ?? 0)].map((_, i) => (
            <Sheep key={i} x={-900 + i * 150 + hash(i) * 90} y={GY + 40 + hash(i * 3) * 60} s={0.75} f={hash(i * 5) > 0.5 ? 1 : -1} t={t} seed={i} light={p.light} />
          ))}
          <Grass y={GY + 6} n={72} col={mix(p.ground, p.near, 0.6)} col2={mix(p.ground, p.light.key, 0.25)} t={t} seed={2} h={28} />
          <Motes t={t} n={24} col={mix(p.light.key, '#ffffff', 0.4)} seed={c.sd} />
          {o.dustAmt ? <Dust x={tx} y={GY} t={t} s={2} col={p.haze} n={10} op={o.dustAmt} /> : null}
        </>,
        'act',
      )}
    </>
  );
};

export const fg = (c: Ctx, p: Pal, n = 8) =>
  c.L(1.38, <Grass y={GY + 300} n={n} col={mix(p.near, p.light.shade, 0.52)} col2={mix(p.near, p.light.shade, 0.35)} t={c.t} seed={9} h={150} w={3200} />, 'fg');

export const DayTag: React.FC<{d: number; lt: number}> = ({d, lt}) => {
  const a = ss(0, 0.25, lt) * (1 - ss(2.2, 2.6, lt));
  const sc = back(clamp(lt / 0.35));
  return (
    <div style={{position: 'absolute', top: 70, left: 80, opacity: a, transform: `scale(${0.65 + 0.35 * sc})`, transformOrigin: 'left top', fontFamily: 'Cin', fontWeight: 700, fontSize: 64, color: '#fff7e0', letterSpacing: 6, textShadow: '0 6px 0 #7a261a, 0 12px 30px rgba(10,8,24,0.65)'}}>
      DAY {d}
      <span style={{fontSize: 32, marginLeft: 18, color: '#ffd27a'}}>{'●'.repeat(d)}{'○'.repeat(3 - d)}</span>
    </div>
  );
};

export const TagLine: React.FC<{text: string; lt: number; top?: number}> = ({text, lt, top = 76}) => {
  const a = ss(0.1, 0.5, lt);
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', opacity: a, fontFamily: 'Cin', fontWeight: 700, fontSize: 54, letterSpacing: 8, color: '#fff7e0', textShadow: '0 5px 0 #7a261a, 0 10px 30px rgba(10,8,24,0.75)', transform: `translateY(${(1 - eout(a)) * 18}px)`}}>
      {text}
    </div>
  );
};

// Clean interior prayer cell (NO clouds floating on indoor brick wall! Sky framed strictly behind window arch clip)
export const cell = (c: Ctx, o: {mob?: boolean} = {}) => {
  const {t, L} = c;
  const fl = 0.85 + 0.15 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29);
  const clipId = `win_${c.line}_${c.k}`;
  return (
    <>
      {L(
        0.6,
        <>
          <rect x={-2400} y={-1500} width={4800} height={3000} fill="#6e3d24" />
          <defs>
            <radialGradient id="cellg" cx="0.62" cy="0.35" r="0.72">
              <stop offset="0" stopColor="#d49558" />
              <stop offset="1" stopColor="#4f2a1a" />
            </radialGradient>
            <clipPath id={clipId}>
              <path d="M-100,170 L-100,-36 Q0,-150 100,-36 L100,170Z" />
            </clipPath>
          </defs>
          <rect x={-2400} y={-1500} width={4800} height={3000} fill="url(#cellg)" />
          {[...Array(24)].map((_, r) =>
            [...Array(11)].map((__, k) => (
              <rect key={r + '_' + k} x={-1450 + k * 260 + (r % 2) * 130} y={-880 + r * 64} width={250} height={58} rx={6} fill="#000" opacity={0.05 + hash(r * 9 + k) * 0.04} />
            )),
          )}
          <g transform="translate(540,-310)">
            <path d="M-120,180 L-120,-40 Q0,-170 120,-40 L120,180Z" fill="#3a2214" />
            <g clipPath={`url(#${clipId})`}>
              <rect x={-120} y={-160} width={240} height={340} fill={o.mob ? '#f59c56' : '#8ac6ee'} />
              <ellipse cx={-30 + ((t * 10) % 90)} cy={-40} rx={44} ry={16} fill="#ffffff" opacity={0.75} />
              {o.mob && [...Array(5)].map((_, i) => (
                <rect key={i} x={-90 + i * 40} y={120 - Math.abs(Math.sin(t * 5 + i)) * 36} width={9} height={70} fill="#2a1410" transform={`rotate(${Math.sin(t * 4 + i) * 28} ${-86 + i * 40} 160)`} />
              ))}
            </g>
          </g>
          <g transform="translate(-600,-120)">
            <path d="M-70,80 L-70,-20 Q0,-90 70,-20 L70,80Z" fill="#3e2416" />
            <ellipse cx={0} cy={70} rx={36} ry={10} fill="#b9773c" />
            <path d={`M24,62 q8,-${22 * fl} 0,-38 q-7,18 0,38`} fill="#ffd36b" />
            <circle cx={24} cy={40} r={120} fill="#ffbf5a" opacity={0.16 * fl} />
          </g>
        </>,
        'wall',
      )}
      {L(
        1.0,
        <>
          <rect x={-2600} y={GY - 20} width={5200} height={1400} fill="#54301c" />
          <rect x={-2600} y={GY - 20} width={5200} height={10} fill="#8a5634" />
          <Rays x={520} y={-400} a={-38} len={1100} w={260} t={t} col={o.mob ? '#ffc890' : '#ffe9b0'} op={0.26} />
          <rect x={-210} y={GY + 4} width={440} height={60} rx={6} fill="#8c2626" transform="skewX(-30)" />
          <rect x={-190} y={GY + 14} width={400} height={40} rx={4} fill="none" stroke="#f2c14e" strokeWidth={4} transform="skewX(-30)" />
          <Motes t={t} n={36} col="#fff0c0" area={[100, -500, 900, 900]} seed={5} r={2.5} rise={6} />
        </>,
        'floor',
      )}
    </>
  );
};
export const PRL: Light = {dir: 1, key: '#ffd9a0', shade: '#2a1410', rim: '#ffe7b8', k: 0.55};

// Readable illuminated manuscripts (NO Morse-code dash-dots!)
const SRC_META: Record<string, {title: string; quote: string}> = {
  '003': {title: 'SAHIH AL-BUKHARI 3436 · SAHIH MUSLIM 2550', quote: 'Three spoke in the cradle — narrated by Abu Hurayrah'},
  '010': {title: 'IMAM AN-NAWAWI · AL-MINHAJ', quote: 'A tall, narrow hermitage where none could interrupt his prayer'},
  '014': {title: 'SAHIH MUSLIM 2550a · ABU HURAYRAH', quote: 'She raised her palm flat above her brow, looking up toward him'},
  '026': {title: 'SAHIH MUSLIM 2550a', quote: 'Had she prayed that he be tempted into sin, he would have been'},
  '028': {title: 'SAHIH MUSLIM · BOOK OF VIRTUE', quote: 'Being dutiful to parents comes before voluntary prayer'},
  '056': {title: 'SAHIH AL-BUKHARI 3436', quote: 'He asked for water, performed ablution, and stood in prayer'},
  '059': {title: 'IMAM AN-NAWAWI · AL-MINHAJ', quote: 'When distress strikes, make ablution and pray before seeking aid'},
  '073': {title: 'SAHIH AL-BUKHARI 2482 · BOOK OF OPPRESSIONS', quote: 'Whoever pulls down a wall must build one like it'},
  '089': {title: 'IMAM AN-NAWAWI · AL-MINHAJ', quote: 'Make me free of sin, just as her heart is free before Allah'},
};

const bookScene = (c: Ctx) => {
  const {t, L} = c;
  const flip = (c.lt * 0.55) % 1;
  const fl = 0.85 + 0.15 * Math.sin(t * 12);
  const orn = (k: number) => (
    <g opacity={0.55}>
      <rect x={k * 36} y={-250} width={k * 260} height={210} rx={6} fill="none" stroke="#c8923a" strokeWidth={3} />
      <rect x={k * 48} y={-238} width={k * 236} height={24} rx={3} fill="#a83a24" opacity={0.7} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${k * 52},${-190 + i * 32} C${k * 100},${-198 + i * 32} ${k * 170},${-184 + i * 32} ${k * 240},${-190 + i * 32} C${k * 255},${-192 + i * 32} ${k * 268},${-186 + i * 32} ${k * 276},${-192 + i * 32}`}
          stroke="#422a18"
          strokeWidth={3.2}
          fill="none"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
  return (
    <>
      {L(0.4, <><rect x={-2400} y={-1500} width={4800} height={3000} fill="#1f1224" /><circle cx={0} cy={-100} r={880} fill="#4d2634" opacity={0.5} /><circle cx={-560} cy={-100} r={300} fill="#ffb24a" opacity={0.14 * fl} /></>, 'bg')}
      {L(1, <g>
        <path d="M-430,300 L430,300 L310,120 L-310,120Z" fill="#5a3420" />
        <path d="M-310,120 L310,120 L0,40Z" fill="#7a4628" />
        <g transform="translate(0,95)">
          <path d="M-380,0 Q-200,-30 0,0 L0,-300 Q-200,-330 -380,-300Z" fill="#f4e6c8" />
          <path d="M380,0 Q200,-30 0,0 L0,-300 Q200,-330 380,-300Z" fill="#efdfbe" />
          <g transform="translate(-360,0)">{orn(1)}</g>
          <g transform="translate(20,0)">{orn(1)}</g>
          <g transform={`scale(${Math.cos(flip * Math.PI)},1)`}>
            <path d="M0,0 Q180,-30 360,-4 L360,-300 Q180,-330 0,-300Z" fill={flip < 0.5 ? '#fbf1da' : '#e9d6b0'} opacity={0.95} />
          </g>
          <path d="M-6,-306 L6,-306 L6,10 L-6,10Z" fill="#c9a86a" />
          <path d="M-20,0 L-24,120 L-10,100 L-2,124 L0,0Z" fill="#b83b24" />
        </g>
        <g transform="translate(-560,240)">
          <rect x={-26} y={-120} width={52} height={120} rx={8} fill="#f4ead0" />
          <path d={`M0,-120 q14,-${30 * fl} 0,-62 q-12,30 0,62`} fill="#ffd36b" />
          <circle cx={0} cy={-150} r={140} fill="#ffc45a" opacity={0.14 * fl} />
        </g>
      </g>, 'bk')}
    </>
  );
};

const BookUI: React.FC<{line: string; lt: number}> = ({line, lt}) => {
  const m = SRC_META[line] ?? {title: 'SAHIH MUSLIM 2550 · SAHIH AL-BUKHARI 3436', quote: 'Authentic Narration'};
  const a = ss(0.12, 0.45, lt);
  return (
    <div style={{position: 'absolute', top: 92, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a}}>
      <div style={{fontFamily: 'Cin', fontWeight: 700, fontSize: 44, letterSpacing: 3, color: '#fff7e6', background: '#a83620', padding: '14px 36px', borderRadius: 12, boxShadow: '0 8px 0 #661e12, 0 20px 44px rgba(0,0,0,0.45)', border: '2px solid rgba(255,214,120,0.4)'}}>
        {m.title}
      </div>
      <div style={{marginTop: 22, maxWidth: 1360, textAlign: 'center', fontFamily: 'Bric', fontWeight: 700, fontSize: 38, color: '#ffe6ad', textShadow: '0 3px 14px rgba(0,0,0,0.85)', opacity: ss(0.4, 0.8, lt)}}>
        “{m.quote}”
      </div>
    </div>
  );
};

export const ether = (c: Ctx) => {
  const p = PAL.ether;
  const {t, L} = c;
  return (
    <>
      {L(0.03, <><Sky p={p} id={'eth_' + c.line + '_' + c.k} /><Stars t={t} n={200} seed={8} /></>, 'sk')}
      {L(0.2, <Ridge y={150} amp={90} col="#261e58" seed={3} />, 'r')}
      {L(0.5, <><Hill y={230} amp={60} col="#1e1848" seed={6} light="#8a6ad0" /><Motes t={t} n={38} col="#ffe6a8" area={[-1200, -700, 2400, 1000]} seed={2} rise={14} /></>, 'h')}
      {L(1, <rect x={-3200} y={GY + 20} width={6400} height={1400} fill="#18143a" />, 'g')}
    </>
  );
};

const Cradle: React.FC<{x: number; y: number; t: number; on: number; s?: number}> = ({x, y, t, on, s = 1}) => {
  const r = Math.sin(t * 1.6 + x) * 6;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={-60} r={160} fill="#ffe08a" opacity={0.24 * on} />
      <g transform={`rotate(${r} 0 0)`}>
        <path d="M-90,-10 Q0,40 90,-10" stroke="#8a5a32" strokeWidth={10} fill="none" />
        <path d="M-80,-40 Q-80,0 0,6 Q80,0 80,-40 Z" fill="#b9773c" />
        <path d="M-80,-40 L80,-40" stroke="#d9a060" strokeWidth={8} />
        <Bundle x={0} y={-48} s={1.08} t={t} glow={on * 0.55} wig={on} />
      </g>
    </g>
  );
};

// Crystal-clear recognizable silhouettes for Balance Scale (NO unreadable rabbit ears/beans!)
const ScaleGlyph: React.FC<{kind: 'mother' | 'prayermat' | 'purity'; x: number; y: number}> = ({kind, x, y}) => (
  <g transform={`translate(${x},${y})`} fill="#fff4d2" stroke="#6a3e10" strokeWidth={2}>
    {kind === 'mother' && (
      /* Unmistakable open palm + crescent mother heart silhouette */
      <g>
        <path d="M-26,34 L-26,-6 Q-26,-16 -18,-14 L-18,-36 Q-12,-44 -6,-36 L-6,-42 Q0,-50 6,-42 L6,-36 Q12,-44 18,-34 L18,-6 Q28,-16 34,-6 L16,34 Z" />
        <circle cx={0} cy={6} r={10} fill="#e0644a" stroke="none" />
      </g>
    )}
    {kind === 'prayermat' && (
      /* Unmistakable arched prayer rug + tasbih beads */
      <g>
        <rect x={-30} y={-42} width={60} height={82} rx={5} fill="#b83628" />
        <path d="M-18,22 L-18,-14 Q0,-34 18,-14 L18,22 Z" fill="#f7e4b2" stroke="none" />
        <line x1={-30} y1={-46} x2={30} y2={-46} stroke="#ffd27a" strokeWidth={3} strokeDasharray="4 4" />
        <line x1={-30} y1={44} x2={30} y2={44} stroke="#ffd27a" strokeWidth={3} strokeDasharray="4 4" />
      </g>
    )}
    {kind === 'purity' && (
      /* Radiant crescent + pure pearl star */
      <g>
        <circle cx={0} cy={-2} r={34} fill="#ffd870" />
        <path d="M0,-28 L7,-8 L28,-8 L11,5 L17,25 L0,13 L-17,25 L-11,5 L-28,-8 L-7,-8 Z" fill="#fffaf0" stroke="none" />
      </g>
    )}
  </g>
);

export const BalanceScale: React.FC<{t: number; tilt: number; LKind: 'mother' | 'prayermat' | 'purity'; RKind: 'mother' | 'prayermat' | 'purity'; lLabel: string; rLabel: string}> = ({
  t, tilt, LKind, RKind, lLabel, rLabel,
}) => {
  const a = tilt + 2.2 * Math.sin(t * 2.2) * Math.exp(-0.15 * (t % 10));
  const gold = '#f5c542';
  const g2 = '#c8901e';
  const pan = (side: number, kind: 'mother' | 'prayermat' | 'purity', label: string) => {
    const px = side * 310 * Math.cos(a * D);
    const py = side * 310 * Math.sin(a * D);
    return (
      <g transform={`translate(${px},${py})`}>
        <path d="M0,0 L-96,196 M0,0 L96,196" stroke={g2} strokeWidth={4} />
        <path d="M-136,196 Q0,270 136,196Z" fill={gold} />
        <ScaleGlyph kind={kind} x={0} y={146} />
        <rect x={-148} y={258} width={296} height={46} rx={12} fill="#14102c" stroke="#f5c542" strokeWidth={2} opacity={0.9} />
        <text x={0} y={288} textAnchor="middle" fontFamily="Bric" fontWeight={800} fontSize={23} fill="#ffe4a4" letterSpacing={1.5}>{label}</text>
      </g>
    );
  };
  return (
    <g transform="translate(0,-240)">
      <rect x={-14} y={-20} width={28} height={420} fill={g2} />
      <path d="M-130,400 L130,400 L76,356 L-76,356Z" fill={gold} />
      <g transform={`rotate(${a})`}>
        <rect x={-330} y={-10} width={660} height={20} rx={10} fill={gold} />
      </g>
      <circle r={26} fill={gold} />
      {pan(-1, LKind, lLabel)}
      {pan(1, RKind, rLabel)}
    </g>
  );
};

const town = (c: Ctx, p: Pal, o: {crowd?: number; awn?: boolean} = {}) => {
  const {t, L} = c;
  return (
    <>
      {L(0.03, <Sky p={p} id={'ts_' + c.line + '_' + c.k} />, 's')}
      {L(0.06, <Sun x={-600} y={-380} r={60} col={p.sun} t={t} />, 'sun')}
      {L(0.12, <Clouds t={t} y={-520} n={6} col="#ffffff" sh={mix(p.sky[1], '#8aa0c0', 0.3)} seed={2} />, 'c')}
      {L(0.25, <><Ridge y={80} amp={120} col={p.far} seed={4} />{[...Array(14)].map((_, i) => <House key={i} x={-1800 + i * 270} y={136} s={0.55} p={{...p, mud: mix(p.mud, p.far, 0.45)}} seed={i + 20} t={t} dome={i % 4 === 1} />)}</>, 'far')}
      {L(0.55, <>{[...Array(10)].map((_, i) => <House key={i} x={-1700 + i * 380} y={208} s={0.85} p={p} seed={i + 5} t={t} dome={i % 3 === 0} w={240 + (i % 3) * 40} h={180 + (i % 2) * 60} />)}<Birds t={t} y={-300} n={5} col="#3a2a3a" /></>, 'mid')}
      {L(
        1.0,
        <>
          <rect x={-3000} y={GY - 20} width={6000} height={1400} fill={mix(p.mud, '#e8d8b8', 0.38)} />
          <rect x={-3000} y={GY - 20} width={6000} height={14} fill={mix(p.mud, '#fff2d8', 0.5)} />
          {o.awn !== false &&
            [...Array(5)].map((_, i) => (
              <g key={i}>
                <Awning x={-1500 + i * 760} y={GY - 210} w={300} c1={['#e05a3a', '#3596a4', '#e5b23e', '#763b74', '#1f9e75'][i]} c2="#fff2d8" t={t} seed={i} />
                {[...Array(6)].map((_, j) => (
                  <circle key={j} cx={-1600 + i * 760 + j * 34} cy={GY - 60 - (j % 2) * 14} r={16} fill={['#ff8a3a', '#e0404a', '#ffd34d', '#7ec850'][(i + j) % 4]} />
                ))}
                <rect x={-1650 + i * 760} y={GY - 50} width={300} height={54} fill="#8a5634" />
              </g>
            ))}
          {[...Array(o.crowd ?? 6)].map((_, i) => {
            const dir = i % 2 ? 1 : -1;
            const sp = 42 + hash(i) * 32;
            const x = (((hash(i * 3) * 3600 + dir * c.t * sp) % 3600) + 3600) % 3600 - 1800;
            return <Figure key={i} x={x} y={GY + 30 + (i % 3) * 30} s={0.78} f={dir} look={crowdLook(i + 3)} pose={walk(c.t * (5.2 + hash(i) * 2) + i, 0.8)} t={c.t} vel={sp * dir} light={p.light} cast={0.6} holdN={i % 4 === 0 ? 'jug' : null} />;
          })}
        </>,
        'act',
      )}
    </>
  );
};

const motherWalk = (x: number, t: number, ph: number, f = 1) => ({x, look: LOOKS.mother, pose: walk(ph, 0.7, {...POSE.stand, torso: 9}), holdN: 'staff' as const, f, t, vel: 40 * f});
const callPose = (u: number, up = 1): Pose => ({...POSE.stand, torso: lerp(4, -6, up * u), head: lerp(10, -36, up * u), shF: lerp(-4, 150, u), elF: lerp(8, 20, u), shN: 0, elN: 0});

export const B_ACT1: Record<string, Beat> = {
  // Cold Open (<= 23s!)
  ruin_axes: {
    set: 'ruin',
    cams: [[TX - 120, -40, 1.65], [TX - 40, 20, 2.2]],
    R: (c) => {
      const p = PAL.ruin;
      const d0 = 0.28 + 0.32 * clamp(c.lt / Math.max(2, c.dur));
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
            <Debris x={TX + ((m as any).f ? 58 : -58)} y={GY - 90 - i * 25} t={c.t} t0={last} n={6} col={p.mud} seed={i * 11 + Math.floor(last)} gy={120} />
          </React.Fragment>
        );
      });
      return <>{valley(c, p, {dmg: d0, shake, lit: 0.3, dustAmt: 0.35})}{c.L(1, <>{parts}</>, 'ax')}{fg(c, p)}</>;
    },
  },
  ruin_crumble: {
    set: 'ruin',
    cams: [[TX, -160, 1.2], [TX - 80, -210, 1.45]],
    R: (c) => {
      const p = PAL.ruin;
      const rb = clamp(0.2 + 0.7 * c.lt / Math.max(2, c.dur));
      return (
        <>
          {valley(c, p, {dmg: 0.8, rubble: rb, shake: 0.55, lit: 0, dustAmt: 0.8})}
          {c.L(1, <>{[0, 1, 2, 3].map((k) => <Debris key={k} x={TX + (k - 1.5) * 40} y={GY - 340 + k * 30} t={c.t} t0={Math.floor(c.t / 0.6) * 0.6 - k * 0.14} n={6} col={p.mud} seed={k * 7} gy={340} />)}<Dust x={TX} y={GY - 30} t={c.t} s={2.4} col={p.haze} n={10} op={0.75} /></>, 'co')}
          {fg(c, p)}
        </>
      );
    },
  },
  ruin_drag_cold: {
    set: 'ruin',
    cams: [[0, -40, 1.55]],
    track: (c) => [TX - 260 - c.lt * 55, 0],
    R: (c) => {
      const p = PAL.ruin;
      const jx = TX - 240 - c.lt * 55;
      const J = {x: jx, y: GY + 40, s: 1, f: -1, look: LOOKS.jurayj, pose: {...walk(c.lt * 4.5, 0.5), torso: -12, head: 18}, t: c.t};
      const jj = figJoints(J as any);
      return (
        <>
          {valley(c, p, {dmg: 0.85, rubble: 0.9, lit: 0, dustAmt: 0.5})}
          {c.L(1, <>
            <Figure {...J} light={p.light} cast={0.8} vel={-55} />
            <Figure x={jx - 130} y={GY + 46} s={1} f={-1} look={crowdLook(2)} pose={{...walk(c.lt * 6, 0.8), torso: 16}} aimFW={[jj.N[0] - 10, jj.N[1] + 50]} t={c.t} vel={-55} light={p.light} cast={0.8} />
            <Figure x={jx - 72} y={GY + 70} s={1.02} f={-1} look={crowdLook(5)} pose={{...walk(c.lt * 6 + 2, 0.8), torso: 14}} aimFW={[jj.N[0] + 10, jj.N[1] + 58]} t={c.t} vel={-55} light={p.light} cast={0.8} />
            <Dust x={jx} y={GY + 50} t={c.t} s={1.1} col={p.haze} n={6} op={0.45} />
          </>, 'dr')}
          {fg(c, p)}
        </>
      );
    },
  },
  cold_baby: {
    set: 'ruin',
    cams: [[TX - 160, -80, 1.7], [TX - 120, -100, 1.35]],
    R: (c) => {
      const p = PAL.dusk;
      const eld = {x: TX - 80, y: GY + 40, s: 1.05, f: -1, look: crowdLook(4), pose: {...POSE.stand, torso: -4}, t: c.t};
      const ej = figJoints(eld as any);
      const bx = ej.N[0] - 48;
      const by = ej.N[1] + 82;
      return (
        <>
          {valley(c, p, {dmg: 0.9, rubble: 0.95, lit: 0, sun: [-700, -40]})}
          {c.L(1, <>
            <Figure x={TX - 310} y={GY + 40} s={1} look={LOOKS.jurayj} pose={{...POSE.stand, torso: 12, head: 14}} t={c.t} light={p.light} cast={1.2} />
            <Figure {...eld} aimNW={[bx - 16, by]} aimFW={[bx + 14, by + 6]} light={{...p.light, key: '#fff2c0'}} />
            <Bundle x={bx} y={by - 6} s={1.05} r={180} t={c.t} glow={0.75 + 0.25 * Math.sin(c.t * 3)} />
          </>, 'cb')}
          {fg(c, p)}
        </>
      );
    },
  },
  why_slam: {
    set: 'valley',
    cams: [[150, -100, 1.15]],
    R: (c) => {
      const p = PAL.dusk;
      return (
        <>
          {valley(c, p, {sun: [-700, -100], lit: 1})}
          {c.L(1, <><Figure x={130} y={GY + 30} s={0.92} look={LOOKS.mother} pose={{...POSE.stand, head: -30, shF: 150, elF: 20}} holdN="staff" t={c.t} light={p.light} cast={1.5} wind={1.4} /><Bundle x={-260} y={GY - 120} s={1.25} t={c.t} glow={0.7} /></>, 'q')}
          {fg(c, p)}
        </>
      );
    },
    U: (c) => {
      const a = ss(0.1, 0.35, c.lt);
      return (
        <div style={{position: 'absolute', top: 100, width: '100%', textAlign: 'center', fontFamily: 'Cin', fontWeight: 700, fontSize: 165, color: '#fff7e6', opacity: a, transform: `scale(${0.75 + 0.25 * back(clamp(c.lt / 0.4))})`, textShadow: '0 10px 0 #7a261a, 0 22px 60px rgba(0,0,0,0.65)'}}>
          WHY?
        </div>
      );
    },
  },
  book_intro: {set: 'book', cams: [[0, -40, 1.08]], R: (c) => bookScene(c), U: (c) => <BookUI line="003" lt={c.lt} />},
  book_source: {set: 'book', cams: [[0, -40, 1.06], [70, -20, 1.24]], R: (c) => bookScene(c), U: (c) => <BookUI line={c.line} lt={c.lt} />},
  book_nawawi: {set: 'book', cams: [[40, -30, 1.1], [-40, -20, 1.25]], R: (c) => bookScene(c), U: (c) => <BookUI line={c.line} lt={c.lt} />},

  // Ch 1
  cradle_three: {
    set: 'ether',
    cams: [[0, -60, 1.0], [0, -100, 1.2]],
    R: (c) => {
      const on = (i: number) => ss(i * 0.85, i * 0.85 + 0.45, c.lt);
      return (
        <>
          {ether(c)}
          {c.L(1, <>
            <g opacity={on(0)}>
              <Rays x={-560} y={-900} a={0} len={1180} w={120} t={c.t} col="#fff2c0" op={0.38} />
              <path d="M-560,-520 l14,34 l36,4 l-28,22 l10,36 l-32,-20 l-32,20 l10,-36 l-28,-22 l36,-4z" fill="#fff6d0" />
              <Palm x={-500} y={GY + 30} s={0.85} col="#26205a" t={c.t} />
            </g>
            <Cradle x={0} y={GY + 10} t={c.t} on={on(1)} />
            <Cradle x={560} y={GY + 10} t={c.t + 2} on={on(2)} />
          </>, 'cr')}
        </>
      );
    },
    U: (c) => (
      <div style={{position: 'absolute', top: 110, width: '100%', display: 'flex', justifyContent: 'center', gap: 380, fontFamily: 'Cin', fontWeight: 700, fontSize: 92, color: '#ffe8a0', textShadow: '0 0 28px rgba(255,220,140,0.7)'}}>
        {[1, 2, 3].map((n, i) => <span key={n} style={{opacity: ss(i * 0.85, i * 0.85 + 0.45, c.lt)}}>{n}</span>)}
      </div>
    ),
  },
  isa_star: {
    set: 'ether',
    cams: [[0, -160, 1.1], [60, -210, 1.35]],
    R: (c) => (
      <>
        {ether(c)}
        {c.L(1, <>
          <Rays x={0} y={-1000} a={0} len={1300} w={170} t={c.t} col="#fff2c0" op={0.42} />
          <g transform={`translate(0,-560) scale(${1.4 + 0.08 * Math.sin(c.t * 2)}) rotate(${c.t * 5})`}>
            <path d="M0,-40 l12,28 l30,4 l-22,20 l8,30 l-28,-16 l-28,16 l8,-30 l-22,-20 l30,-4z" fill="#fff6d0" />
          </g>
          <circle cx={0} cy={-560} r={140} fill="#fff2c0" opacity={0.2} />
          <Palm x={80} y={GY + 30} s={1.15} col="#1e1a4a" t={c.t} />
        </>, 's')}
      </>
    ),
    U: (c) => <TagLine text="ISA, SON OF MARYAM · SURAH MARYAM" lt={c.lt} top={84} />,
  },
  cradle_two_three: {
    set: 'ether',
    cams: [[240, -60, 1.15], [280, -80, 1.35]],
    R: (c) => (
      <>
        {ether(c)}
        {c.L(1, <>
          <g opacity={0.35}><Palm x={-500} y={GY + 30} s={0.8} col="#26205a" t={c.t} /></g>
          <Cradle x={0} y={GY + 10} t={c.t} on={ss(0.1, 0.7, c.lt)} />
          <Cradle x={560} y={GY + 10} t={c.t + 1.5} on={ss(0.5, 1.2, c.lt)} />
        </>, 'cr23')}
      </>
    ),
    U: (c) => <TagLine text="TWO CHILDREN AMONG BANU ISRA'IL" lt={c.lt} top={84} />,
  },
  ancient_map: {
    set: 'map',
    cams: [[0, -40, 1.06], [80, -60, 1.24]],
    R: (c) => {
      const u = ss(0, 2.2, c.lt);
      return (
        <>
          {c.L(0.4, <rect x={-2600} y={-1500} width={5200} height={3000} fill="#241626" />, 'b')}
          {c.L(1, <g>
            <path d="M-720,-380 L720,-400 L740,370 L-740,390Z" fill="#ecd8ac" stroke="#b08a52" strokeWidth={10} />
            <path d="M-300,-380 Q-360,-200 -320,-40 Q-280,120 -360,360 L-740,390 L-720,-380Z" fill="#70b2d4" opacity={0.5} />
            {[...Array(9)].map((_, i) => <path key={i} d={`M${-140 + (i % 3) * 170},${-200 + Math.floor(i / 3) * 150} l42,-64 l42,64z`} fill="#ad8352" opacity={0.72} />)}
            <path d="M-200,250 C0,150 100,0 260,-60" stroke="#b83b24" strokeWidth={8} fill="none" strokeDasharray="20 14" strokeDashoffset={-c.t * 36} opacity={u} />
            <g transform={`translate(260,-60) scale(${1 + 0.08 * Math.sin(c.t * 4)})`}>
              <circle r={48} fill="#b83b24" opacity={0.25} />
              <path d="M-18,30 L-14,-44 L14,-44 L18,30Z M-16,-44 L-16,-54 L16,-54 L16,-44Z" fill="#6b3416" />
            </g>
          </g>, 'm')}
        </>
      );
    },
    U: (c) => (
      <>
        <TagLine text="AMONG THE CHILDREN OF ISRAEL" lt={c.lt} top={68} />
        <div style={{position: 'absolute', bottom: 200, width: '100%', textAlign: 'center', fontFamily: 'Bric', fontWeight: 800, fontSize: 40, letterSpacing: 7, color: '#ffe6ad', opacity: ss(0.6, 1.0, c.lt)}}>LONG BEFORE ISLAM</div>
      </>
    ),
  },
  tower_build_early: {
    set: 'valley',
    cams: [[TX - 100, -120, 1.3], [TX, -200, 1.06]],
    R: (c) => {
      const p = PAL.day;
      const b = clamp(0.2 + (c.lt / Math.max(3, c.dur)) * 0.8);
      const cyc = (c.lt % 2.8) / 2.8;
      const x = lerp(TX - 360, TX - 90, Math.sin(cyc * Math.PI));
      const goingR = cyc < 0.5;
      return (
        <>
          {valley(c, p, {build: b, sheep: 3})}
          {c.L(1, <>
            <Figure x={x} y={GY + 20} s={0.82} f={goingR ? 1 : -1} look={LOOKS.jurayj} pose={walk(c.lt * 7, 0.8)} aimN={goingR ? [28, -190] : null} aimF={goingR ? [20, -196] : null} holdN={goingR ? 'brick' : null} t={c.t} light={p.light} cast={-1} vel={goingR ? 55 : -55} />
            <Dust x={TX} y={GY} t={c.t} s={0.6} col={p.haze} n={5} op={0.45} />
          </>, 'jb')}
          {fg(c, p)}
        </>
      );
    },
  },
  shepherd_dusk: {
    set: 'valley',
    cams: [[0, -80, 1.15], [160, -100, 1.45]],
    track: (c) => [-380 + c.lt * 40 + 160, 0],
    R: (c) => {
      const p = PAL.gold;
      const x = -380 + c.lt * 40;
      return (
        <>
          {valley(c, p, {sun: [-700, -220]})}
          {c.L(1, <>
            {[...Array(7)].map((_, i) => <Sheep key={i} x={x - 110 - i * 68} y={GY + 34 + (i % 2) * 32} s={0.8} t={c.t} seed={i} walkV={1} graze={0} light={p.light} />)}
            <Figure x={x} y={GY + 40} s={0.95} look={LOOKS.shepherd} pose={walk(c.lt * 6, 0.8)} holdN="staff" t={c.t} vel={40} light={p.light} cast={-1.2} />
          </>, 'sh')}
          {fg(c, p)}
        </>
      );
    },
  },

  // Ch 2
  cell_calm: {
    set: 'cell',
    cams: [[20, 10, 1.4], [60, -30, 1.9]],
    R: (c) => <>{cell(c)}{c.L(1, <Figure x={20} y={GY + 30} s={1.15} look={LOOKS.jurayj} pose={POSE.qiyam} t={c.t} light={PRL} cast={-0.9} />, 'j')}</>,
  },
  mother_distant: {
    set: 'valley',
    cams: [[0, -100, 1.05], [-100, -60, 1.2]],
    R: (c) => {
      const p = PAL.dawn;
      return <>{valley(c, p, {sun: [-600, -160], sheep: 4, lit: 1})}{c.L(1, <Figure {...motherWalk(-580 + c.lt * 34, c.t, c.lt * 4.5)} y={GY + 30} s={0.68} light={p.light} cast={1.2} />, 'm')}{fg(c, p)}</>;
    },
  },
  mother_walk: {
    set: 'valley',
    cams: [[0, -40, 1.6]],
    track: (c) => [-380 + c.lt * 34 + 120, 0],
    R: (c) => {
      const p = PAL.gold;
      const x = -380 + c.lt * 34;
      return <>{valley(c, p, {sheep: 5, sun: [-700, -260]})}{c.L(1, <Figure {...motherWalk(x, c.t, c.lt * 4.6)} y={GY + 40} s={0.92} light={p.light} cast={-1.1} />, 'm')}{fg(c, p)}</>;
    },
  },
  mother_brow: {
    set: 'valley',
    cams: [[160, -40, 2.0], [180, -80, 2.4]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0.1, 0.7, c.lt);
      const m = {...POSE.stand, torso: lerp(6, -2, u), head: lerp(10, -24, u)};
      const J = figJoints({x: 150, y: GY + 30, s: 1, look: LOOKS.mother, pose: m, t: c.t});
      return <>{valley(c, p, {sheep: 3, sun: [-700, -260]})}{c.L(1, <Figure x={150} y={GY + 30} s={1} look={LOOKS.mother} pose={m} aimNW={[J.head[0] + 34, J.head[1] - 4]} holdF="staff" t={c.t} light={p.light} cast={-1} wind={1.2} />, 'm')}{fg(c, p)}</>;
    },
  },
  mother_brow_close: {
    set: 'valley',
    cams: [[160, -100, 2.3], [190, -130, 2.6]],
    R: (c) => {
      const p = PAL.gold;
      const m = {...POSE.stand, torso: -4, head: -30};
      const J = figJoints({x: 140, y: GY + 40, s: 1.15, look: LOOKS.mother, pose: m, t: c.t});
      return <>{valley(c, p, {sheep: 2, sun: [-700, -260]})}{c.L(1, <Figure x={140} y={GY + 40} s={1.15} look={LOOKS.mother} pose={m} aimNW={[J.head[0] + 36, J.head[1] - 4]} holdF="staff" t={c.t} light={p.light} cast={-1} wind={1.3} />, 'm')}{fg(c, p)}</>;
    },
  },
  mother_call: {
    set: 'valley',
    cams: [[260, -170, 1.3], [160, -60, 1.9]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0, 0.7, c.lt);
      const m = callPose(u);
      const fx = 150;
      const fy = GY + 30;
      return (
        <>
          {valley(c, p, {sheep: 3, sun: [-700, -260], lit: 0.9})}
          {c.L(1, <>
            <Rings x0={fx + 30} y0={fy - 295} x1={TX} y1={GY - 470} t={c.t} on={u} />
            <Figure x={fx} y={fy} s={1} look={LOOKS.mother} pose={{...m, torso: m.torso - Math.sin(c.lt * 2.4) * 2.5}} t={c.t} light={p.light} cast={-1} wind={1.3} holdN="staff" />
            <g transform={`translate(${TX},${GY - 442})`}><Figure x={0} y={0} s={0.2} look={LOOKS.jurayj} pose={POSE.qiyam} t={c.t} light={p.light} /></g>
          </>, 'm')}
          {fg(c, p)}
        </>
      );
    },
  },
  cell_hear: {
    set: 'cell',
    cams: [[20, -40, 2.0], [60, -80, 2.4]],
    R: (c) => {
      const turn = ss(0.3, 1.0, c.lt) * (1 - ss(3.0, 4.2, c.lt));
      const pose = {...POSE.qiyam, head: lerp(10, -14, turn), torso: lerp(0, -4, turn), hc: 1 - turn * 0.5, shN: 16, elN: 70 * turn};
      return <>{cell(c)}{c.L(1, <><Rings x0={420} y0={-200} x1={90} y1={-90} t={c.t} col="#fff2c4" on={0.95} n={5} /><Figure x={20} y={GY + 30} s={1.15} look={LOOKS.jurayj} pose={pose} t={c.t} light={PRL} cast={-0.9} /></>, 'j')}</>;
    },
  },
  cell_pray: {
    set: 'cell',
    cams: [[0, 20, 1.5], [40, -10, 1.85]],
    R: (c) => <>{cell(c)}{c.L(1, <Figure x={20} y={GY + 30} s={1.15} look={LOOKS.jurayj} pose={pray(c.t + c.sd * 0.3)} t={c.t} light={PRL} cast={-0.9} />, 'j')}</>,
  },
  days_montage: {
    set: 'valley',
    cams: [[150, -140, 1.15], [240, -180, 1.04]],
    R: (c) => {
      const per = Math.max(3.2, c.dur * 0.5);
      const u = (c.lt % per) / per;
      const p = PAL.dawn;
      const sunA = -150 + u * 120;
      const sx = Math.cos(sunA * D) * 860;
      const sy = -60 + Math.sin(sunA * D) * 560;
      const mx = u < 0.35 ? lerp(-650, 120, eio(u / 0.35)) : u < 0.72 ? 120 : lerp(120, -650, eio((u - 0.72) / 0.28));
      const pose = u < 0.35 || u > 0.72 ? walk(c.lt * 8, 0.8, {...POSE.stand, torso: 9}) : callPose(ss(0.36, 0.45, u));
      return <>{valley(c, p, {sun: [sx, sy], sheep: 4, lit: 1})}{c.L(1, <Figure x={mx} y={GY + 30} s={0.82} f={u > 0.72 ? -1 : 1} look={LOOKS.mother} pose={pose} holdN="staff" t={c.t} light={p.light} cast={sx > 0 ? -1.2 : 1.2} vel={u < 0.35 || u > 0.72 ? 55 : 0} />, 'm')}{fg(c, p)}</>;
    },
    U: (c) => <DayTag d={2} lt={c.lt % 4} />,
  },
  mother_dusk: {
    set: 'valley',
    cams: [[160, -90, 1.5], [140, -40, 1.9]],
    R: (c) => {
      const p = PAL.dusk;
      const pose = {...POSE.slump, torso: 10, head: -24};
      return <>{valley(c, p, {sheep: 3, sun: [-740, -100], lit: 0.2})}{c.L(1, <Figure x={150} y={GY + 30} s={1} look={LOOKS.mother} pose={pose} holdN="staff" t={c.t} light={p.light} cast={1.4} wind={1.4} />, 'm')}{fg(c, p)}</>;
    },
    U: (c) => <DayTag d={3} lt={c.lt} />,
  },
  mother_call_dusk: {
    set: 'valley',
    cams: [[240, -150, 1.35]],
    R: (c) => {
      const p = PAL.dusk;
      const fx = 150;
      const fy = GY + 30;
      return <>{valley(c, p, {sheep: 2, sun: [-740, -100], lit: 0})}{c.L(1, <><Rings x0={fx + 30} y0={fy - 295} x1={TX} y1={GY - 470} t={c.t} on={0.75} /><Figure x={fx} y={fy} s={1} look={LOOKS.mother} pose={callPose(0.8)} holdN="staff" t={c.t} light={p.light} cast={1.4} /></>, 'md')}{fg(c, p)}</>;
    },
  },
  window_silent: {
    set: 'valley',
    cams: [[TX, -240, 2.3], [TX - 40, -200, 1.8]],
    R: (c) => <>{valley(c, PAL.dusk, {lit: 0, sun: [-740, -100]})}{c.L(1, <Birds t={c.t} y={-280} n={4} s={1.3} col="#2a1e2e" sp={85} />, 'ws')}</>,
  },
  mother_dua_prep: {
    set: 'valley',
    cams: [[150, -60, 1.8]],
    R: (c) => {
      const p = PAL.dusk;
      const u = ss(0, 1.2, c.lt);
      const m = {...POSE.stand, torso: -2, head: -18, shN: lerp(0, 130, u), elN: lerp(0, 24, u), shF: lerp(0, 120, u), elF: lerp(0, 28, u)};
      return <>{valley(c, p, {sheep: 2, sun: [-760, -120], lit: 0})}{c.L(1, <Figure x={150} y={GY + 30} s={1} look={LOOKS.mother} pose={m} t={c.t} light={p.light} cast={1.5} wind={2.0} />, 'm')}{fg(c, p)}</>;
    },
  },
  mother_dua_sky: {
    set: 'valley',
    cams: [[150, -70, 1.8], [130, -130, 1.35]],
    R: (c) => {
      const p = PAL.dusk;
      const m = {...POSE.stand, torso: -4, head: -22, shN: 150, elN: 24, shF: 140, elF: 28};
      return (
        <>
          {valley(c, p, {sheep: 2, sun: [-760, -120], lit: 0})}
          {c.L(1, <>
            <Rays x={150} y={-900} a={0} len={1180} w={170} t={c.t} col="#ffd8a0" op={0.26} />
            <Figure x={150} y={GY + 30} s={1} look={LOOKS.mother} pose={m} t={c.t} light={p.light} cast={1.5} wind={2.2} />
            <Motes t={c.t} n={22} col="#ffe0b0" area={[0, -400, 300, 700]} seed={7} rise={55} />
          </>, 'md')}
          {fg(c, p)}
        </>
      );
    },
  },
  dua_echo_cut: {
    set: 'valley',
    cams: [[TX - 40, -160, 1.3], [TX, -100, 1.6]],
    R: (c) => {
      const p = PAL.dusk;
      return (
        <>
          {valley(c, p, {sun: [-760, -120], lit: 1, shake: 0.2})}
          {c.L(1, <g opacity={0.48}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(${TX - 60 + i * 60},${GY - 160}) rotate(${-35 + Math.sin(c.t * 3.5 + i * 2) * 35})`}><rect x={-4} y={-140} width={9} height={150} fill="#140c18" /><path d="M-4,-140 l-40,-14 q-6,22 6,40z" fill="#140c18" /></g>)}</g>, 'ax')}
          {fg(c, p)}
        </>
      );
    },
  },
  scale_duties: {
    set: 'ether',
    cams: [[0, -40, 1.02], [0, 0, 1.16]],
    R: (c) => (
      <>
        {ether(c)}
        {c.L(1, <BalanceScale t={c.lt + 2} tilt={lerp(0, -14, ss(0, 1.1, c.lt))} LKind="mother" RKind="prayermat" lLabel="MOTHER (OBLIGATORY)" rLabel="NAFL (VOLUNTARY)" />, 'sc')}
      </>
    ),
  },

  // Ch 3
  town_market: {
    set: 'town',
    cams: [[0, -60, 1.3], [260, -40, 1.65]],
    track: (c) => [-180 + c.lt * 20, 0],
    R: (c) => {
      const p = PAL.day;
      const g = 0.5 + 0.5 * Math.sin(c.lt * 2.2);
      return (
        <>
          {town(c, p)}
          {c.L(1, <>
            <Figure x={-120} y={GY + 60} s={0.95} look={crowdLook(1)} pose={{...POSE.stand, shN: lerp(20, 115, g), elN: 12, head: 4}} t={c.t} light={p.light} cast={0.7} />
            <Figure x={40} y={GY + 60} s={0.95} f={-1} look={crowdLook(4)} pose={{...POSE.stand, shN: 42, elN: lerp(36, 78, 1 - g), head: 8 + 6 * Math.sin(c.t * 3)}} t={c.t} light={p.light} cast={0.7} />
            <Figure x={260} y={GY + 70} s={1.0} look={crowdLook(6)} pose={{...POSE.stand, shN: 95 + 8 * Math.sin(c.t * 2), elN: 14, head: -6}} t={c.t} light={p.light} cast={0.7} />
          </>, 'tm')}
        </>
      );
    },
  },
  town_well: {
    set: 'town',
    cams: [[0, -40, 1.6], [100, -100, 2.0]],
    R: (c) => {
      const p = PAL.day;
      const pull = Math.sin(c.lt * 3.2);
      const ry = GY - 95 + pull * 28;
      return (
        <>
          {town(c, p, {crowd: 4, awn: false})}
          {c.L(1, <>
            <g transform={`translate(80,${GY + 40})`}>
              <ellipse cx={0} cy={0} rx={120} ry={30} fill="#8a7a6a" />
              <rect x={-120} y={-90} width={240} height={90} fill="#a89480" />
              <rect x={-130} y={-100} width={260} height={18} rx={6} fill="#8a7a6a" />
              <line x1={-100} y1={-100} x2={-100} y2={-280} stroke="#6a4a2a" strokeWidth={12} />
              <line x1={100} y1={-100} x2={100} y2={-280} stroke="#6a4a2a" strokeWidth={12} />
              <line x1={-110} y1={-280} x2={110} y2={-280} stroke="#6a4a2a" strokeWidth={10} />
              <line x1={0} y1={-280} x2={0} y2={-150 + pull * 30} stroke="#d9c49a" strokeWidth={4} />
              <rect x={-22} y={-150 + pull * 30} width={44} height={40} rx={6} fill="#7a5a3a" />
              {/* splashing water shimmer */}
              <ellipse cx={0} cy={-96} rx={16 + pull * 5} ry={5} fill="#8ad4f5" opacity={0.75} />
            </g>
            {/* animated arms pulling pulley rope & conversing women moving naturally */}
            <Figure x={-120} y={GY + 50} s={1} look={crowdLook(2)} aimNW={[56, ry - 110]} aimFW={[50, ry - 58]} pose={{...POSE.stand, torso: 6 + pull * 6}} t={c.t} light={p.light} cast={0.7} />
            <Figure x={335} y={GY + 60} s={0.95} f={-1} look={LOOKS.nurse} pose={{...POSE.stand, torso: 4 * Math.sin(c.t * 2), head: 8 + 4 * Math.sin(c.t * 3), shN: 34 + 14 * Math.sin(c.t * 2.5), elN: 40}} holdF="jug" t={c.t} light={p.light} cast={0.7} />
            <Figure x={460} y={GY + 64} s={0.92} f={-1} look={{...LOOKS.girl, robe: '#e09a3a', head: '#a0602a', cloak: '#a0602a'}} pose={{...POSE.stand, head: 14 - 4 * Math.sin(c.t * 2.8), torso: -4, shN: 48 + 18 * Math.cos(c.t * 2.4), elN: 34}} t={c.t} light={p.light} cast={0.7} />
          </>, 'w')}
        </>
      );
    },
  },
  town_gossip: {
    set: 'town',
    cams: [[-80, -40, 1.7], [80, -70, 1.5]],
    R: (c) => {
      const p = PAL.gold;
      return (
        <>
          {town(c, p, {crowd: 5})}
          {c.L(1, <>
            {[0, 1, 2, 3].map((i) => (
              <Figure key={i} x={-260 + i * 170} y={GY + 60 + (i % 2) * 16} s={0.96} f={i % 2 ? -1 : 1} look={crowdLook(i + 5)} pose={{...POSE.stand, head: Math.sin(c.t * (2.5 + i * 0.4)) * 8, shN: 45 + Math.sin(c.t * 3 + i * 2) * 35, elN: 30 + Math.cos(c.t * 2 + i) * 15}} t={c.t} light={p.light} cast={0.9} />
            ))}
          </>, 'tg')}
        </>
      );
    },
  },
  town_woman_enter: {
    set: 'town',
    cams: [[40, -60, 1.65], [100, -80, 1.9]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0, 1.5, c.lt);
      return (
        <>
          {town(c, p, {crowd: 3})}
          {c.L(1, <>
            {[0, 1, 2].map((i) => <Figure key={i} x={-280 + i * 110 + (i > 1 ? 300 : 0)} y={GY + 60} s={0.95} f={i > 1 ? -1 : 1} look={crowdLook(i + 7)} pose={{...POSE.stand, head: lerp(10, -4, u)}} t={c.t} light={p.light} cast={1} />)}
            <Figure x={lerp(-80, 40, u)} y={GY + 80} s={1} look={LOOKS.woman} pose={u < 1 ? walk(c.lt * 6, 0.7) : POSE.stand} t={c.t} light={p.light} cast={1} wind={1.2} />
          </>, 'we')}
        </>
      );
    },
  },
  town_woman_wager: {
    set: 'town',
    cams: [[40, -60, 1.95]],
    R: (c) => {
      const p = PAL.gold;
      const u = ss(0.1, 0.8, c.lt);
      return (
        <>
          {town(c, p, {crowd: 3})}
          {c.L(1, <>
            {[0, 1, 2].map((i) => <Figure key={i} x={-260 + i * 110 + (i > 1 ? 280 : 0)} y={GY + 60} s={0.95} f={i > 1 ? -1 : 1} look={crowdLook(i + 7)} pose={POSE.stand} t={c.t} light={p.light} cast={1} />)}
            <Figure x={40} y={GY + 80} s={1.04} look={LOOKS.woman} pose={{...POSE.stand, shN: lerp(15, 118, u), elN: 20, head: -6}} t={c.t} light={p.light} cast={1} wind={1.2} />
          </>, 'ww')}
        </>
      );
    },
  },
  woman_path: {
    set: 'valley',
    cams: [[0, -40, 1.45]],
    track: (c) => [-480 + c.lt * 42 + 160, 0],
    R: (c) => {
      const p = PAL.dusk;
      const x = -480 + c.lt * 42;
      return <>{valley(c, p, {sun: [-700, -60], lit: 1})}{c.L(1, <Figure x={x} y={GY + 40} s={0.95} look={LOOKS.woman} pose={walk(c.lt * 5.8, 0.8)} t={c.t} vel={42} light={p.light} cast={1.6} wind={1.3} />, 'w')}{fg(c, p)}</>;
    },
  },
  woman_at_tower: {
    set: 'valley',
    cams: [[260, -140, 1.45], [220, -60, 1.85]],
    R: (c) => {
      const p = PAL.dusk;
      const g = ss(0.2, 0.9, c.lt);
      return (
        <>
          {valley(c, p, {sun: [-700, -60], lit: 1})}
          {c.L(1, <Figure x={230} y={GY + 30} s={1} look={LOOKS.woman} pose={{...POSE.stand, torso: -6, head: -28, shN: lerp(12, 134, g), elN: 22, shF: 10, elF: 36}} t={c.t} light={p.light} cast={1.5} wind={1.4} />, 'wt')}
          {fg(c, p)}
        </>
      );
    },
  },
  // Zero contradiction: Jurayj stays strictly facing prayer mat in calm sujud/qiyam away from window ("did not even look her way")
  cell_sujud_steady: {
    set: 'cell',
    cams: [[-20, 20, 1.6], [0, 0, 1.9]],
    R: (c) => <>{cell(c)}{c.L(1, <Figure x={0} y={GY + 30} s={1.15} f={-1} look={LOOKS.jurayj} pose={POSE.sujud} t={c.t} light={PRL} cast={0.8} />, 'js')}</>,
  },
  woman_turn_away: {
    set: 'valley',
    cams: [[80, -40, 1.6]],
    track: (c) => [230 - c.lt * 58 - 60, 0],
    R: (c) => {
      const p = PAL.dusk;
      const x = 230 - c.lt * 58;
      return <>{valley(c, p, {sun: [-700, -60], lit: 1})}{c.L(1, <><Figure x={x} y={GY + 40} s={1} f={-1} look={LOOKS.woman} pose={walk(c.lt * 7.5, 0.9)} t={c.t} vel={-60} light={p.light} cast={1.5} wind={1.6} /><Dust x={x + 40} y={GY + 40} t={c.t} s={0.4} col={p.haze} n={5} op={0.45} /></>, 'wt2')}{fg(c, p)}</>;
    },
  },
  // Woman visibly approaches the shepherd beside campfire (NO invisible cut!)
  campfire_approach: {
    set: 'night',
    cams: [[TX - 200, 10, 1.5], [TX - 120, -60, 1.25]],
    R: (c) => {
      const p = PAL.night;
      const fx = TX - 260;
      const u = ss(0, Math.max(2, c.dur * 0.75), c.lt);
      const wx = lerp(TX + 120, fx + 120, u);
      const shp = {x: fx - 120, y: GY + 40, s: 0.96, look: LOOKS.shepherd, pose: {...POSE.sit, head: 10 + Math.sin(c.t) * 3}, t: c.t};
      return (
        <>
          {valley(c, p, {lit: 1})}
          {c.L(1, <>
            <Fire x={fx} y={GY + 40} s={0.82} t={c.t} />
            {[...Array(5)].map((_, i) => <Sheep key={i} x={TX - 20 + i * 76} y={GY + 34 + (i % 2) * 34} s={0.7} t={c.t} seed={i} graze={0} light={{...p.light, key: '#ffb070'}} />)}
            {/* Shepherd sitting squarely on stone bench */}
            <g transform={`translate(${fx - 120},${GY + 40})`}><rect x={-48} y={-68} width={96} height={70} rx={10} fill="#463648" /></g>
            <Figure {...shp} hip holdF="staff" light={{dir: 1, key: '#ffb070', shade: '#0a0c24', rim: '#ffcf8a', k: 0.7}} />
            <Figure x={wx} y={GY + 40} s={0.96} f={-1} look={LOOKS.woman} pose={u < 1 ? walk(c.lt * 5.6, 0.7) : POSE.stand} t={c.t} vel={u < 1 ? -40 : 0} light={{dir: -1, key: '#ffb070', shade: '#0a0c24', rim: '#ffcf8a', k: 0.7}} />
          </>, 'cf')}
        </>
      );
    },
  },
  seasons_cycle: {
    set: 'valley',
    cams: [[TX - 200, -150, 1.2]],
    R: (c) => {
      const u = (c.lt / 1.8) % 4;
      const si = Math.floor(u);
      const ps = [PAL.day, PAL.gold, PAL.dusk, PAL.dawn];
      const p = ps[si];
      const leaf = ['#7ec850', '#5f9e3a', '#e08a3a', '#c8b48a'][si];
      return (
        <>
          {valley(c, p, {lit: 1, sun: [-700 + (u % 1) * 1400, -300]})}
          {c.L(1, <><Olive x={TX - 380} y={GY + 10} s={1.2} col={leaf} col2={mix(leaf, '#2a3a20', 0.3)} t={c.t} seed={2} />{si === 2 && [...Array(12)].map((_, i) => <circle key={i} cx={TX - 420 + Math.sin(c.t * 2 + i) * 120} cy={GY - 200 + ((c.lt * 80 + i * 40) % 260)} r={6} fill={leaf} />)}</>, 's')}
        </>
      );
    },
    U: (c) => <TagLine text="MONTHS PASSED" lt={c.lt} />,
  },
  // Grounded indoor birth scene on real DivanSeat (NO air-sitting!)
  birth_house_seated: {
    set: 'house',
    cams: [[0, 68, 1.42], [-25, 52, 1.72]],
    R: (c) => {
      const {t, L} = c;
      const fl = 0.85 + 0.15 * Math.sin(t * 13);
      const fig = {x: 0, y: GY + 40 - 44, s: 1.04, look: LOOKS.woman, pose: {...POSE.sit, torso: 4 + Math.sin(c.lt * 1.6) * 2.5, head: 22}, t};
      const J = figJoints({...fig, hip: true} as any);
      const bx = J.N[0] + 42;
      const by = J.N[1] + 76;
      return (
        <>
          {L(0.6, <><defs><radialGradient id="houseLamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffc866" stopOpacity={0.28 * fl} /><stop offset="0.55" stopColor="#ffb24a" stopOpacity={0.12 * fl} /><stop offset="1" stopColor="#ffb24a" stopOpacity={0} /></radialGradient></defs><rect x={-2400} y={-1500} width={4800} height={3000} fill="#643622" /><circle cx={-500} cy={-100} r={720} fill="url(#houseLamp)" /><g transform="translate(460,-260)"><rect x={-110} y={-130} width={220} height={260} rx={100} fill="#2a1a2a" /><rect x={-96} y={-116} width={192} height={232} rx={90} fill="#1c2a5a" /><Stars t={t} n={12} seed={4} /><circle cx={40} cy={-40} r={26} fill="#f4f0dc" /></g><g transform="translate(-520,-40)"><ellipse cx={0} cy={0} rx={30} ry={9} fill="#b9773c" /><path d={`M20,-6 q8,-${22 * fl} 0,-38 q-7,18 0,38`} fill="#ffd36b" /></g></>, 'w')}
          {L(1, <>
            <rect x={-2600} y={GY - 10} width={5200} height={1400} fill="#462516" />
            <rect x={-320} y={GY + 20} width={640} height={46} rx={10} fill="#8a5228" />
            <DivanSeat x={0} y={GY + 40} w={260} />
            <Figure {...fig} hip aimNW={[bx + 20, by]} aimFW={[bx - 10, by + 6]} light={{dir: -1, key: '#ffc070', shade: '#24100c', rim: '#ffd8a0', k: 0.6}} />
            <Bundle x={bx} y={by - 6} s={0.92} r={-10} t={t} />
            <Figure x={320} y={GY + 30} s={0.96} f={-1} look={crowdLook(1)} pose={{...POSE.stand, shN: 80, elN: 15}} t={t} light={{dir: -1, key: '#ffc070', shade: '#24100c', rim: '#ffd8a0', k: 0.6}} />
          </>, 'bh')}
        </>
      );
    },
  },
  birth_point: {
    set: 'house',
    cams: [[30, 52, 1.6]],
    R: (c) => {
      const {t, L} = c;
      const u = ss(0.1, 0.7, c.lt);
      const fig = {x: -30, y: GY + 40 - 44, s: 1.04, look: LOOKS.woman, pose: {...POSE.sit, torso: 4, head: 14}, t};
      const J = figJoints({...fig, hip: true} as any);
      const bx = J.N[0] + 40;
      const by = J.N[1] + 76;
      return (
        <>
          {L(0.6, <rect x={-2400} y={-1500} width={4800} height={3000} fill="#643622" />, 'w')}
          {L(1, <>
            <rect x={-2600} y={GY - 10} width={5200} height={1400} fill="#462516" />
            <DivanSeat x={-30} y={GY + 40} w={260} />
            <Figure {...fig} hip aimNW={[lerp(bx + 15, J.N[0] + 150, u), lerp(by, J.N[1] - 20, u)]} aimFW={[bx - 6, by + 6]} light={{dir: -1, key: '#ffc070', shade: '#24100c', rim: '#ffd8a0', k: 0.6}} />
            <Bundle x={bx} y={by - 6} s={0.92} r={-10} t={t} />
          </>, 'bp')}
        </>
      );
    },
  },
  town_outrage: {
    set: 'town',
    cams: [[0, -60, 1.35], [-140, -50, 1.6]],
    R: (c) => {
      const p = PAL.dusk;
      return (
        <>
          {town(c, p, {crowd: 6})}
          {c.L(1, <>
            {[0, 1, 2, 3, 4].map((i) => <Figure key={i} x={-360 + i * 170} y={GY + 55 + (i % 2) * 18} s={0.96} f={i % 2 ? -1 : 1} look={crowdLook(i + 2)} pose={{...POSE.stand, shN: 100 + Math.sin(c.t * 5 + i) * 35, elN: 20, head: -6}} t={c.t} light={p.light} cast={0.9} />)}
          </>, 'to')}
        </>
      );
    },
  },
};
