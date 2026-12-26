// pure helpers (deterministic; everything is a function of t)
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sm = (a: number, b: number, t: number) => { const x = seg(t, a, b); return x * x * (3 - 2 * x); };
export const eio = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eo = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const ei = (x: number) => Math.pow(clamp(x), 2.2);
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
// closed-form damped spring step response (0 -> 1), zeta < 1 overshoots
export const spring = (t: number, f = 2.2, z = 0.55) => {
  if (t <= 0) return 0; const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
};
// hold -> anticipation (dip) -> action -> overshoot -> settle; returns 0..1 (dips below 0 first, overshoots ~5%)
export const aos = (t: number, t0: number, dur = 0.45, ant = 0.28, dip = 0.09) => {
  if (t < t0 - ant) return 0;
  if (t < t0) { const k = seg(t, t0 - ant, t0); return -dip * Math.sin(k * Math.PI * 0.5) ; }
  const k = (t - t0) / dur; const base = -dip * (1 - eo(clamp(k * 1.6)));
  return base + spring(t - t0, 1.1 / dur, 0.62) * (1 + 0) ;
};
// a value that steps between keys with aos easing: keys [[t, value], ...]
export const keys = (t: number, K: [number, number][], dur = 0.5, ant = 0.2) => {
  let v = K[0][1];
  for (let i = 1; i < K.length; i++) { const [tk, vk] = K[i]; const prev = v; if (t >= tk - ant) v = prev + (vk - prev) * aos(t, tk, dur, ant, 0.06); else break; }
  return v;
};
// smooth (non-overshooting) piecewise key interpolation
export const track = (t: number, K: [number, number][]) => {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], eio(seg(t, K[i - 1][0], K[i][0])));
  return K[K.length - 1][1];
};
// breathing: inhale faster than exhale
export const breath = (t: number, period: number, ph: number) => { const x = (t / period + ph) * Math.PI * 2; return Math.sin(x) + 0.28 * Math.sin(2 * x + 0.6); };
