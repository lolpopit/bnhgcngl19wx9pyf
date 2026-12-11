import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PAL, Sky, Ridge, Hill, Tower, Motes} from './env';
import {Figure, POSE, crowdLook, Bundle, ArticulatedHand, LOOKS} from './rig';

// Clean 3-element High-CTR Thumbnail Art (Passes 0.3s / 240px / greyscale test WITHOUT text):
// 1) Visibly collapsed jagged mud tower ruins + knelt silhouette in warm amber firelight
// 2) Dynamic leaning axe mob with clear large iron axes (never tiny blue spades!)
// 3) Unmistakable swaddled newborn held gently in proportional 5-finger hands (zero rays+rings+snow clutter!)
export const ThumbArt: React.FC = () => {
  const p = PAL.dusk;
  const t = 3.2;
  const sil = {dir: 1, key: '#ff9e6a', shade: '#090618', rim: '#ffba78', k: 0.96};
  return (
    <AbsoluteFill style={{background: '#0e0a22'}}>
      <svg width={1920} height={1080} viewBox="-960 -540 1920 1080">
        <defs>
          <radialGradient id="thGlow" cx="0.62" cy="0.52" r="0.48">
            <stop offset="0" stopColor="#ffcf78" stopOpacity={0.36} />
            <stop offset="0.55" stopColor="#8a3846" stopOpacity={0.14} />
            <stop offset="1" stopColor="#090618" stopOpacity={0} />
          </radialGradient>
        </defs>
        <Sky p={p} id="ths_v3" />
        <g transform="scale(1.08)">
          <Ridge y={160} amp={165} col="#3b2654" seed={1} sharp />
          <Hill y={240} amp={58} col="#231a38" seed={4} />
        </g>
        {/* Left-center-back: VISIBLY COLLAPSED tower ruins & kneeling worshipper + aggressive leaning axe silhouettes */}
        <g transform="translate(-310,460) scale(1.18)">
          <Tower x={0} y={0} p={{...p, mud: '#6e4444', mud2: '#2c1824'}} t={t} dmg={0.95} rubble={0.85} lit={0} />
        </g>
        <Figure x={-310} y={500} s={1.08} f={-1} look={LOOKS.jurayj} pose={{...POSE.kneel, torso: 18, head: 24}} t={t} light={sil} />
        {[
          {x: -740, s: 1.32, f: 1, torso: 18, sh: 158},
          {x: -540, s: 1.26, f: 1, torso: 22, sh: 174},
          {x: -105, s: 1.24, f: -1, torso: 20, sh: 162},
        ].map((m, i) => (
          <Figure key={i} x={m.x} y={530} s={m.s} f={m.f as any} look={crowdLook(i * 2)} pose={{...POSE.stand, torso: m.torso, shN: m.sh, elN: 20, head: -8}} holdN="axe" t={t + i} light={sil} />
        ))}
        {/* Dark atmospheric contrast gradient behind top-left headline */}
        <rect x={-960} y={-540} width={1920} height={1080} fill="#080514" opacity={0.34} />
        <rect x={-960} y={-540} width={1920} height={1080} fill="url(#thGlow)" />

        {/* Foreground focal point (center-right 1/3): crisp articulated cupped arms/hands cradling unmistakable newborn bundle */}
        <g transform="translate(275,125) scale(1.06)">
          <g transform="translate(-124,58) scale(-1,1) rotate(34)">
            <ArticulatedHand x={0} y={0} s={1.38} curl={0.85} point={false} sleeve="#562c52" skin="#cf9368" />
          </g>
          <g transform="translate(128,60) rotate(34)">
            <ArticulatedHand x={0} y={0} s={1.38} curl={0.85} point={false} sleeve="#562c52" skin="#cf9368" />
          </g>
          <Bundle x={0} y={-22} s={4.0} r={-6} t={t} glow={0} wig={0} col="#f6e6c8" />
        </g>
        <Motes t={t} n={18} col="#ffe8a8" area={[-200, -320, 900, 650]} seed={5} r={4} />
      </svg>
    </AbsoluteFill>
  );
};
