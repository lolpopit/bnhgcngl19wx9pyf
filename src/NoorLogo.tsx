// Shared channel badge for every Noor Short (owner's rule 2026-12-22): top-left, dark disc with a thin gold ring and a
// cream-gold crescent (~70 px at 1080x1920, centre ~x120 y150) + serif "NOOR" in cream-white caps, wide tracking, soft shadow.
// Reference: references/brand/noor_logo_crop.png, frame.png. It sits ABOVE the Shorts safe box (y < 288) so it never covers
// captions (caption band y 950-1248). Copy this file into a video's src/ (the public render repo only gets the video folder).
// Props: fontFamily = an already-loaded serif (default 'NoorSerif'; load public/fonts/LibreCaslon.ttf as 'NoorSerif' at weight 700),
// opacity for a fade, scale for non-1080 widths (1920x1080 long videos: scale 0.85, cx 110, cy 110).
import React from 'react';
export const NoorLogo: React.FC<{opacity?: number; scale?: number; cx?: number; cy?: number; fontFamily?: string}> = ({opacity = 1, scale = 1, cx = 120, cy = 150, fontFamily = 'NoorSerif'}) => {
  const D = 80 * scale;
  return <div style={{position: 'absolute', left: cx - D / 2, top: cy - D / 2, height: D, display: 'flex', alignItems: 'center', opacity, pointerEvents: 'none'}}>
    <svg width={D} height={D} viewBox="0 0 80 80" style={{filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))'}}>
      <defs>
        <radialGradient id="nlg" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#1d2433" /><stop offset="1" stopColor="#07090f" /></radialGradient>
        <linearGradient id="nlc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1c9" /><stop offset="1" stopColor="#d9b46a" /></linearGradient>
      </defs>
      <circle cx="40" cy="40" r="38" fill="url(#nlg)" />
      <circle cx="40" cy="40" r="35.5" fill="none" stroke="#c9a45c" strokeOpacity="0.75" strokeWidth="1.4" />
      <mask id="nlm"><rect width="80" height="80" fill="#fff" /><circle cx="31" cy="36" r="19.5" fill="#000" /></mask>
      {/* crescent: bulge on the right, opening up-left (as in the reference badge) */}
      <circle cx="41" cy="40" r="21" fill="url(#nlc)" mask="url(#nlm)" />
    </svg>
    <div style={{marginLeft: 16 * scale, fontFamily, fontWeight: 700, fontSize: 30 * scale, letterSpacing: 0.26 * 30 * scale, color: '#fbf3e2',
      textShadow: '0 2px 4px rgba(0,0,0,0.55), 0 0 10px rgba(0,0,0,0.25)', lineHeight: 1}}>NOOR</div>
  </div>;
};
