// 2026-12-25 "Clay cave" world (3D Short: three men in the cave, Sahih al-Bukhari 2272). R3F/three.js, every object a pure function of t.
// Sets: CAVE + mountain facade (origin, mouth at z=0 facing +z), HUT (x=+120), PASTURE (x=-120). One shared sun/moon with shadow map
// (real light shafts through the gap), per-shot light presets, sky dome with stars, gap beam + dust, plaster/clay look (dab noise materials).
import * as THREE from 'three';
import {mkMat, contactMat, NOISE} from './mat';
import {Figure, Look} from './rig';
import {clamp, lerp, rng, hash} from './util';

export const HUT: [number, number, number] = [120, 0, 0];
export const PAST: [number, number, number] = [-120, 0, 0];
export const BOULDER_R = 3.4;
const C = (s: string) => new THREE.Color(s);
// cheap 3D value noise (CPU) for rocks
const h3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const n3 = (x: number, y: number, z: number) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = (a: number) => a * a * (3 - 2 * a); const ux = u(fx), uy = u(fy), uz = u(fz); const L = (a: number, b: number, k: number) => a + (b - a) * k;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), ux), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), ux), uy), L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), ux), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), ux), uy), uz); };
const fbm = (x: number, y: number, z: number) => 0.55 * n3(x, y, z) + 0.3 * n3(x * 2.1, y * 2.1, z * 2.1) + 0.15 * n3(x * 4.3, y * 4.3, z * 4.3);

export type Light = {sunC: string; sunI: number; sunDir: [number, number, number]; hemS: string; hemG: string; hemI: number; fog: string; fogNear: number; fogFar: number; top: string; hor: string; stars: number; exp: number;
  fillI?: number; fillC?: string; fillP?: [number, number, number]; tgt?: [number, number, number]};
export const mixLight = (a: Light, b: Light, k: number): Light => { const mc = (x: string, y: string) => C(x).lerp(C(y), k).getStyle(); const ml = (x: number, y: number) => lerp(x, y, k);
  return {sunC: mc(a.sunC, b.sunC), sunI: ml(a.sunI, b.sunI), sunDir: [ml(a.sunDir[0], b.sunDir[0]), ml(a.sunDir[1], b.sunDir[1]), ml(a.sunDir[2], b.sunDir[2])], hemS: mc(a.hemS, b.hemS), hemG: mc(a.hemG, b.hemG), hemI: ml(a.hemI, b.hemI), fog: mc(a.fog, b.fog),
    fogNear: ml(a.fogNear, b.fogNear), fogFar: ml(a.fogFar, b.fogFar), top: mc(a.top, b.top), hor: mc(a.hor, b.hor), stars: ml(a.stars, b.stars), exp: ml(a.exp, b.exp), fillI: ml(a.fillI ?? 0, b.fillI ?? 0), fillC: mc(a.fillC ?? '#000', b.fillC ?? '#000'),
    fillP: a.fillP ?? b.fillP, tgt: b.tgt ?? a.tgt}; };

export class Animal {
  g = new THREE.Group(); legs: THREE.Mesh[] = []; neck?: THREE.Group; kind: 'sheep' | 'cow' | 'camel'; seed: number;
  constructor(kind: 'sheep' | 'cow' | 'camel', seed: number) {
    this.kind = kind; this.seed = seed;
    const col = kind === 'sheep' ? '#efe6d4' : kind === 'cow' ? ['#f0e8da', '#8a5a3a', '#3b2c25'][seed % 3] : '#c79a62';
    const body = mkMat({color: col, dab: 0.2, sc: kind === 'sheep' ? 14 : 8, rough: 0.95}); const dark = mkMat({color: kind === 'sheep' ? '#3a2e28' : '#6a4a32', dab: 0.12, sc: 10});
    const S = kind === 'sheep' ? 0.55 : kind === 'cow' ? 1 : 1.35;
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), body); b.scale.set(0.34 * S, 0.3 * S, 0.62 * S); b.position.y = (kind === 'camel' ? 1.15 : 0.62) * (kind === 'sheep' ? 0.62 : 1) * (kind === 'camel' ? 0.85 : 1); b.castShadow = true; b.receiveShadow = true; this.g.add(b);
    const by = b.position.y;
    if (kind === 'camel') { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), body); h.scale.set(0.2, 0.26, 0.26); h.position.set(0, by + 0.32, -0.1); h.castShadow = true; this.g.add(h); }
    this.neck = new THREE.Group(); this.neck.position.set(0, by + 0.05, 0.5 * S); this.g.add(this.neck);
    const nl = kind === 'camel' ? 0.85 : kind === 'cow' ? 0.4 : 0.28;
    const n = new THREE.Mesh(new THREE.CapsuleGeometry(0.09 * S, nl, 4, 8), body); n.position.set(0, nl * 0.5 * (kind === 'camel' ? 0.9 : 0.5), nl * 0.3); n.rotation.x = kind === 'camel' ? 0.55 : 1.0; n.castShadow = true; this.neck.add(n);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), kind === 'cow' ? body : dark); hd.scale.set(0.1 * S, 0.11 * S, 0.17 * S); hd.position.set(0, kind === 'camel' ? nl * 0.85 : nl * 0.3, kind === 'camel' ? nl * 0.65 : nl * 0.7); hd.castShadow = true; this.neck.add(hd);
    const legH = by * 0.95;
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * S, 0.035 * S, legH, 7), dark); l.geometry.translate(0, -legH / 2, 0); l.position.set((i % 2 ? 1 : -1) * 0.16 * S, by * 0.85, (i < 2 ? 1 : -1) * 0.36 * S); l.castShadow = true; this.g.add(l); this.legs.push(l); }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat(0.55)); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; sh.scale.set(1.1 * S, 1.8 * S, 1); this.g.add(sh);
  }
  set(pos: [number, number, number], ry: number, t: number, speed: number, scale = 1) {
    this.g.position.set(pos[0], pos[1], pos[2]); this.g.rotation.y = ry; this.g.scale.setScalar(Math.max(0.0001, scale));
    const ph = t * 5.2 * (this.kind === 'sheep' ? 1.3 : 0.9) + this.seed * 1.7; this.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 * speed; });
    this.g.children[0].position.y += 0; if (this.neck) this.neck.rotation.x = Math.sin(t * 0.9 + this.seed) * 0.12 + (speed < 0.1 ? 0.35 * Math.max(0, Math.sin(t * 0.4 + this.seed * 3)) : 0);
  }
}

export class CaveWorld {
  scene = new THREE.Scene();
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fill: THREE.PointLight; skyMat: THREE.ShaderMaterial; stars: THREE.Points; sunDisc: THREE.Mesh;
  boulder: THREE.Mesh; jam: THREE.Mesh; beam: THREE.Mesh; beamMat: THREE.ShaderMaterial; dust: THREE.Points; dustBase: Float32Array;
  men: Figure[] = []; extra: {elderA: THREE.Group; elderB: THREE.Group; kidA: Figure; kidB: Figure; woman: Figure; worker: Figure};
  caveG = new THREE.Group(); hutG = new THREE.Group(); pastG = new THREE.Group(); extG = new THREE.Group();
  lantern: THREE.PointLight; lanternMesh: THREE.Mesh; hutWindow: THREE.Mesh; hutWinLight: THREE.PointLight; bowl: THREE.Group; milk: THREE.Mesh; goldPile: THREE.InstancedMesh; goldMat: THREE.MeshStandardMaterial; pouch: THREE.Group;
  herd: Animal[] = []; elderBlankets: THREE.Mesh[] = []; torches: THREE.Mesh[] = [];
  constructor() {
    const S = this.scene; S.add(this.caveG, this.hutG, this.pastG, this.extG);
    // ---- sky dome (gradient + stars)
    this.skyMat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {top: {value: C('#0a1030')}, hor: {value: C('#2a3a70')}},
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.99995; }',
      fragmentShader: `uniform vec3 top; uniform vec3 hor; varying vec3 vD; void main(){ float h = clamp(vD.y, -0.1, 1.0); vec3 c = mix(hor, top, pow(clamp(h * 1.5 + 0.05, 0.0, 1.0), 0.6)); gl_FragColor = vec4(c, 1.0); }`});
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), this.skyMat); sky.frustumCulled = false; sky.renderOrder = -2; S.add(sky);
    const R = rng(17); const sp: number[] = []; for (let i = 0; i < 700; i++) { const a = R() * 6.283, e = 0.08 + R() * 1.4; const r = 480; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({color: '#fff6e0', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false})); this.stars.frustumCulled = false; this.stars.renderOrder = -1; S.add(this.stars);
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshBasicMaterial({color: '#e8efff', fog: false, transparent: true, opacity: 0.95, depthWrite: false})); this.sunDisc.frustumCulled = false; S.add(this.sunDisc);
    S.fog = new THREE.Fog('#1a2240', 20, 160);
    this.hemi = new THREE.HemisphereLight('#6a7aa8', '#2a2020', 0.3); S.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#9fb4ff', 1.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04; this.sun.shadow.radius = 3;
    const sc = this.sun.shadow.camera; sc.left = -15; sc.right = 15; sc.top = 15; sc.bottom = -15; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix(); S.add(this.sun, this.sun.target);
    this.fill = new THREE.PointLight('#4a5f8a', 0, 20, 1.4); S.add(this.fill);
    // ---- rock tunnel + mountain facade: one ring-lofted mesh (theta 0..PI over the floor line); z<0 inside the cave, z>0 flares into the mountain slope
    const NZ = 90, NT = 56; const pos: number[] = [], col: number[] = [], idx: number[] = []; const zs: number[] = []; for (let i = 0; i <= NZ; i++) { const f = i / NZ; zs.push(f < 0.62 ? -20 + (f / 0.62) * 20 : 0 + Math.pow((f - 0.62) / 0.38, 1.0) * 1); }
    const ringAt = (i: number, th: number) => { const f = i / NZ; let z: number, rx: number, ry: number;
      if (f < 0.62) { z = -20 + (f / 0.62) * 20; const bump = Math.exp(-Math.pow((z + 6.5) / 4.4, 2)); const far = Math.exp(-Math.pow((z + 17) / 3, 2));
        rx = 2.75 + 2.4 * bump + 0.5 * Math.sin(z * 0.37 + 1) - 0.9 * far; ry = 3.45 + 1.7 * bump + 0.3 * Math.sin(z * 0.5) - 1.0 * far; }
      else { const u = (f - 0.62) / 0.38; z = 0.15 + 22 * Math.pow(u, 1.25); rx = 2.75 + 44 * Math.pow(u, 1.5); ry = 3.45 + 30 * Math.pow(u, 1.25); }
      const nx = Math.cos(th), ny = Math.sin(th); let x = nx * rx, y = ny * ry; const w = fbm(x * 0.5 + 3, y * 0.5, z * 0.5) - 0.5, w2 = fbm(x * 1.7, y * 1.7 + 5, z * 1.7) - 0.5;
      const amp = f < 0.62 ? 0.75 : 2.4 * Math.min(1, (f - 0.62) / 0.1); const off = (w * 1.2 + w2 * 0.35) * amp; x += nx * off; y += ny * off * 0.9; if (th < 0.02 || th > Math.PI - 0.02) y = Math.max(y, -0.1);
      return [x, Math.max(y, -0.15), z + (f >= 0.62 ? off * 0.4 : 0)]; };
    for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NT; j++) { const th = (j / NT) * Math.PI; const [x, y, z] = ringAt(i, th); pos.push(x, y, z);
      const f = i / NZ; const strata = 0.5 + 0.5 * Math.sin(y * 2.2 + fbm(x * 0.4, y * 0.4, z * 0.4) * 6); const dark = f < 0.62 ? clamp(0.45 + 0.55 * clamp((z + 18) / 14), 0.45, 1) : 1; const warm = clamp(z / 20) * 0.25;
      const c = C('#8a7a68').lerp(C('#b49a78'), strata * 0.6 + warm).multiplyScalar(0.8 + 0.3 * fbm(x * 0.3, y * 0.3, z * 0.3) * dark); col.push(c.r * dark, c.g * dark, c.b * dark); }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + 1, c2 = a + NT + 1, d = c2 + 1; idx.push(a, b, c2, b, d, c2); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    const rock = new THREE.Mesh(rg, mkMat({color: '#ffffff', vc: true, dab: 0.3, sc: 1.8, rough: 0.96, side: THREE.DoubleSide})); rock.castShadow = true; rock.receiveShadow = true; this.caveG.add(rock);
    // ---- ground (dusty floor inside, rocky scrub outside)
    const gg = new THREE.PlaneGeometry(300, 300, 150, 150); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, 20); const ga = gg.attributes.position as THREE.BufferAttribute; const gc: number[] = [];
    for (let i = 0; i < ga.count; i++) { const x = ga.getX(i), z = ga.getZ(i); const inside = z < 0.5 && Math.abs(x) < 7; const h = (fbm(x * 0.6, 0, z * 0.6) - 0.5) * (inside ? 0.28 : 0.5) + (z > 22 ? -0.04 * (z - 22) : 0); ga.setY(i, h);
      const c = C(inside ? '#7c6b57' : '#a08a66').lerp(C('#6a5a48'), fbm(x * 0.8, 3, z * 0.8)); const shade = inside ? clamp(0.5 + 0.5 * clamp((z + 17) / 14), 0.5, 1) : 1; gc.push(c.r * shade, c.g * shade, c.b * shade); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.computeVertexNormals();
    const ground = new THREE.Mesh(gg, mkMat({color: '#ffffff', vc: true, dab: 0.3, sc: 2.4})); ground.receiveShadow = true; this.caveG.add(ground);
    // stalactites, stalagmites, boulders on the cave floor
    const stoneM = mkMat({color: '#9a8a74', dab: 0.3, sc: 4}); const Rc = rng(5);
    for (let i = 0; i < 34; i++) { const z = -1.5 - Rc() * 16; const th = 0.35 + Rc() * (Math.PI - 0.7); const [x, y] = ringAt(Math.round((0.62 * (z + 20) / 20) * NZ), th); const h = 0.5 + Rc() * 1.5;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.1 + Rc() * 0.16, h, 6), stoneM); c.position.set(x * 0.97, y - h / 2 + 0.1, z); c.rotation.x = Math.PI; c.castShadow = true; this.caveG.add(c); }
    for (let i = 0; i < 16; i++) { const z = -3 - Rc() * 14; const x = (Rc() - 0.5) * 7; const h = 0.3 + Rc() * 0.9; const c = new THREE.Mesh(new THREE.ConeGeometry(0.12 + Rc() * 0.15, h, 6), stoneM); c.position.set(x, h / 2, z); c.castShadow = true; c.receiveShadow = true; this.caveG.add(c); }
    const rockM = mkMat({color: '#8c7e6c', dab: 0.32, sc: 3, rough: 1});
    for (let i = 0; i < 46; i++) { const z = 3 + Rc() * 40 - (i < 20 ? 20 + Rc() * 6 : 0); const x = (Rc() - 0.5) * (i < 20 ? 9 : 40); const s = 0.12 + Rc() * (i < 20 ? 0.35 : 0.9); const r = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), rockM); r.scale.set(1, 0.6 + Rc() * 0.5, 1); r.position.set(x, s * 0.4, z); r.rotation.set(Rc() * 3, Rc() * 3, Rc() * 3); r.castShadow = true; r.receiveShadow = true; this.caveG.add(r); }
    // scrub bushes + dead tree outside
    const bush = mkMat({color: '#5b6a3a', dab: 0.3, sc: 5}); for (let i = 0; i < 28; i++) { const x = (Rc() - 0.5) * 60, z = 6 + Rc() * 40; if (Math.abs(x) < 3 && z < 14) continue; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + Rc() * 0.5, 1), bush); b.scale.y = 0.7; b.position.set(x, 0.3, z); b.castShadow = true; this.caveG.add(b); }
    // ---- the boulder + a jammed wedge rock
    const bgeo = new THREE.IcosahedronGeometry(BOULDER_R, 5); const bp = bgeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(bp, i); const n = v.clone().normalize(); const d = (fbm(n.x * 2.2 + 9, n.y * 2.2, n.z * 2.2) - 0.5) * 0.9 + (fbm(n.x * 6, n.y * 6, n.z * 6) - 0.5) * 0.22; v.addScaledVector(n, d); bp.setXYZ(i, v.x, v.y * 1.02, v.z); }
    bgeo.computeVertexNormals();
    this.boulder = new THREE.Mesh(bgeo, mkMat({color: '#9b8d7b', dab: 0.34, sc: 1.4, rough: 1})); this.boulder.castShadow = true; this.boulder.receiveShadow = true; S.add(this.boulder);
    const jg = new THREE.IcosahedronGeometry(0.9, 3); const jp = jg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < jp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(jp, i); const n = v.clone().normalize(); v.addScaledVector(n, (fbm(n.x * 3, n.y * 3, n.z * 3) - 0.5) * 0.5); jp.setXYZ(i, v.x, v.y, v.z); } jg.computeVertexNormals();
    this.jam = new THREE.Mesh(jg, mkMat({color: '#8d806f', dab: 0.3, sc: 2.5, rough: 1})); this.jam.castShadow = true; this.jam.receiveShadow = true; this.jam.scale.set(1.2, 1, 1); S.add(this.jam);
    // ---- light beam through the gap (additive gradient) + dust motes inside it
    this.beamMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: {col: {value: C('#9fb4ff')}, amt: {value: 0}},
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 col; uniform float amt; varying vec2 vU; void main(){ float a = smoothstep(0.0, 0.18, vU.x) * (1.0 - smoothstep(0.35, 1.0, vU.x)); float e = smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.7, vU.y); gl_FragColor = vec4(col, a * e * amt * 0.34); }`});
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.beamMat); this.beam.frustumCulled = false; S.add(this.beam);
    const nd = 260; this.dustBase = new Float32Array(nd * 3); for (let i = 0; i < nd; i++) { this.dustBase[i * 3] = Rc(); this.dustBase[i * 3 + 1] = Rc(); this.dustBase[i * 3 + 2] = Rc(); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nd * 3), 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({color: '#fff2d8', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); this.dust.frustumCulled = false; S.add(this.dust);
    // ---- men (the same three appear in the cave and in their memories)
    const mk = (kind: Look['kind'], robe: string, cloth: string, skin: string, seed: number, scale = 1) => { const f = new Figure({kind, robe, cloth, skin, seed, wide: 1, scale}); f.g.traverse((o) => { o.castShadow = true; }); S.add(f.g); return f; };
    this.men = [mk('kufiya', '#cdb68a', '#2f4f9a', '#8a5a3c', 11), mk('turban', '#8f9a7a', '#a8322e', '#9c6a48', 12, 1.03), mk('wrap', '#d9c9a4', '#e9a31f', '#7a4e34', 13, 0.98)];
    this.extra = {elderA: new THREE.Group(), elderB: new THREE.Group(), kidA: mk('cap', '#e0d2b2', '#c0632c', '#8a5a3c', 21, 0.5), kidB: mk('cap', '#d8c0a0', '#3c7a6a', '#9c6a48', 22, 0.46),
      woman: mk('veil', '#7a4a6a', '#3a2438', '#a87a56', 31), worker: mk('turban', '#b8a27a', '#6a7a3a', '#6e4630', 41)};
    // ---- HUT set
    const H = this.hutG; H.position.set(...HUT); const wood = mkMat({color: '#6a4a30', dab: 0.3, sc: 6}); const clay = mkMat({color: '#c8a880', dab: 0.28, sc: 2.5, side: THREE.DoubleSide});
    const box = (g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; g.add(b); return b; };
    box(H, 9, 0.2, 9, 0, -0.1, 0, mkMat({color: '#a8805a', dab: 0.3, sc: 3})); box(H, 9, 3.6, 0.3, 0, 1.8, -4.4, clay); box(H, 0.3, 3.6, 9, -4.4, 1.8, 0, clay); box(H, 0.3, 3.6, 9, 4.4, 1.8, 0, clay);
    for (let i = 0; i < 5; i++) box(H, 9, 0.18, 0.2, 0, 3.55, -3.6 + i * 1.8, wood);
    const rug = mkMat({color: '#8a3a30', dab: 0.25, sc: 8}); box(H, 3.4, 0.04, 3.0, -0.2, 0.02, 0.4, rug, false);
    this.hutWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), new THREE.MeshBasicMaterial({color: '#1c2850', fog: false})); this.hutWindow.position.set(0, 2.1, -4.22); H.add(this.hutWindow);
    box(H, 1.8, 0.12, 0.14, 0, 2.98, -4.2, wood); box(H, 1.8, 0.12, 0.14, 0, 1.22, -4.2, wood); box(H, 0.12, 1.9, 0.14, -0.84, 2.1, -4.2, wood); box(H, 0.12, 1.9, 0.14, 0.84, 2.1, -4.2, wood); box(H, 0.08, 1.9, 0.1, 0, 2.1, -4.18, wood);
    this.hutWinLight = new THREE.PointLight('#8fa8ff', 0, 12, 1.5); this.hutWinLight.position.set(0, 2.2, -3.2); H.add(this.hutWinLight);
    const tbl = new THREE.Group(); tbl.position.set(2.6, 0, -1.4); H.add(tbl); box(tbl, 1.2, 0.08, 0.8, 0, 0.72, 0, wood); [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].forEach(([x, z]) => box(tbl, 0.08, 0.72, 0.08, x, 0.36, z, wood));
    this.lanternMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({color: '#ffd68a', fog: false})); this.lanternMesh.position.set(-0.3, 0.9, 0); tbl.add(this.lanternMesh);
    const lbase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 8), mkMat({color: '#4a3a2a', metal: 0.5})); lbase.position.set(-0.3, 0.8, 0); tbl.add(lbase);
    this.lantern = new THREE.PointLight('#ffb560', 0, 14, 1.3); this.lantern.position.set(2.3, 1.7, -1.3); this.lantern.castShadow = true; this.lantern.shadow.mapSize.set(512, 512); this.lantern.shadow.bias = -0.002; H.add(this.lantern);
    const goldM = new THREE.MeshStandardMaterial({color: '#ffd062', metalness: 0.85, roughness: 0.28, emissive: '#7a4a00', emissiveIntensity: 0.6}); this.goldMat = goldM;
    this.goldPile = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 14), goldM, 70); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); const Rg = rng(8);
    for (let i = 0; i < 70; i++) { const a = Rg() * 6.28, r = Math.sqrt(Rg()) * 0.3; const hgt = 0.77 + (1 - r / 0.3) * 0.12 * Rg() + Math.floor(i / 25) * 0.02; m4.compose(new THREE.Vector3(Math.cos(a) * r, hgt, Math.sin(a) * r * 0.7), q.setFromEuler(e.set((Rg() - 0.5) * 0.7, Rg() * 6, (Rg() - 0.5) * 0.7)), new THREE.Vector3(1, 1, 1)); this.goldPile.setMatrixAt(i, m4); }
    this.goldPile.castShadow = true; tbl.add(this.goldPile);
    // elders asleep on mats (blanket lumps with breathing) + a bowl of milk
    const blanketM = [mkMat({color: '#6a7a9a', dab: 0.3, sc: 7}), mkMat({color: '#9a6a5a', dab: 0.3, sc: 7})];
    [[this.extra.elderA, -2.6, -1.8, blanketM[0]], [this.extra.elderB, -2.6, 0.4, blanketM[1]]].forEach(([g, x, z, bm]: any) => { g.position.set(x, 0, z); g.rotation.y = 0.12; H.add(g);
      const mat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.9), mkMat({color: '#c7b48e', dab: 0.2, sc: 6})); mat.position.set(0, 0.03, 0); mat.receiveShadow = true; g.add(mat);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.0, 6, 14), bm); body.rotation.z = Math.PI / 2; body.position.set(0.1, 0.3, 0); body.scale.set(1, 1, 0.95); body.castShadow = true; g.add(body); this.elderBlankets.push(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mkMat({color: '#a87a56', dab: 0.1})); head.position.set(-0.85, 0.28, 0); head.castShadow = true; g.add(head);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 10, 0, 6.28, 0, 1.5), mkMat({color: '#efe8d8', dab: 0.15})); cap.position.set(-0.85, 0.3, 0); g.add(cap); });
    this.bowl = new THREE.Group(); const bowlM = mkMat({color: '#a8744a', dab: 0.15, sc: 10}); const bw = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.11, 0.03], [0.16, 0.1], [0.17, 0.115], [0.155, 0.115], [0.1, 0.05], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 18), new THREE.MeshStandardMaterial({color: '#a8744a', roughness: 0.7, side: THREE.DoubleSide})); bw.castShadow = true; this.bowl.add(bw);
    this.milk = new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), new THREE.MeshStandardMaterial({color: '#fffaf0', roughness: 0.2, emissive: '#fff0d0', emissiveIntensity: 0.25})); this.milk.rotation.x = -Math.PI / 2; this.milk.position.y = 0.092; this.bowl.add(this.milk); S.add(this.bowl); void bowlM;
    // ---- PASTURE set
    const P = this.pastG; P.position.set(...PAST);
    const pg = new THREE.PlaneGeometry(200, 200, 260, 260); pg.rotateX(-Math.PI / 2); const pa = pg.attributes.position as THREE.BufferAttribute; const pc: number[] = [];
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); const far = clamp((Math.hypot(x, z + 20) - 24) / 40); const h = (fbm(x * 0.05, 1, z * 0.05) - 0.45) * 5 * far + (fbm(x * 0.9, 0, z * 0.9) - 0.5) * 0.12; pa.setY(i, h);
      const c = C('#8a8a46').lerp(C('#b9a468'), fbm(x * 0.12, 4, z * 0.12)).lerp(C('#6a7a3c'), far * 0.5); pc.push(c.r, c.g, c.b); }
    pg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); pg.computeVertexNormals();
    const pground = new THREE.Mesh(pg, mkMat({color: '#ffffff', vc: true, dab: 0.3, sc: 2.2})); pground.receiveShadow = true; P.add(pground);
    const leaf = mkMat({color: '#5f7a3a', dab: 0.3, sc: 3}); const bark = mkMat({color: '#5f4a3a', dab: 0.3, sc: 6});
    for (let i = 0; i < 7; i++) { const t = new THREE.Group(); const a = i * 0.9 + 0.4, r = 22 + (i % 3) * 8; t.position.set(Math.cos(a) * r * 1.2, 0, -10 - Math.abs(Math.sin(a)) * r); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 3, 7), bark); tr.position.y = 1.5; tr.castShadow = true; t.add(tr);
      for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), leaf); l.position.set(Math.cos(k * 1.6) * 1.2, 3.6 + (k % 2) * 0.6, Math.sin(k * 1.6) * 1.2); l.scale.y = 0.75; l.castShadow = true; t.add(l); } P.add(t); }
    for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + Rc() * 0.7, 1), rockM); r.position.set((Rc() - 0.5) * 50, 0.2, -5 - Rc() * 40); r.scale.y = 0.6; r.castShadow = true; P.add(r); }
    // the pouch of coins left on a flat rock
    this.pouch = new THREE.Group(); const flat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.35, 9), rockM); flat.position.y = 0.17; flat.castShadow = true; flat.receiveShadow = true; this.pouch.add(flat);
    const pb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mkMat({color: '#7a4a2a', dab: 0.2, sc: 9})); pb.scale.y = 0.8; pb.position.set(0, 0.5, 0); pb.castShadow = true; this.pouch.add(pb);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14), goldM); c.position.set(0.22 + i * 0.07, 0.36 + (i % 2) * 0.012, 0.1 - i * 0.05); c.rotation.set(0.1 * i, i, 0.1); c.castShadow = true; this.pouch.add(c); }
    this.pouch.position.set(0, 0, 0); P.add(this.pouch);
    // herd (sheep / cows / camels)
    for (let i = 0; i < 26; i++) { const k = i < 12 ? 'sheep' : i < 19 ? 'cow' : 'camel'; const a = new Animal(k as any, i); a.g.traverse((o) => { o.castShadow = true; }); P.add(a.g); this.herd.push(a); }
  }
  light(L: Light, t: number) {
    const dir = new THREE.Vector3(...L.sunDir).normalize(); const tg = new THREE.Vector3(...(L.tgt ?? [0, 1, -3]));
    this.sun.color.set(L.sunC); this.sun.intensity = L.sunI; this.sun.target.position.copy(tg); this.sun.position.copy(tg.clone().addScaledVector(dir, 70));
    this.hemi.color.set(L.hemS); this.hemi.groundColor.set(L.hemG); this.hemi.intensity = L.hemI;
    (this.scene.fog as THREE.Fog).color.set(L.fog); (this.scene.fog as THREE.Fog).near = L.fogNear; (this.scene.fog as THREE.Fog).far = L.fogFar;
    this.skyMat.uniforms.top.value.set(L.top); this.skyMat.uniforms.hor.value.set(L.hor); (this.stars.material as THREE.PointsMaterial).opacity = L.stars;
    this.sunDisc.position.copy(dir.clone().multiplyScalar(440)); this.sunDisc.lookAt(0, 0, 0); (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(L.sunC).lerp(C('#ffffff'), 0.55); (this.sunDisc.material as THREE.MeshBasicMaterial).opacity = L.sunI > 0.05 ? 0.95 : 0;
    this.fill.intensity = L.fillI ?? 0; this.fill.color.set(L.fillC ?? '#4a5f8a'); if (L.fillP) this.fill.position.set(...L.fillP);
    void t;
  }
  updateBeam(gap: number, L: Light, t: number, on: boolean) {
    const dir = new THREE.Vector3(...L.sunDir).normalize(); const amt = on ? clamp(gap / 0.7) * clamp(L.sunI / 1.4, 0, 2) : 0;
    this.beamMat.uniforms.amt.value = amt; this.beamMat.uniforms.col.value.set(L.sunC); this.beam.visible = amt > 0.01;
    // plane through the gap along -dir (into the cave); width = gap-ish, long
    const into = dir.clone().multiplyScalar(-1); const start = new THREE.Vector3(-2.7 + gap * 0.5 + 0.2, 1.7, 0.3); const len = 11;
    this.beam.position.copy(start.clone().addScaledVector(into, len / 2)); this.beam.scale.set(len, 3.6, 1);
    const ex = into.clone().normalize(); const up = new THREE.Vector3(0, 1, 0); const zax = ex.clone().cross(up).normalize(); const yax = zax.clone().cross(ex).normalize();
    this.beam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, yax, zax));
    // dust motes inside the beam volume
    const pa = this.dust.geometry.attributes.position as THREE.BufferAttribute; const n = pa.count; const wid = Math.max(0.2, gap * 0.9);
    for (let i = 0; i < n; i++) { const a = this.dustBase[i * 3], b = this.dustBase[i * 3 + 1], c = this.dustBase[i * 3 + 2]; const s = a * len; const p = start.clone().addScaledVector(into, s);
      p.x += (c - 0.5) * wid + Math.sin(t * 0.5 + i) * 0.12; p.y += (b - 0.5) * 3.0 + Math.sin(t * 0.37 + i * 2) * 0.1 - 0.2 + (t * 0.05 * (i % 3)) % 0.3; p.z += Math.cos(t * 0.4 + i * 1.3) * 0.12; pa.setXYZ(i, p.x, p.y, p.z); }
    pa.needsUpdate = true; (this.dust.material as THREE.PointsMaterial).opacity = amt * 0.8; this.dust.visible = amt > 0.02;
  }
}
export {hash};
