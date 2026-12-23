// 2026-12-16 2D "paper lantern" engine: maths, easing, seeded random, keyframe tracks (hold -> anticipation -> action -> overshoot -> settle)
import {noise2D} from '@remotion/noise';
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sm = (a: number, b: number, t: number) => { const u = seg(t, a, b); return u * u * (3 - 2 * u); };
export const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const eout = (u: number) => 1 - Math.pow(1 - u, 3);
export const ein = (u: number) => u * u * u;
// anticipation -> action -> overshoot -> settle on 0..1: dips ~a below 0, overshoots ~o, settles at 1
export const aos = (u: number, a = 0.08, o = 0.06) => {
  if (u <= 0) return 0; if (u >= 1) return 1;
  if (u < 0.22) { const k = u / 0.22; return -a * Math.sin(k * Math.PI * 0.5) * (1 - k * k * 0.2); }
  if (u < 0.62) { const k = (u - 0.22) / 0.4; const e = eio(k); return lerp(-a * 0.8, 1 + o, e); }
  const k = (u - 0.62) / 0.38; return 1 + o * Math.cos(k * Math.PI * 1.5) * Math.exp(-k * 3.2);
};
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = (seed: number) => { let v = Math.floor(seed * 9301 + 49297) % 233280; if (v <= 0) v += 233279; return () => { v = (v * 16807) % 2147483647; return (v % 100000) / 100000; }; };
export const nz = (seed: string, x: number, y: number) => noise2D(seed, x, y);
// damped spring response of a lagged signal (closed form, frame-pure): value of f low-passed with a 2nd-order spring
export const springLag = (f: (t: number) => number, t: number, w = 9, z = 0.55, win = 1.2) => {
  // impulse response of an underdamped spring, convolved over a short window (deterministic quadrature)
  const N = 24; let acc = 0, wsum = 0; const wd = w * Math.sqrt(1 - z * z);
  for (let i = 0; i < N; i++) { const tau = (i + 0.5) / N * win; const h = Math.exp(-z * w * tau) * Math.sin(wd * tau); acc += h * f(t - tau); wsum += h; }
  return acc / wsum;
};
export type Key = {t: number; v: number; e?: 'aos' | 'eio' | 'out' | 'in' | 'lin' | 'step'; a?: number; o?: number};
export const track = (keys: Key[], t: number) => {
  if (!keys.length) return 0; if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const k0 = keys[i - 1], k1 = keys[i];
    if (t < k1.t) {
      const u = (t - k0.t) / Math.max(1e-6, k1.t - k0.t);
      const e = k1.e ?? 'eio';
      const w = e === 'aos' ? aos(u, k1.a ?? 0.08, k1.o ?? 0.06) : e === 'out' ? eout(u) : e === 'in' ? ein(u) : e === 'lin' ? u : e === 'step' ? 0 : eio(u);
      return lerp(k0.v, k1.v, w);
    }
  }
  return keys[keys.length - 1].v;
};
// shorthand: K(t, v, e) list builder: [[t, v, e?], ...]
export const K = (arr: (number | string)[][]): Key[] => arr.map((a) => ({t: a[0] as number, v: a[1] as number, e: (a[2] as any) ?? 'eio', a: a[3] as number, o: a[4] as number}));
export const W = 1080, H = 1920;
