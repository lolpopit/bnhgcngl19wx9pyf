import React from 'react';
import {hash, noise, mix, clamp, lerp, D} from './lib';

export type Light = {dir: number; key: string; shade: string; rim: string; k?: number};
export type Pal = {
  sky: [string, string, string];
  sun: string;
  far: string;
  far2: string;
  mid: string;
  near: string;
  ground: string;
  tree: string;
  tree2: string;
  haze: string;
  mud: string;
  mud2: string;
  light: Light;
  star?: boolean;
};

export const PAL: Record<string, Pal> = {
  day: {
    sky: ['#1b63b8', '#74bce6', '#fcebc2'],
    sun: '#fff4c8',
    far: '#8fa9d0',
    far2: '#7898bd',
    mid: '#7ba960',
    near: '#518c44',
    ground: '#5f9a46',
    tree: '#235a3d',
    tree2: '#447e36',
    haze: '#ffefd0',
    mud: '#d69758',
    mud2: '#945d36',
    light: {dir: 1, key: '#ffefc4', shade: '#242b52', rim: '#fff7de', k: 0.48},
  },
  gold: {
    sky: ['#264c9e', '#e88b64', '#ffd086'],
    sun: '#ffeb9e',
    far: '#9d76a4',
    far2: '#856594',
    mid: '#97ab54',
    near: '#658c42',
    ground: '#729746',
    tree: '#29503b',
    tree2: '#517a36',
    haze: '#ffd296',
    mud: '#de9a54',
    mud2: '#9a5832',
    light: {dir: -1, key: '#ffc97a', shade: '#281f48', rim: '#ffe4a8', k: 0.54},
  },
  dawn: {
    sky: ['#222862', '#bd607e', '#faa368'],
    sun: '#ffd894',
    far: '#6f5f90',
    far2: '#5f507f',
    mid: '#647d59',
    near: '#476a42',
    ground: '#527442',
    tree: '#1e3c36',
    tree2: '#365632',
    haze: '#ffbf94',
    mud: '#c88454',
    mud2: '#7e4832',
    light: {dir: 1, key: '#ffc086', shade: '#201c46', rim: '#ffd2a4', k: 0.56},
  },
  dusk: {
    sky: ['#241a52', '#a43e6f', '#f48c52'],
    sun: '#ffc77c',
    far: '#54386e',
    far2: '#422c5c',
    mid: '#4e5052',
    near: '#364038',
    ground: '#424e38',
    tree: '#19262e',
    tree2: '#26342e',
    haze: '#ff966e',
    mud: '#b8704e',
    mud2: '#623632',
    light: {dir: -1, key: '#ff9662', shade: '#181438', rim: '#ffb880', k: 0.65},
  },
  night: {
    sky: ['#060a22', '#121f50', '#24356e'],
    sun: '#f4efd8',
    far: '#182448',
    far2: '#121c3e',
    mid: '#1b2c3e',
    near: '#142232',
    ground: '#182834',
    tree: '#0a1420',
    tree2: '#101c28',
    haze: '#344780',
    mud: '#5e5062',
    mud2: '#32283c',
    light: {dir: 1, key: '#9ab0ff', shade: '#05081a', rim: '#c4d2ff', k: 0.72},
    star: true,
  },
  ruin: {
    sky: ['#275ea8', '#e6a472', '#ffd194'],
    sun: '#ffefc2',
    far: '#b08a98',
    far2: '#987488',
    mid: '#9ca254',
    near: '#7a8244',
    ground: '#948a4e',
    tree: '#425034',
    tree2: '#5e683e',
    haze: '#ecc89c',
    mud: '#cc8f58',
    mud2: '#8a5234',
    light: {dir: 1, key: '#ffd9a4', shade: '#322436', rim: '#ffebc6', k: 0.48},
  },
  noon: {
    sky: ['#1b78c8', '#74bce6', '#fff2cc'],
    sun: '#fffbe6',
    far: '#bca682',
    far2: '#aa926e',
    mid: '#cfa86c',
    near: '#bc8e50',
    ground: '#caa062',
    tree: '#426034',
    tree2: '#5e7e3e',
    haze: '#ffefd0',
    mud: '#dca66a',
    mud2: '#a06a3e',
    light: {dir: -1, key: '#fff2cf', shade: '#34243a', rim: '#ffffff', k: 0.44},
  },
  ether: {
    sky: ['#080a26', '#1f1654', '#40226e'],
    sun: '#ffefc0',
    far: '#241b54',
    far2: '#1b1546',
    mid: '#262450',
    near: '#1a1840',
    ground: '#1e1a42',
    tree: '#121030',
    tree2: '#18163a',
    haze: '#5e4290',
    mud: '#6e5e80',
    mud2: '#423454',
    light: {dir: 1, key: '#ffe2a0', shade: '#08061a', rim: '#ffeaac', k: 0.64},
    star: true,
  },
};

export const Sky: React.FC<{p: Pal; id: string}> = ({p, id}) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.sky[0]} />
        <stop offset="0.58" stopColor={p.sky[1]} />
        <stop offset="1" stopColor={p.sky[2]} />
      </linearGradient>
    </defs>
    <rect x={-2800} y={-1600} width={5600} height={3200} fill={`url(#${id})`} />
  </g>
);

export const Stars: React.FC<{t: number; n?: number; seed?: number}> = ({t, n = 130, seed = 1}) => (
  <g>
    {[...Array(n)].map((_, i) => {
      const x = (hash(i * 3.1 + seed) - 0.5) * 4200;
      const y = -1300 + hash(i * 7.7 + seed) * 1250;
      const r = 0.8 + hash(i * 1.9) * 2.1;
      const tw = 0.4 + 0.6 * Math.sin(t * (1.1 + hash(i) * 2) + i);
      return <circle key={i} cx={x} cy={y} r={r} fill="#fff4d6" opacity={tw} />;
    })}
  </g>
);

export const Sun: React.FC<{x: number; y: number; r?: number; col: string; t: number; rays?: boolean}> = ({x, y, r = 68, col, t, rays = true}) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={r * 4.5} fill={col} opacity={0.07} />
    <circle r={r * 2.6} fill={col} opacity={0.12} />
    <circle r={r * 1.5} fill={col} opacity={0.22} />
    {rays && (
      <g opacity={0.1} transform={`rotate(${t * 1.6})`}>
        {[...Array(10)].map((_, i) => (
          <path key={i} d={`M0,0 L${r * 8},-${r * 0.45} L${r * 8},${r * 0.45}Z`} fill={col} transform={`rotate(${i * 36})`} />
        ))}
      </g>
    )}
    <circle r={r} fill={col} />
  </g>
);

export const Moon: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 46}) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={r * 3.8} fill="#cfd8ff" opacity={0.07} />
    <circle r={r * 2} fill="#dfe6ff" opacity={0.12} />
    <circle r={r} fill="#f4efd8" />
    <circle cx={-r * 0.25} cy={-r * 0.15} r={r * 0.18} fill="#d8d2bc" opacity={0.45} />
    <circle cx={r * 0.2} cy={r * 0.25} r={r * 0.12} fill="#d8d2bc" opacity={0.35} />
  </g>
);

export const Clouds: React.FC<{t: number; y?: number; n?: number; col: string; sh: string; seed?: number; sc?: number; sp?: number; op?: number}> = ({
  t, y = -420, n = 6, col, sh, seed = 0, sc = 1, sp = 7, op = 1,
}) => (
  <g opacity={op}>
    {[...Array(n)].map((_, i) => {
      const w = 4400;
      const x0 = ((hash(i + seed) * w + t * sp * (0.65 + hash(i * 2 + seed) * 0.7)) % w) - w / 2;
      const yy = y + (hash(i * 5 + seed) - 0.5) * 200;
      const s = sc * (0.65 + hash(i * 9 + seed) * 0.85);
      return (
        <g key={i} transform={`translate(${x0},${yy}) scale(${s})`}>
          <ellipse cx={0} cy={12} rx={155} ry={34} fill={sh} />
          <circle cx={-62} cy={-6} r={46} fill={col} />
          <circle cx={6} cy={-32} r={64} fill={col} />
          <circle cx={76} cy={-4} r={44} fill={col} />
          <ellipse cx={0} cy={6} rx={144} ry={28} fill={col} />
        </g>
      );
    })}
  </g>
);

export const Ridge: React.FC<{y: number; amp: number; col: string; seed: number; freq?: number; w?: number; sharp?: boolean; rim?: string}> = ({
  y, amp, col, seed, freq = 1, w = 5400, sharp, rim,
}) => {
  const pts: number[][] = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const x = -w / 2 + (w * i) / N;
    const v = sharp
      ? Math.abs(noise(i * 0.34 * freq, seed)) * 1.45 + noise(i * 0.85 * freq, seed + 3) * 0.28
      : noise(i * 0.18 * freq, seed) + 0.38 * noise(i * 0.5 * freq, seed + 7);
    pts.push([x, y - amp * v]);
  }
  const top = pts.map((p) => p.map((q) => q.toFixed(1)).join(',')).join(' L');
  return (
    <g>
      <path d={`M${-w / 2},1500 L${top} L${w / 2},1500Z`} fill={col} />
      {rim && <path d={`M${top}`} fill="none" stroke={rim} strokeWidth={4} opacity={0.35} />}
    </g>
  );
};

export const Hill: React.FC<{y: number; amp: number; col: string; seed: number; w?: number; light?: string}> = ({y, amp, col, seed, w = 5400, light}) => {
  const pts: number[][] = [];
  const N = 42;
  for (let i = 0; i <= N; i++) {
    const x = -w / 2 + (w * i) / N;
    pts.push([x, y - amp * (0.5 + 0.5 * Math.sin(i * 0.55 + seed) * 0.7 + 0.3 * noise(i * 0.4, seed))]);
  }
  const d = `M${-w / 2},1500 L${pts.map((p) => p.map((q) => q.toFixed(1)).join(',')).join(' L')} L${w / 2},1500Z`;
  return (
    <g>
      <path d={d} fill={col} />
      {light && <path d={d} fill="none" stroke={light} strokeWidth={4} opacity={0.32} />}
    </g>
  );
};

export const Cypress: React.FC<{x: number; y: number; s?: number; col: string; col2: string; t: number; seed?: number; wind?: number}> = ({
  x, y, s = 1, col, col2, t, seed = 0, wind = 1,
}) => {
  const sw = wind * (2.2 * Math.sin(t * 1.3 + seed) + 1.1 * Math.sin(t * 2.9 + seed * 2));
  return (
    <g transform={`translate(${x},${y + 10}) scale(${s}) rotate(${sw * 0.55})`}>
      <rect x={-6} y={-36} width={12} height={42} fill="#463020" />
      <path d={`M0,-300 Q${30 + sw},-200 34,-90 Q30,-20 0,-18 Q-30,-20 -34,-90 Q${-30 + sw},-200 0,-300Z`} fill={col} />
      <path d={`M0,-300 Q${30 + sw},-200 34,-90 Q30,-20 0,-18 Q14,-120 0,-300Z`} fill={col2} opacity={0.62} />
    </g>
  );
};

export const Olive: React.FC<{x: number; y: number; s?: number; col: string; col2: string; t: number; seed?: number; wind?: number}> = ({
  x, y, s = 1, col, col2, t, seed = 0, wind = 1,
}) => {
  const sw = wind * Math.sin(t * 1.1 + seed);
  return (
    <g transform={`translate(${x},${y + 8}) scale(${s})`}>
      <path d="M-6,6 Q-14,-60 -4,-110 Q6,-130 -20,-170 M2,-100 Q30,-130 40,-160" stroke="#563c2c" strokeWidth={14} fill="none" strokeLinecap="round" />
      {[[-40, -190, 60], [20, -205, 66], [70, -170, 48], [-80, -160, 44], [0, -150, 56]].map(([a, b, r], i) => (
        <circle key={i} cx={a + sw * (3 + i)} cy={b + Math.sin(t * 1.7 + i + seed) * 2} r={r} fill={i % 2 ? col2 : col} />
      ))}
    </g>
  );
};

export const Palm: React.FC<{x: number; y: number; s?: number; col: string; t: number; seed?: number; wind?: number}> = ({
  x, y, s = 1, col, t, seed = 0, wind = 1,
}) => {
  const sw = wind * Math.sin(t * 1.2 + seed) * 4;
  return (
    <g transform={`translate(${x},${y + 8}) scale(${s})`}>
      <path d={`M0,6 Q20,-150 ${10 + sw},-300`} stroke="#705234" strokeWidth={16} fill="none" />
      {[...Array(8)].map((_, i) => {
        const a = -170 + i * 24 + sw * 2 + Math.sin(t * 2 + i) * 3;
        return <path key={i} d="M0,0 Q60,-30 130,20 Q60,-12 0,0Z" fill={col} transform={`translate(${10 + sw},-300) rotate(${a + 90})`} />;
      })}
    </g>
  );
};

export const Acacia: React.FC<{x: number; y: number; s?: number; t: number; col: string}> = ({x, y, s = 1, t, col}) => {
  const sw = Math.sin(t * 1.1) * 4;
  return (
    <g transform={`translate(${x},${y + 8}) scale(${s})`}>
      <path d="M0,6 Q-10,-120 10,-210 M6,-150 Q60,-200 120,-230 M2,-170 Q-60,-210 -130,-230" stroke="#5e422c" strokeWidth={16} fill="none" strokeLinecap="round" />
      <ellipse cx={sw} cy={-250} rx={240} ry={46} fill={col} />
      <ellipse cx={-60 + sw} cy={-276} rx={140} ry={34} fill={mix(col, '#ffffff', 0.14)} />
      <ellipse cx={90 + sw} cy={-268} rx={120} ry={30} fill={mix(col, '#000000', 0.14)} />
    </g>
  );
};

export const Grass: React.FC<{y: number; n: number; col: string; col2: string; t: number; seed?: number; h?: number; w?: number; wind?: number}> = ({
  y, n, col, col2, t, seed = 0, h = 40, w = 4400, wind = 1,
}) => (
  <g>
    {[...Array(n)].map((_, i) => {
      const x = (hash(i * 1.3 + seed) - 0.5) * w;
      const hh = h * (0.5 + hash(i * 2.1 + seed));
      const sw = wind * (8 * Math.sin(t * 2.2 + x * 0.004) + 4 * Math.sin(t * 3.7 + i));
      return <path key={i} d={`M${x - 5},${y} Q${x + sw * 0.5},${y - hh * 0.6} ${x + sw},${y - hh} Q${x + sw * 0.3 + 3},${y - hh * 0.5} ${x + 5},${y}Z`} fill={i % 3 ? col : col2} />;
    })}
  </g>
);

export const Birds: React.FC<{t: number; n?: number; y?: number; col?: string; sp?: number; seed?: number; s?: number}> = ({
  t, n = 6, y = -380, col = '#2a2a3a', sp = 60, seed = 0, s = 1,
}) => (
  <g>
    {[...Array(n)].map((_, i) => {
      const x = ((t * sp + i * 70 + hash(i + seed) * 300) % 3600) - 1800;
      const yy = y + Math.sin(t * 0.8 + i) * 20 + (i % 3) * 30 + hash(i * 3 + seed) * 60;
      const fl = Math.sin(t * 9 + i * 1.3) * 10;
      return <path key={i} d={`M${-14 * s},${fl * s} Q${-6 * s},${-4 * s} 0,0 Q${6 * s},${-4 * s} ${14 * s},${fl * s}`} stroke={col} strokeWidth={3 * s} fill="none" strokeLinecap="round" transform={`translate(${x},${yy})`} />;
    })}
  </g>
);

export const Motes: React.FC<{t: number; n?: number; col?: string; area?: number[]; seed?: number; r?: number; rise?: number}> = ({
  t, n = 36, col = '#fff4c8', area = [-1100, -600, 2200, 1100], seed = 0, r = 3, rise = 12,
}) => (
  <g>
    {[...Array(n)].map((_, i) => {
      const x = area[0] + ((hash(i + seed) * area[2] + Math.sin(t * 0.3 + i) * 40 + t * 6) % area[2]);
      const y = area[1] + (((hash(i * 2 + seed) * area[3] - t * rise * (0.5 + hash(i * 3))) % area[3]) + area[3]) % area[3];
      return <circle key={i} cx={x} cy={y} r={r * (0.5 + hash(i * 5 + seed))} fill={col} opacity={0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + i))} />;
    })}
  </g>
);

export const Fire: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => {
  const f = (k: number) => 1 + 0.12 * Math.sin(t * 14 + k) + 0.08 * Math.sin(t * 23 + k * 2);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cy={-40} r={190} fill="#ff8a3a" opacity={0.14 + 0.03 * Math.sin(t * 11)} />
      <circle cy={-40} r={90} fill="#ffb24a" opacity={0.2} />
      {[[-30, 0, 10, -8], [28, 0, -10, 8], [0, 6, 0, 0]].map(([a, b, r], i) => (
        <rect key={i} x={-42} y={-6} width={84} height={12} rx={6} fill="#5a3422" transform={`translate(${a},${b}) rotate(${r * 2})`} />
      ))}
      <path d={`M-34,0 Q-40,${-50 * f(1)} -6,${-96 * f(2)} Q-2,${-50 * f(3)} 10,${-70 * f(4)} Q22,${-40 * f(5)} 34,0Z`} fill="#ff6a2a" />
      <path d={`M-22,0 Q-24,${-40 * f(6)} 0,${-70 * f(7)} Q14,${-36 * f(8)} 22,0Z`} fill="#ffb43a" />
      <path d={`M-10,0 Q-10,${-22 * f(9)} 2,${-38 * f(1)} Q10,${-18 * f(3)} 10,0Z`} fill="#fff0a0" />
      {[...Array(8)].map((_, i) => {
        const u = (t * 0.9 + hash(i)) % 1;
        return <circle key={i} cx={Math.sin(i * 5 + t * 3) * 20 + (hash(i * 3) - 0.5) * 30} cy={-50 - u * 220} r={3 * (1 - u)} fill="#ffd27a" opacity={1 - u} />;
      })}
    </g>
  );
};

// Mudbrick Hermitage Tower:
// - rubble: 0 = intact/build mode; 0.01..0.55 = cracking/chopping; 0.56..1.0 = ACTUALLY COLLAPSED into jagged low waist-high stump + brick rubble mounds!
export const Tower: React.FC<{
  x: number; y: number; s?: number; p: Pal; t: number; dmg?: number; build?: number; lit?: number; shake?: number; gold?: number; rubble?: number;
}> = ({x, y, s = 1, p, t, dmg = 0, build = 1, lit = 1, shake = 0, gold = 0, rubble = 0}) => {
  const H = 560;
  const W0 = 156;
  const W1 = 114;
  const sx = shake * Math.sin(t * 42) * 3.5;
  const cm = gold > 0 ? mix(p.mud, '#ffd34d', gold) : p.mud;
  const cm2 = gold > 0 ? mix(p.mud2, '#d89a20', gold) : p.mud2;

  // When rubble > 0, top height genuinely drops down to jagged waist-high ruins (~120..220px tall) + fallen piles!
  const collapseFrac = rubble > 0 ? clamp(rubble) : 0;
  const effH = collapseFrac > 0 ? lerp(H * 0.72, 115, collapseFrac) : H * build;
  const top = -effH;
  const tilt = collapseFrac > 0 ? 0 : dmg > 0.5 ? (dmg - 0.5) * 10 : 0;
  const courses = Math.max(3, Math.floor(effH / 28));
  const topW = lerp(W0, W1, effH / H);
  const jag = collapseFrac > 0
    ? `L${(-topW * 0.5).toFixed(1)},${(top + 14).toFixed(1)} L${(-topW * 0.18).toFixed(1)},${(top - 16).toFixed(1)} L${(topW * 0.12).toFixed(1)},${(top + 22).toFixed(1)} L${(topW * 0.42).toFixed(1)},${(top - 8).toFixed(1)} L${(topW * 0.5).toFixed(1)},${(top + 10).toFixed(1)}`
    : `L${(-topW / 2).toFixed(1)},${top.toFixed(1)} L${(topW / 2).toFixed(1)},${top.toFixed(1)}`;

  const rows: React.ReactNode[] = [];
  for (let r = 0; r < courses; r++) {
    const yy = -r * 28;
    const w = lerp(W0, W1, r / (H / 28));
    rows.push(<line key={'l' + r} x1={-w / 2} y1={yy} x2={w / 2} y2={yy} stroke={cm2} strokeWidth={2} opacity={0.42} />);
    for (let c = 0; c < 4; c++) {
      const bx = -w / 2 + ((c + (r % 2) * 0.5) * w) / 4;
      const x0 = Math.max(-w / 2 + 2, bx + 2);
      const x1 = Math.min(w / 2 - 2, bx + w / 4 - 2);
      if (dmg > 0 && x1 > x0 + 4 && hash(r * 13 + c * 7) < dmg * 0.4) {
        rows.push(<rect key={r + '_' + c} x={x0} y={yy - 25} width={x1 - x0} height={22} fill={mix(cm2, '#140c1a', 0.6)} />);
      }
    }
  }

  return (
    <g transform={`translate(${x + sx},${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={collapseFrac > 0 ? 220 : 138} ry={18} fill="rgba(20,14,40,0.28)" />
      <defs>
        <linearGradient id={`tw${Math.round(x)}_${Math.round(collapseFrac * 10)}`} x1="0" x2="1">
          <stop offset="0" stopColor={p.light.dir > 0 ? cm2 : cm} />
          <stop offset="0.58" stopColor={cm} />
          <stop offset="1" stopColor={p.light.dir > 0 ? mix(cm, p.light.key, 0.28) : cm2} />
        </linearGradient>
      </defs>
      <g transform={`rotate(${tilt} 0 ${-effH * 0.5})`}>
        <path d={`M${-W0 / 2},4 ${jag} L${W0 / 2},4Z`} fill={`url(#tw${Math.round(x)}_${Math.round(collapseFrac * 10)})`} />
        {rows}
        {collapseFrac === 0 && build >= 0.98 && (
          <g>
            <rect x={-W1 / 2 - 12} y={-H - 10} width={W1 + 24} height={16} rx={3} fill={cm2} />
            {[...Array(5)].map((_, i) => (
              <rect key={i} x={-W1 / 2 - 10 + i * ((W1 + 4) / 4)} y={-H - 34} width={18} height={26} fill={cm} />
            ))}
            <path
              d={`M-22,${-H + 120} L-22,${-H + 64} Q0,${-H + 38} 22,${-H + 64} L22,${-H + 120}Z`}
              fill={lit > 0 ? mix('#4a2410', '#ffe08a', clamp(lit * 1.2) * (0.88 + 0.12 * Math.sin(t * 9))) : '#2a1a14'}
            />
            {lit > 0 && <circle cx={0} cy={-H + 86} r={90} fill="#ffd27a" opacity={0.16 * lit} />}
            <path d={`M-28,${-H + 124} L28,${-H + 124}`} stroke={cm2} strokeWidth={8} />
          </g>
        )}
        {(build > 0.2 || collapseFrac > 0) && (
          <path d="M-22,4 L-22,-62 Q0,-84 22,-62 L22,4Z" fill={mix(cm2, '#24140c', 0.55)} />
        )}
        {dmg > 0.15 && (
          <path d={`M-32,${-effH * 0.4} l14,-26 l-8,-22 M26,${-effH * 0.6} l-10,20 l12,18`} stroke="#3a2418" strokeWidth={3} fill="none" />
        )}
      </g>
      {/* Collapsed brick rubble mounds when rubble > 0 */}
      {collapseFrac > 0 && (
        <g>
          <path d="M-220,8 Q-120,-42 -20,-8 Q90,-36 220,8Z" fill={mix(cm2, '#3a2218', 0.35)} />
          {[...Array(18)].map((_, i) => {
            const rx = (hash(i * 3.7) - 0.5) * 380;
            const ry = -16 + hash(i * 5.1) * 24;
            const ang = (hash(i * 9.3) - 0.5) * 54;
            return (
              <rect
                key={i}
                x={rx - 18}
                y={ry - 9}
                width={36}
                height={18}
                rx={3}
                fill={i % 3 ? cm : cm2}
                stroke="#3a2014"
                strokeWidth={1.5}
                transform={`rotate(${ang} ${rx} ${ry})`}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

// Always grounded firmly below y (+6) so zero buildings ever float!
export const House: React.FC<{x: number; y: number; s?: number; p: Pal; seed?: number; t: number; dome?: boolean; lit?: number; w?: number; h?: number}> = ({
  x, y, s = 1, p, seed = 0, t, dome, lit = 0, w = 220, h = 170,
}) => {
  const c1 = mix(p.mud, '#fff0d8', 0.16 + hash(seed) * 0.14);
  const c2 = mix(p.mud2, p.light.shade, 0.16);
  return (
    <g transform={`translate(${x},${y + 12}) scale(${s})`}>
      <rect x={-w / 2} y={-h} width={w} height={h + 10} fill={c1} />
      <rect x={p.light.dir > 0 ? -w / 2 : w / 2 - 30} y={-h} width={30} height={h + 10} fill={c2} opacity={0.48} />
      <rect x={-w / 2 - 6} y={-h - 10} width={w + 12} height={12} fill={c2} />
      {dome && <path d={`M${-w * 0.3},${-h - 8} Q0,${-h - w * 0.55} ${w * 0.3},${-h - 8}Z`} fill="#3494a2" />}
      {dome && <circle cx={0} cy={-h - w * 0.3} r={4} fill="#f2c14e" />}
      <path d={`M-20,10 L-20,-70 Q0,-92 20,-70 L20,10Z`} fill={mix(c2, '#2a1810', 0.45)} transform={`translate(${(hash(seed * 3) - 0.5) * w * 0.4},0)`} />
      {[0, 1].map((i) => (
        <rect
          key={i}
          x={-w / 2 + 26 + i * (w - 80)}
          y={-h + 40}
          width={28}
          height={34}
          rx={14}
          fill={lit ? mix('#3a2a20', '#ffcf6a', lit * (0.8 + 0.2 * Math.sin(t * 5 + i + seed))) : mix(c2, '#2a1810', 0.6)}
        />
      ))}
    </g>
  );
};

export const Awning: React.FC<{x: number; y: number; w: number; c1: string; c2: string; t: number; seed?: number}> = ({x, y, w, c1, c2, t, seed = 0}) => {
  const n = 7;
  const fl = (i: number) => 5 * Math.sin(t * 3 + i + seed);
  return (
    <g transform={`translate(${x},${y})`}>
      {[...Array(n)].map((_, i) => (
        <path
          key={i}
          d={`M${-w / 2 + (i * w) / n},0 L${-w / 2 + ((i + 1) * w) / n},0 L${-w / 2 + ((i + 1) * w) / n + 4},${44 + fl(i + 1)} Q${-w / 2 + ((i + 0.5) * w) / n},${54 + fl(i)} ${-w / 2 + (i * w) / n + 4},${44 + fl(i)}Z`}
          fill={i % 2 ? c1 : c2}
        />
      ))}
      <line x1={-w / 2} y1={0} x2={-w / 2} y2={170} stroke="#5a3a2a" strokeWidth={6} />
      <line x1={w / 2} y1={0} x2={w / 2} y2={170} stroke="#5a3a2a" strokeWidth={6} />
    </g>
  );
};

export const Dust: React.FC<{x: number; y: number; t: number; s?: number; col?: string; n?: number; seed?: number; spread?: number; op?: number}> = ({
  x, y, t, s = 1, col = '#e8cfa8', n = 9, seed = 0, spread = 1, op = 0.7,
}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={op}>
    {[...Array(n)].map((_, i) => {
      const u = (t * 0.35 + hash(i + seed)) % 1;
      const a = hash(i * 3 + seed) * Math.PI;
      return <circle key={i} cx={Math.cos(a) * 160 * u * spread} cy={-Math.sin(a) * 90 * u - 20 * u} r={30 + 70 * u} fill={col} opacity={(1 - u) * 0.65} />;
    })}
  </g>
);

export const Debris: React.FC<{x: number; y: number; t: number; t0: number; n?: number; col?: string; seed?: number; s?: number; gy?: number}> = ({
  x, y, t, t0, n = 10, col = '#c98b52', seed = 0, s = 1, gy = 0,
}) => {
  const dt = t - t0;
  if (dt < 0 || dt > 3) return null;
  return (
    <g>
      {[...Array(n)].map((_, i) => {
        const vx = (hash(i + seed) - 0.5) * 260 * s;
        const vy = -(80 + hash(i * 2 + seed) * 220) * s;
        const px = x + vx * dt;
        const py = Math.min(y + gy, y + vy * dt + 520 * s * dt * dt);
        return <rect key={i} x={px - 9 * s} y={py - 6 * s} width={18 * s} height={11 * s} rx={2} fill={col} transform={`rotate(${dt * 300 * (hash(i * 7) - 0.5)} ${px} ${py})`} />;
      })}
    </g>
  );
};

export const Rays: React.FC<{x: number; y: number; a: number; len: number; w: number; t: number; col?: string; op?: number}> = ({x, y, a, len, w, t, col = '#ffe7a8', op = 0.25}) => (
  <g transform={`translate(${x},${y}) rotate(${a})`}>
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M${-w * 0.2 + i * w * 0.2},0 L${w * (0.2 + i * 0.25)},${len} L${-w * 0.5 + i * w * 0.3},${len}Z`} fill={col} opacity={op * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2))} />
    ))}
  </g>
);

export const Rings: React.FC<{x0: number; y0: number; x1: number; y1: number; t: number; col?: string; n?: number; on?: number}> = ({
  x0, y0, x1, y1, t, col = '#fff2c4', n = 4, on = 1,
}) => (
  <g opacity={on}>
    {[...Array(n)].map((_, i) => {
      const u = (t * 0.7 + i / n) % 1;
      const x = lerp(x0, x1, u);
      const y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 54;
      const a = Math.atan2(y1 - y0, x1 - x0) / D;
      return <path key={i} d={`M0,-${24 + u * 28} A${24 + u * 28},${24 + u * 28} 0 0 1 0,${24 + u * 28}`} stroke={col} strokeWidth={5.5 - u * 3.5} fill="none" opacity={(1 - u) * 0.88} strokeLinecap="round" transform={`translate(${x},${y}) rotate(${a})`} />;
    })}
  </g>
);

// Physical Grounded Seats (so sitting figures NEVER float in mid-air!)
export const RockSeat: React.FC<{x: number; y: number; w?: number; h?: number; col?: string}> = ({x, y, w = 128, h = 64, col = '#9c7e58'}) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cx={0} cy={4} rx={w * 0.56} ry={11} fill="rgba(20,14,40,0.28)" />
    <path d={`M${-w * 0.48},4 L${-w * 0.4},-${h * 0.82} Q0,-${h * 1.05} ${w * 0.42},-${h * 0.78} L${w * 0.5},4Z`} fill={col} />
    <path d={`M${-w * 0.38},-${h * 0.82} Q0,-${h * 1.02} ${w * 0.4},-${h * 0.78}`} stroke={mix(col, '#fff4d8', 0.28)} strokeWidth={5} fill="none" strokeLinecap="round" />
    <rect x={-w * 0.34} y={-h * 0.92} width={w * 0.68} height={10} rx={4} fill="#8a3228" />
  </g>
);

export const DivanSeat: React.FC<{x: number; y: number; w?: number}> = ({x, y, w = 220}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-w / 2} y={-24} width={w} height={28} rx={6} fill="#6e3e22" />
    <rect x={-w / 2 + 12} y={-52} width={w - 24} height={32} rx={12} fill="#8e2828" />
    <rect x={-w / 2 + 22} y={-46} width={w - 44} height={6} rx={3} fill="#d49e46" opacity={0.7} />
    <ellipse cx={-w / 2 + 34} cy={-56} rx={26} ry={16} fill="#b84232" />
  </g>
);
