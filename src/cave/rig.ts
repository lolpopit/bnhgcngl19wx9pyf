// 2026-12-20: coloured painted figures (robe / cloth / skin materials), else unchanged from 2026-12-16.
// Plaster figurines (own procedural rig, imperative three.js). Smooth white forms, no faces ever.
// Limbs are ONE continuous tapered tube through shoulder -> elbow -> wrist (and hip -> knee -> ankle), so an elbow
// bends as a curve, never a hinge between two boxes; the wide sleeve covers the wrist. 2-bone IK (clamped reach),
// foot-planting gait, a robe skirt rebuilt every frame around the knees/ankles, breathing, spring-lagged headcloth.
import * as THREE from 'three';
import {mkMat, tintOf, contactMat} from './mat';
import {clamp, lerp, breath} from './util';

export type V = [number, number, number];
export type HandShape = 'relax' | 'open' | 'grip' | 'push' | 'cup' | 'chest';
export type Pose = {bob?: number; crouch?: number; kneel?: number; lean?: number; side?: number; twist?: number; head?: number; headY?: number; headZ?: number;
  hL?: V; hR?: V; fL?: V; fR?: V; vel?: number; shL?: HandShape; shR?: HandShape; sh?: number /* shoulder lift 0..1 */};
export type Look = {kind: 'kufiya' | 'turban' | 'veil' | 'cap' | 'wrap'; scale?: number; wide?: number; tint?: THREE.Color; tintAmt?: number; seed?: number; stoop?: number; hemUp?: number; robe?: string; cloth?: string; skin?: string; foot?: string};

const tv = (a: V) => new THREE.Vector3(a[0], a[1], a[2]);
const ik = (S: THREE.Vector3, T: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) => {
  const d = T.clone().sub(S); let L = d.length(); const mx = (a + b) * 0.985;
  if (L > mx) { d.setLength(mx); L = mx; }
  if (L < 0.06) { d.set(0, -0.06, 0); L = 0.06; }
  const dir = d.clone().divideScalar(L);
  const x = (a * a - b * b + L * L) / (2 * L); const h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  return {E: S.clone().add(dir.clone().multiplyScalar(x)).add(p.multiplyScalar(h)), W: S.clone().add(d)};
};
export const HIP = 0.9, TH = 0.44, SHN = 0.43, UA = 0.29, FA = 0.27;
export const gait = (p: number, s = 0.55, lift = 0.11) => {
  const f = (o: number): V => { const q = p + o; const z = (s / 2) * Math.cos(q); const y = Math.max(0, Math.sin(q)) * lift; return [0, y + 0.06, z]; };
  const L = f(0), R = f(Math.PI);
  return {fL: [0.1, L[1], L[2]] as V, fR: [-0.1, R[1], R[2]] as V, bob: Math.abs(Math.cos(p)) * 0.032 * (s / 0.55), swing: Math.cos(p)};
};
export const walk = (p: number, s = 0.55, extra: Pose = {}): Pose => {
  const g = gait(p, s); const sw = g.swing * clamp(s / 0.55, 0, 1.5);
  return {bob: g.bob, fL: g.fL, fR: g.fR, lean: 0.06 + 0.06 * (s / 0.55), hL: [0.25, 0.86, -0.16 * sw + 0.03], hR: [-0.25, 0.86, 0.16 * sw + 0.03], vel: s * 2, twist: 0.06 * sw, ...extra};
};
export const REST: Pose = {fL: [0.11, 0.06, 0.03], fR: [-0.11, 0.06, -0.03], hL: [0.25, 0.83, 0.06], hR: [-0.25, 0.83, 0.06]};

type J = {P: THREE.Vector3; N: THREE.Vector3; head: THREE.Vector3; sL: THREE.Vector3; sR: THREE.Vector3; eL: THREE.Vector3; eR: THREE.Vector3; wL: THREE.Vector3; wR: THREE.Vector3;
  hipL: THREE.Vector3; hipR: THREE.Vector3; kL: THREE.Vector3; kR: THREE.Vector3; aL: THREE.Vector3; aR: THREE.Vector3; rot: THREE.Euler; hrot: THREE.Euler};
export const solve = (P0: Pose, stoop = 0): J => {
  const crouch = P0.crouch ?? 0, kneel = P0.kneel ?? 0;
  const P = new THREE.Vector3(0, HIP + (P0.bob ?? 0) - crouch * 0.4 - kneel * 0.44, -kneel * 0.06);
  const rot = new THREE.Euler((P0.lean ?? 0) + stoop * 0.12, P0.twist ?? 0, P0.side ?? 0, 'YXZ');
  const R = (v: V) => tv(v).applyEuler(rot);
  const N = P.clone().add(R([0, 0.56, 0]));
  const hrot = new THREE.Euler((P0.lean ?? 0) + (P0.head ?? 0) + stoop * 0.2, (P0.twist ?? 0) + (P0.headY ?? 0), P0.headZ ?? 0, 'YXZ');
  const head = N.clone().add(tv([0, 0.2, 0.03]).applyEuler(hrot));
  const lift = (P0.sh ?? 0) * 0.05;
  const sL = N.clone().add(R([0.19, -0.05 + lift, 0.01 + lift * 0.4])), sR = N.clone().add(R([-0.19, -0.05 + lift, 0.01 + lift * 0.4]));
  const tw = new THREE.Euler(0, P0.twist ?? 0, 0);
  const hipL = P.clone().add(tv([0.095, -0.03, 0]).applyEuler(tw)), hipR = P.clone().add(tv([-0.095, -0.03, 0]).applyEuler(tw));
  const fL = tv(P0.fL ?? (kneel > 0.5 ? [0.12, 0.06, 0.28] : [0.11, 0.06, 0.02])), fR = tv(P0.fR ?? (kneel > 0.5 ? [-0.12, 0.06, -0.42] : [-0.11, 0.06, -0.02]));
  const lL = ik(hipL, fL, TH, SHN, new THREE.Vector3(0.1, 0, 1)), lR = ik(hipR, fR, TH, SHN, new THREE.Vector3(-0.1, 0, 1));
  const ep = (s: number) => new THREE.Vector3(s * 0.85, -0.55, -0.55);
  const aL = ik(sL, tv(P0.hL ?? REST.hL!), UA, FA, ep(1)), aR = ik(sR, tv(P0.hR ?? REST.hR!), UA, FA, ep(-1));
  return {P, N, head, sL, sR, eL: aL.E, eR: aR.E, wL: aL.W, wR: aR.W, hipL, hipR, kL: lL.E, kR: lR.E, aL: lL.W, aR: lR.W, rot, hrot};
};

// ---- a tapered tube along a quadratic curve that passes through A, B(mid), C ----
class Tube {
  geo: THREE.BufferGeometry; mesh: THREE.Mesh; n: number; m: number; pos: Float32Array;
  constructor(mat: THREE.Material, n = 14, m = 12) {
    this.n = n; this.m = m; this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array((n + 1) * m * 3);
    const idx: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m; idx.push(a, c, b, b, c, d); }
    this.geo.setIndex(idx); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, rad: (u: number) => number) {
    const ctl = B.clone().multiplyScalar(2).sub(A.clone().add(C).multiplyScalar(0.5));
    const pt = (u: number) => A.clone().multiplyScalar((1 - u) * (1 - u)).add(ctl.clone().multiplyScalar(2 * u * (1 - u))).add(C.clone().multiplyScalar(u * u));
    let nrm = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i <= this.n; i++) {
      const u = i / this.n; const p = pt(u); const tg = pt(Math.min(1, u + 0.01)).sub(pt(Math.max(0, u - 0.01))).normalize();
      nrm = nrm.sub(tg.clone().multiplyScalar(nrm.dot(tg))); if (nrm.lengthSq() < 1e-6) nrm = new THREE.Vector3(0, 0, 1).cross(tg); nrm.normalize();
      const bn = tg.clone().cross(nrm); const r = rad(u);
      for (let j = 0; j < this.m; j++) { const a = (j / this.m) * Math.PI * 2; const o = (i * this.m + j) * 3;
        this.pos[o] = p.x + (nrm.x * Math.cos(a) + bn.x * Math.sin(a)) * r; this.pos[o + 1] = p.y + (nrm.y * Math.cos(a) + bn.y * Math.sin(a)) * r; this.pos[o + 2] = p.z + (nrm.z * Math.cos(a) + bn.z * Math.sin(a)) * r; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
// ---- robe skirt: rings from waist to hem, rebuilt around the legs every frame ----
class Skirt {
  geo: THREE.BufferGeometry; mesh: THREE.Mesh; n = 10; m = 28; pos: Float32Array;
  constructor(mat: THREE.Material) {
    const {n, m} = this; this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array((n + 1) * m * 3);
    const idx: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m; idx.push(a, c, b, b, c, d); }
    this.geo.setIndex(idx); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(j: J, w: number, t: number, seed: number, flut: number, hemUp: number) {
    const {n, m} = this; const wc = j.P.clone().add(new THREE.Vector3(0, 0.06, 0));
    const km = j.kL.clone().add(j.kR).multiplyScalar(0.5), am = j.aL.clone().add(j.aR).multiplyScalar(0.5);
    const hemY = Math.max(0.05, Math.min(j.aL.y, j.aR.y) + 0.13 + hemUp);
    const hc = new THREE.Vector3(lerp(am.x, km.x, 0.35), hemY, lerp(am.z, km.z, 0.45));
    const rxH = Math.max(0.27 * w, Math.abs(j.kL.x - j.kR.x) / 2 + 0.13, Math.abs(j.aL.x - j.aR.x) / 2 + 0.12);
    const rzH = Math.max(0.25, Math.abs(j.aL.z - j.aR.z) / 2 + 0.13, Math.abs(j.kL.z - j.kR.z) / 2 + 0.14);
    for (let i = 0; i <= n; i++) {
      const f = i / n; const fe = Math.pow(f, 0.85);
      // centre bows toward the knees in the middle of the skirt
      const c = wc.clone().lerp(hc, fe); const bow = Math.sin(f * Math.PI) * 0.6; c.x += (km.x - c.x) * bow * 0.35; c.z += (km.z - c.z) * bow * 0.35;
      c.y = lerp(wc.y, hemY, f);
      const rx = lerp(0.165 * w, rxH, Math.pow(f, 0.8)), rz = lerp(0.13, rzH, Math.pow(f, 0.8));
      for (let k = 0; k < m; k++) { const a = (k / m) * Math.PI * 2; const o = (i * m + k) * 3;
        const ripple = f * f * (0.018 * Math.sin(a * 5 + t * 3.1 + seed) + flut * 0.03 * Math.sin(a * 3 - t * 5.3 + seed * 2));
        this.pos[o] = c.x + Math.sin(a) * (rx + ripple); this.pos[o + 1] = c.y + f * f * 0.02 * Math.cos(a * 4 + seed); this.pos[o + 2] = c.z + Math.cos(a) * (rz + ripple); }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
const torsoGeo = (() => { const pts = [[0.0, 0.0], [0.155, 0.0], [0.168, 0.12], [0.182, 0.27], [0.186, 0.4], [0.178, 0.49], [0.155, 0.555], [0.09, 0.59], [0.045, 0.605], [0.0, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)); const g = new THREE.LatheGeometry(pts, 32); g.computeVertexNormals(); return g; })();
const SPH = new THREE.SphereGeometry(1, 28, 20);
const CAP = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
const TOR = new THREE.TorusGeometry(1, 0.22, 12, 32);
const drapeGeo = (() => { const g = new THREE.CylinderGeometry(1, 1.35, 1, 24, 6, true, Math.PI * 0.62, Math.PI * 0.76); g.translate(0, -0.5, 0); g.computeVertexNormals(); return g; })();
const FING = new THREE.CapsuleGeometry(1, 1, 4, 10);
const CSH = new THREE.PlaneGeometry(1, 1);

class Hand {
  g = new THREE.Group(); palm: THREE.Mesh; f: THREE.Group[] = []; thumb: THREE.Group;
  constructor(mat: THREE.Material, side: number) {
    this.palm = new THREE.Mesh(SPH, mat); this.palm.scale.set(0.04, 0.05, 0.019); this.palm.position.set(0, 0.045, 0); this.palm.castShadow = true; this.g.add(this.palm);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set((i - 1.5) * 0.0175, 0.088, 0); const m = new THREE.Mesh(FING, mat); const L = 0.034 - Math.abs(i - 1.3) * 0.004; m.scale.set(0.0078, L, 0.0078); m.position.y = L * 0.75; m.castShadow = true; p.add(m); this.g.add(p); this.f.push(p); }
    this.thumb = new THREE.Group(); this.thumb.position.set(side * 0.034, 0.04, 0.008); const tm = new THREE.Mesh(FING, mat); tm.scale.set(0.0085, 0.025, 0.0085); tm.position.y = 0.022; this.thumb.add(tm); this.g.add(this.thumb);
  }
  set(W: THREE.Vector3, E: THREE.Vector3, shape: HandShape, side: number, palmDir?: THREE.Vector3) {
    const d = W.clone().sub(E).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    this.g.position.copy(W); this.g.quaternion.copy(q);
    const bend = shape === 'push' ? -1.15 : 0; // wrist dorsiflexion: palm faces forward
    this.g.rotateX(bend); if (shape === 'push') this.g.rotateY(side * 0.2);
    if (palmDir && shape !== 'push') { /* keep */ }
    const curl = shape === 'grip' ? 1.5 : shape === 'cup' ? 0.65 : shape === 'relax' ? 0.45 : shape === 'chest' ? 0.15 : 0.08;
    this.f.forEach((p, i) => { p.rotation.set(curl * (1 + (i - 1.5) * 0.05), 0, (i - 1.5) * (shape === 'open' || shape === 'push' ? -0.09 : -0.03)); });
    this.thumb.rotation.set(shape === 'grip' ? 0.9 : 0.2, 0, side * (shape === 'open' || shape === 'push' ? 0.8 : 0.45));
  }
}

export class Figure {
  g = new THREE.Group(); L: Look; mat: THREE.MeshStandardMaterial;
  torso: THREE.Mesh; skirt: Skirt; armL: Tube; armR: Tube; legL: Tube; legR: Tube; hL: Hand; hR: Hand; footL: THREE.Mesh; footR: THREE.Mesh;
  neck: THREE.Mesh; head: THREE.Group; skull: THREE.Mesh; drape: THREE.Mesh | null = null; sash: THREE.Mesh; shL: THREE.Mesh; shR: THREE.Mesh; shadow: THREE.Mesh;
  constructor(L: Look) {
    this.L = L; this.mat = mkMat({color: L.robe ?? '#cdbb98', dab: 0.24, sc: 9});
    const M = this.mat; const MC = mkMat({color: L.cloth ?? '#e9e1cf', dab: 0.2, sc: 11}); const MS = mkMat({color: L.skin ?? '#8a5a3c', dab: 0.12, sc: 14}); const MF = mkMat({color: L.foot ?? '#5b3a22', dab: 0.1, sc: 14}); const add = (o: THREE.Object3D) => { this.g.add(o); return o; };
    this.torso = add(new THREE.Mesh(torsoGeo, M)) as THREE.Mesh; this.torso.castShadow = true; this.torso.receiveShadow = true;
    this.skirt = new Skirt(M); add(this.skirt.mesh);
    this.armL = new Tube(M); this.armR = new Tube(M); this.legL = new Tube(M, 10, 10); this.legR = new Tube(M, 10, 10);
    [this.armL, this.armR, this.legL, this.legR].forEach((a) => add(a.mesh));
    this.hL = new Hand(MS, 1); this.hR = new Hand(MS, -1); add(this.hL.g); add(this.hR.g);
    this.footL = add(new THREE.Mesh(SPH, MF)) as THREE.Mesh; this.footR = add(new THREE.Mesh(SPH, MF)) as THREE.Mesh; [this.footL, this.footR].forEach((f) => { f.scale.set(0.055, 0.04, 0.11); f.castShadow = true; });
    this.shL = add(new THREE.Mesh(SPH, M)) as THREE.Mesh; this.shR = add(new THREE.Mesh(SPH, M)) as THREE.Mesh; [this.shL, this.shR].forEach((s) => { s.scale.set(0.06, 0.055, 0.062); s.castShadow = true; });
    this.sash = add(new THREE.Mesh(TOR, MC)) as THREE.Mesh; this.sash.castShadow = true;
    this.neck = add(new THREE.Mesh(SPH, MS)) as THREE.Mesh; this.neck.scale.set(0.05, 0.08, 0.05);
    this.head = add(new THREE.Group()) as THREE.Group;
    this.skull = new THREE.Mesh(SPH, MS); this.skull.scale.set(0.1, 0.122, 0.108); this.skull.castShadow = true; this.head.add(this.skull);
    if (L.kind === 'kufiya' || L.kind === 'veil' || L.kind === 'wrap') {
      const shell = new THREE.Mesh(CAP, MC); shell.scale.set(0.118, 0.142, 0.128); shell.position.set(0, 0.005, -0.006); shell.rotation.x = -0.18; shell.castShadow = true; this.head.add(shell);
      const MD = mkMat({color: L.cloth ?? '#e9e1cf', side: THREE.DoubleSide, dab: 0.2, sc: 11}); this.drape = new THREE.Mesh(drapeGeo, MD); this.drape.castShadow = true; this.head.add(this.drape);
      this.drape.position.set(0, 0.04, -0.01); this.drape.scale.set(L.kind === 'veil' ? 0.14 : 0.125, L.kind === 'veil' ? 0.36 : 0.26, L.kind === 'veil' ? 0.15 : 0.13);
      if (L.kind === 'kufiya') { const agal = new THREE.Mesh(TOR, mkMat({color: '#2a1d1a', dab: 0.05})); agal.scale.set(0.112, 0.118, 0.16); agal.rotation.x = Math.PI / 2 - 0.2; agal.position.set(0, 0.07, -0.01); this.head.add(agal); }
      if (L.kind === 'veil') { const front = new THREE.Mesh(CAP, MC); front.scale.set(0.135, 0.14, 0.14); front.rotation.x = -0.45; front.position.set(0, 0.0, 0.0); this.head.add(front); }
    } else if (L.kind === 'turban') {
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(TOR, MC); r.scale.set(0.11 - i * 0.012, 0.115 - i * 0.012, 0.2 - i * 0.03); r.rotation.x = Math.PI / 2 - 0.12 + i * 0.05; r.rotation.z = i * 0.3; r.position.set(0, 0.06 + i * 0.03, -0.008); r.castShadow = true; this.head.add(r); }
      const top = new THREE.Mesh(CAP, MC); top.scale.set(0.088, 0.07, 0.09); top.position.set(0, 0.1, -0.005); this.head.add(top);
    } else { const cap = new THREE.Mesh(CAP, MC); cap.scale.set(0.106, 0.09, 0.112); cap.position.y = 0.03; this.head.add(cap); }
    this.shadow = new THREE.Mesh(CSH, contactMat(0.6)); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.012; this.shadow.renderOrder = 1; this.g.add(this.shadow);
    this.g.scale.setScalar(L.scale ?? 1);
  }
  setTint(_c: THREE.Color, _a: number) {}
  // pose at t, plus pose a moment earlier for cloth lag (springs from the finite difference)
  set(pose: Pose, pos: V, ry: number, t: number, prev?: Pose) {
    const L = this.L, w = L.wide ?? 1, seed = L.seed ?? 1;
    const j = solve(pose, L.stoop ?? 0);
    const b = breath(t, 3.6 + (seed % 5) * 0.35, seed * 0.137) * 0.016;
    this.g.position.set(pos[0], pos[1], pos[2]); this.g.rotation.set(0, ry, 0);
    this.torso.position.copy(j.P); this.torso.rotation.copy(j.rot); this.torso.scale.set(w * (1 + b * 0.6), 1 + b * 0.3, 0.74 * (1 + b));
    this.sash.position.copy(j.P.clone().add(new THREE.Vector3(0, 0.07, 0))); this.sash.rotation.set(Math.PI / 2 + j.rot.x * 0.6, 0, j.rot.z * 0.6); this.sash.scale.set(0.162 * w, 0.122, 0.12);
    const vel = pose.vel ?? 0; const flut = clamp(vel * 0.5, 0, 1);
    this.skirt.set(j, w, t, seed, flut, L.hemUp ?? 0);
    // legs (mostly hidden under the robe) + feet
    this.legL.set(j.hipL, j.kL, j.aL, (u) => lerp(0.07, 0.048, u)); this.legR.set(j.hipR, j.kR, j.aR, (u) => lerp(0.07, 0.048, u));
    this.footL.position.set(j.aL.x, Math.max(0.035, j.aL.y - 0.03), j.aL.z + 0.06); this.footR.position.set(j.aR.x, Math.max(0.035, j.aR.y - 0.03), j.aR.z + 0.06);
    this.footL.rotation.set(-clamp((j.aL.y - 0.06) * 3, 0, 0.6), 0, 0); this.footR.rotation.set(-clamp((j.aR.y - 0.06) * 3, 0, 0.6), 0, 0);
    // arms: continuous tapered sleeve, flared over the wrist
    const arm = (u: number) => (u < 0.5 ? lerp(0.064, 0.05, u * 2) : u < 0.82 ? lerp(0.05, 0.062, (u - 0.5) / 0.32) : lerp(0.062, 0.074, (u - 0.82) / 0.18));
    const cuff = (S: THREE.Vector3, W: THREE.Vector3) => W.clone().sub(S).multiplyScalar(0.0).add(W); // sleeve ends at the wrist
    this.armL.set(j.sL, j.eL, cuff(j.sL, j.wL), arm); this.armR.set(j.sR, j.eR, cuff(j.sR, j.wR), arm);
    this.shL.position.copy(j.sL.clone().lerp(j.N, 0.12)); this.shR.position.copy(j.sR.clone().lerp(j.N, 0.12));
    this.hL.set(j.wL.clone().add(j.wL.clone().sub(j.eL).setLength(-0.025)), j.eL, pose.shL ?? 'relax', 1); this.hR.set(j.wR.clone().add(j.wR.clone().sub(j.eR).setLength(-0.025)), j.eR, pose.shR ?? 'relax', -1);
    // neck + head
    this.neck.position.copy(j.N.clone().lerp(j.head, 0.35)); this.neck.rotation.copy(j.rot);
    this.head.position.copy(j.head); this.head.rotation.copy(j.hrot);
    if (this.drape) { // spring-lagged drape: swings back with forward speed and lean change
      let dl = 0; if (prev) { const pj = solve(prev, L.stoop ?? 0); dl = (j.rot.x - pj.rot.x) * 6; }
      this.drape.rotation.set(-j.hrot.x * 0.85 + 0.08 + clamp(vel * 0.12, 0, 0.35) + dl + Math.sin(t * 4.3 + seed) * 0.025 * (0.3 + flut), 0, Math.sin(t * 2.7 + seed) * 0.02);
    }
    const sp = 0.95 + Math.abs(j.aL.z - j.aR.z) * 0.6; this.shadow.scale.set(0.95 * w * sp, 1.0 * sp, 1);
  }
  hands(pose: Pose) { const j = solve(pose, this.L.stoop ?? 0); const s = this.L.scale ?? 1; const c = Math.cos(this.g.rotation.y), sn = Math.sin(this.g.rotation.y); const p = this.g.position;
    const w = (v: THREE.Vector3): V => [p.x + (v.x * c + v.z * sn) * s, p.y + v.y * s, p.z + (-v.x * sn + v.z * c) * s]; return {L: w(j.wL), R: w(j.wR), head: w(j.head)}; }
}
// world <-> local helpers (local: y up, facing +z)
export const toLocal = (w: V, pos: V, ry: number, s = 1): V => { const dx = (w[0] - pos[0]) / s, dz = (w[2] - pos[2]) / s; const c = Math.cos(-ry), sn = Math.sin(-ry); return [dx * c + dz * sn, (w[1] - pos[1]) / s, -dx * sn + dz * c]; };
export const toWorld = (l: V, pos: V, ry: number, s = 1): V => { const c = Math.cos(ry), sn = Math.sin(ry); return [pos[0] + (l[0] * c + l[2] * sn) * s, pos[1] + l[1] * s, pos[2] + (-l[0] * sn + l[2] * c) * s]; };
