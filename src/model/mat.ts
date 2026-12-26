// White-model materials: matte plaster lit by a soft house light; all colour is PROJECTED light added in the shader
// (colour x (0.42 + 0.58 * N.toProjector) x throw mask, scaled by albedo), never painted into the material.
import * as THREE from 'three';
export const NP = 4;
export const U = {
  uProjDir: {value: new THREE.Vector3(0.2, 1, 0.5).normalize()},
  uWash: {value: new THREE.Color(0, 0, 0)},          // a full-throw wash layer (night blue, dawn amber)
  uPool: {value: Array.from({length: NP}, () => new THREE.Vector4(0, 0, 1, 0))}, // x, z, radius, amount
  uPoolC: {value: Array.from({length: NP}, () => new THREE.Color(1, 1, 1))},
  uLine: {value: new THREE.Vector4(0, 0, 1, 0)},      // ground line of light x0,z0,x1,z1
  uLineW: {value: new THREE.Vector2(0.18, 0)},        // width, amount
  uLineC: {value: new THREE.Color(1, 0.75, 0.3)},
  uBox: {value: new THREE.Vector4(-4, -3.5, 4, 3.5)}, // projected outline of a plot (x0,z0,x1,z1)
  uBoxW: {value: new THREE.Vector2(0.14, 0)},
  uBoxC: {value: new THREE.Color(0.3, 0.85, 1)},
  uSplit: {value: new THREE.Vector4(0, 0, 1, 0)},     // a dark cut through the gold pool: x,z, angle, amount
};
const VERT_DECL = 'varying vec3 vWP; varying vec3 vWN;\n';
const FRAG_DECL = `varying vec3 vWP; varying vec3 vWN;
uniform vec3 uProjDir; uniform vec3 uWash; uniform vec4 uPool[${NP}]; uniform vec3 uPoolC[${NP}];
uniform vec4 uLine; uniform vec2 uLineW; uniform vec3 uLineC; uniform vec4 uBox; uniform vec2 uBoxW; uniform vec3 uBoxC; uniform vec4 uSplit;
uniform vec3 uTint; uniform float uTintAmt; uniform float uProjK;
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.0,1.0); return length(pa-ba*h); }
`;
const FRAG_ADD = `{
  vec3 wn = normalize(vWN); float lam = 0.42 + 0.58 * max(dot(wn, uProjDir), 0.0);
  vec3 P = uWash + uTint * uTintAmt;
  for (int i = 0; i < ${NP}; i++) { float d = length(vWP.xz - uPool[i].xy); float m = 1.0 - smoothstep(uPool[i].z * 0.45, uPool[i].z, d);
    if (i == 0) { vec2 q = vWP.xz - uSplit.xy; float sd = abs(q.x * cos(uSplit.z) - q.y * sin(uSplit.z)); m *= 1.0 - uSplit.w * (1.0 - smoothstep(0.02, 0.09, sd)); }
    P += uPoolC[i] * m * uPool[i].w; }
  float ld = segD(vWP.xz, uLine.xy, uLine.zw); P += uLineC * uLineW.y * (1.0 - smoothstep(uLineW.x * 0.35, uLineW.x, ld)) * step(vWP.y, 0.35);
  vec2 bq = vWP.xz; float bd = min(min(segD(bq, uBox.xy, vec2(uBox.z, uBox.y)), segD(bq, vec2(uBox.z, uBox.y), uBox.zw)), min(segD(bq, uBox.zw, vec2(uBox.x, uBox.w)), segD(bq, vec2(uBox.x, uBox.w), uBox.xy)));
  float inside = step(uBox.x, bq.x) * step(bq.x, uBox.z) * step(uBox.y, bq.y) * step(bq.y, uBox.w);
  P += uBoxC * uBoxW.y * ((1.0 - smoothstep(uBoxW.x * 0.3, uBoxW.x, bd)) * 0.9 + inside * 0.16) * step(vWP.y, 1.2);
  outgoingLight += P * lam * diffuseColor.rgb * uProjK;
}
#include <opaque_fragment>`;
export type MatOpt = {color?: string; rough?: number; metal?: number; em?: string; emI?: number; side?: THREE.Side; projK?: number; tint?: THREE.Color; tintAmt?: number};
export const mats: THREE.MeshStandardMaterial[] = [];
export const mkMat = (o: MatOpt = {}) => {
  const m = new THREE.MeshStandardMaterial({color: o.color ?? '#f3f3f1', roughness: o.rough ?? 0.88, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide,
    emissive: new THREE.Color(o.em ?? '#000000'), emissiveIntensity: o.emI ?? 0});
  const own = {uTint: {value: o.tint ?? new THREE.Color(0, 0, 0)}, uTintAmt: {value: o.tintAmt ?? 0}, uProjK: {value: o.projK ?? 1}};
  (m as any).userData.own = own;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, (m as any).userData.own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_DECL)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_DECL).replace('#include <opaque_fragment>', FRAG_ADD);
  };
  m.customProgramCacheKey = () => 'proj1';
  mats.push(m); return m;
};
export const tintOf = (m: THREE.Material) => (m as any).userData.own as {uTint: {value: THREE.Color}; uTintAmt: {value: number}; uProjK: {value: number}};
// soft contact-shadow texture (radial gradient), shared
let _cs: THREE.Texture | null = null;
export const contactTex = () => {
  if (_cs) return _cs; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.45, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); _cs = new THREE.CanvasTexture(c); return _cs;
};
export const contactMat = (op = 0.55) => new THREE.MeshBasicMaterial({map: contactTex(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
