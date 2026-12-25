// 2026-12-20 painted-field materials: every surface gets world-anchored "dabs" (two octaves of soft value noise in WORLD
// space, 6-20 px at typical distances) so the Kuwahara pass has variation to turn into brush strokes (painterly skill,
// failure 1), and the strokes stay pinned to the objects instead of swimming over them when the camera moves.
import * as THREE from 'three';
export const NOISE = `
float h31(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
export type MatOpt = {color?: string; rough?: number; metal?: number; em?: string; emI?: number; side?: THREE.Side; dab?: number; sc?: number; vc?: boolean; warm?: number};
export const mkMat = (o: MatOpt = {}) => {
  const m = new THREE.MeshStandardMaterial({color: o.color ?? '#cfc3a8', roughness: o.rough ?? 0.9, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide,
    emissive: new THREE.Color(o.em ?? '#000000'), emissiveIntensity: o.emI ?? 0, vertexColors: !!o.vc});
  const dab = (o.dab ?? 0.2).toFixed(3), sc = (o.sc ?? 7).toFixed(2), warm = (o.warm ?? 0.06).toFixed(3);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 wpd = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wpd = instanceMatrix * wpd;
  #endif
    vWPd = (modelMatrix * wpd).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float n = 0.62 * vn(vWPd * ${sc}) + 0.38 * vn(vWPd * ${sc} * 2.9 + 11.0);
    diffuseColor.rgb *= (1.0 - ${dab}) + 2.0 * ${dab} * n;
    diffuseColor.rgb += vec3(${warm}, ${warm} * 0.45, -${warm} * 0.6) * (n - 0.5); }`);
  };
  m.customProgramCacheKey = () => `dab_${dab}_${sc}_${warm}_${o.vc ? 1 : 0}`;
  return m;
};
export const tintOf = (_m: THREE.Material) => ({uTint: {value: new THREE.Color()}, uTintAmt: {value: 0}, uProjK: {value: 1}});
let _cs: THREE.Texture | null = null;
export const contactTex = () => {
  if (_cs) return _cs; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(40,22,30,0.8)'); g.addColorStop(0.45, 'rgba(40,22,30,0.38)'); g.addColorStop(1, 'rgba(40,22,30,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); _cs = new THREE.CanvasTexture(c); return _cs;
};
export const contactMat = (op = 0.5) => new THREE.MeshBasicMaterial({map: contactTex(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
