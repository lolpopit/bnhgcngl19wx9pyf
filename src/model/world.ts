// Qarun maquette (S4 style): a matte-white plaster model of a town with Qarun's palace on a round "plug" of ground that can sink
// into a pit. Everything is plaster; colour exists only as projected light (mat.ts) plus the gold.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mkMat, contactMat, U} from './mat';
import {Figure} from './rig';
import {rng} from './util';

export const PALC: [number, number, number] = [0, 0, -4.6];   // palace platform centre
export const PLAT_R = 3.9, HOLE_R = 3.4;
export const PLAZA: [number, number, number] = [0, 0, 3.6];
const rbox = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
export class World {
  scene = new THREE.Scene(); plaster = mkMat(); plasterD = mkMat({side: THREE.DoubleSide}); ground = mkMat({rough: 0.95});
  key: THREE.DirectionalLight; rim: THREE.DirectionalLight; hemi: THREE.HemisphereLight; goldL: THREE.PointLight; lanternL: THREE.PointLight;
  Q: Figure; W: Figure; carriers: Figure[] = []; crowd: Figure[] = []; crowdP: {x: number; z: number; ry: number; seed: number}[] = [];
  plat = new THREE.Group(); palms: THREE.Group[] = []; goldMat: THREE.MeshStandardMaterial; hoard: THREE.InstancedMesh; chests: THREE.Group[] = []; lids: THREE.Mesh[] = [];
  keyring = new THREE.Group(); pole = new THREE.Group(); keys: THREE.Group[] = []; cracks: THREE.Mesh[] = []; dust: THREE.InstancedMesh; coins: THREE.InstancedMesh; carpet: THREE.Mesh;
  pitWall: THREE.Mesh; lip: THREE.Group = new THREE.Group(); ringKey = new THREE.Group();
  constructor() {
    const S = this.scene; S.background = new THREE.Color('#06070a'); S.fog = new THREE.FogExp2('#06070a', 0.012);
    this.hemi = new THREE.HemisphereLight('#d9dde6', '#1a1b20', 0.35); S.add(this.hemi);
    this.key = new THREE.DirectionalLight('#fff6ea', 1.6); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02; this.key.shadow.radius = 4;
    this.key.position.set(7.5, 15, 10); this.key.target.position.set(0, 0, -2); const sc = this.key.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 60; sc.updateProjectionMatrix();
    S.add(this.key); S.add(this.key.target);
    this.rim = new THREE.DirectionalLight('#cfe0ff', 1.2); this.rim.position.set(-7, 8, -16); this.rim.target.position.set(0, 0.5, 0); S.add(this.rim); S.add(this.rim.target);
    this.goldL = new THREE.PointLight('#ffb347', 0, 9, 1.5); S.add(this.goldL);
    this.lanternL = new THREE.PointLight('#ffc27a', 0, 9, 1.4); S.add(this.lanternL);
    this.goldMat = new THREE.MeshStandardMaterial({color: '#ffcf5a', metalness: 0.65, roughness: 0.32, emissive: new THREE.Color('#ff9f1c'), emissiveIntensity: 0.9});
    // plinth
    const plinth = new THREE.Mesh(rbox(31, 3, 30, 0.12), new THREE.MeshStandardMaterial({color: '#141519', roughness: 0.42, metalness: 0.1})); plinth.position.set(-0.5, -1.6, -1.8); plinth.receiveShadow = true; S.add(plinth);
    // ground plate with a circular hole where the platform sits
    const plateG = new THREE.PlaneGeometry(30, 29, 150, 145); plateG.rotateX(-Math.PI / 2);
    const pa = plateG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i) - 1.8;
      const back = Math.max(0, -z - 13) * 0.35, edge = Math.max(0, Math.abs(x) - 11.5) * 0.25; const bump = 0.04 * Math.sin(x * 0.9) * Math.sin(z * 0.7);
      pa.setY(i, back + edge + bump); pa.setZ(i, z); }
    const idx = plateG.index!.array; const keep: number[] = [];
    for (let i = 0; i < idx.length; i += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += pa.getX(idx[i + k]); cz += pa.getZ(idx[i + k]); } cx /= 3; cz /= 3;
      if (Math.hypot(cx - PALC[0], cz - PALC[2]) > HOLE_R) keep.push(idx[i], idx[i + 1], idx[i + 2]); }
    plateG.setIndex(keep); plateG.computeVertexNormals();
    const plate = new THREE.Mesh(plateG, this.ground); plate.receiveShadow = true; S.add(plate);
    // the pit (visible once the platform sinks)
    const pw = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R, HOLE_R - 0.5, 8, 48, 1, true), new THREE.MeshStandardMaterial({color: '#0b0b0e', roughness: 1, side: THREE.BackSide})); pw.position.set(PALC[0], -4, PALC[2]); S.add(pw); this.pitWall = pw;
    const pf = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R, 32), new THREE.MeshBasicMaterial({color: '#020203'})); pf.rotation.x = -Math.PI / 2; pf.position.set(PALC[0], -7.9, PALC[2]); S.add(pf);
    // rim stones (hide the jagged cut)
    this.lip.position.set(PALC[0], 0, PALC[2]); S.add(this.lip);
    const R0 = rng(5); for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; const st = new THREE.Mesh(rbox(0.62, 0.3, 0.5, 0.1), this.plaster); st.position.set(Math.cos(a) * 3.62, 0.12 + R0() * 0.05, Math.sin(a) * 3.62); st.rotation.y = -a + Math.PI / 2 + (R0() - 0.5) * 0.2; st.scale.set(1, 0.8 + R0() * 0.5, 0.9 + R0() * 0.3); st.castShadow = st.receiveShadow = true; this.lip.add(st); }
    // platform (a plug of ground carrying the palace, the gold and the chests)
    this.plat.position.set(PALC[0], 0, PALC[2]); S.add(this.plat);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(PLAT_R - 0.15, PLAT_R - 0.35, 2.6, 48), this.ground); pl.position.y = -1.3; pl.receiveShadow = true; pl.castShadow = true; this.plat.add(pl);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(PLAT_R - 0.15, PLAT_R - 0.15, 0.04, 48), this.ground); top.position.y = -0.02; top.receiveShadow = true; this.plat.add(top);
    // palace
    const P = (m: THREE.Object3D) => { this.plat.add(m); return m; };
    const body = new THREE.Mesh(rbox(4.6, 3.0, 2.6, 0.14), this.plaster); body.position.set(0, 1.5, -0.7); body.castShadow = body.receiveShadow = true; P(body);
    const cornice = new THREE.Mesh(rbox(4.9, 0.2, 2.9, 0.08), this.plaster); cornice.position.set(0, 3.05, -0.7); cornice.castShadow = true; P(cornice);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), this.plaster); dome.position.set(0, 3.15, -0.7); dome.castShadow = true; P(dome);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 14), this.plaster); finial.position.set(0, 4.65, -0.7); finial.castShadow = true; P(finial);
    for (const s of [-1, 1]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 4.0, 24), this.plaster); tw.position.set(s * 2.75, 2.0, -0.7); tw.castShadow = true; P(tw);
      const td = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), this.plaster); td.position.set(s * 2.75, 4.0, -0.7); td.castShadow = true; P(td);
      for (let k = 0; k < 4; k++) { const wn = new THREE.Mesh(rbox(0.22, 0.4, 0.14, 0.04), new THREE.MeshStandardMaterial({color: '#25262b', roughness: 1})); wn.position.set(s * 2.75, 1.0 + k * 0.7, -0.7 + 0.5); P(wn); } }
    const door = new THREE.Mesh(rbox(1.1, 2.0, 0.2, 0.06), new THREE.MeshStandardMaterial({color: '#1d1e22', roughness: 1})); door.position.set(0, 1.0, 0.62); P(door);
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(rbox(2.4 - k * 0.2, 0.16, 0.5, 0.05), this.plaster); st.position.set(0, 0.08 + k * 0.16, 0.9 + (2 - k) * 0.5); st.castShadow = st.receiveShadow = true; P(st); }
    for (let k = 0; k < 5; k++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.6, 18), this.plaster); col.position.set(-1.9 + k * 0.95, 1.3, 0.9); col.castShadow = true; P(col); }
    const win = new THREE.Mesh(rbox(0.5, 0.7, 0.14, 0.05), new THREE.MeshStandardMaterial({color: '#25262b', roughness: 1})); [-1.5, 1.5].forEach((x) => { const w2 = win.clone(); w2.position.set(x, 1.9, 0.62); P(w2); });
    // the hoard: heaps of coins on both sides + before the steps (instanced)
    const hoardN = 520; this.hoard = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14), this.goldMat, hoardN); const mt = new THREE.Matrix4(); const R1 = rng(21);
    const mounds: [number, number, number, number][] = [[-2.2, 1.9, 1.0, 0.7], [2.2, 1.9, 1.0, 0.7], [-1.0, 2.9, 0.8, 0.45], [1.1, 3.0, 0.8, 0.5], [0, 2.6, 0.7, 0.3], [-2.9, 0.2, 0.7, 0.45], [2.9, 0.4, 0.7, 0.45]];
    for (let i = 0; i < hoardN; i++) { const m = mounds[i % mounds.length]; const a = R1() * 6.28, r = Math.sqrt(R1()) * m[2]; const h = m[3] * (1 - (r / m[2]) ** 2) + R1() * 0.06;
      mt.makeRotationFromEuler(new THREE.Euler((R1() - 0.5) * 0.8, R1() * 6, (R1() - 0.5) * 0.8)); mt.setPosition(m[0] + Math.cos(a) * r, h + 0.03, m[1] + Math.sin(a) * r * 0.8); this.hoard.setMatrixAt(i, mt); }
    this.hoard.castShadow = true; this.plat.add(this.hoard);
    // chests with open lids and gold domes
    [[-1.4, 2.7, 0.3], [1.5, 2.7, -0.3], [-3.0, 1.0, 1.2], [3.0, 1.2, -1.2]].forEach(([x, z, ry], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry as number;
      const b = new THREE.Mesh(rbox(0.9, 0.48, 0.6, 0.06), this.plaster); b.position.y = 0.24; b.castShadow = b.receiveShadow = true; g.add(b);
      const gd = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.goldMat); gd.position.y = 0.46; gd.scale.set(1, 0.55, 0.7); g.add(gd);
      const lid = new THREE.Mesh(rbox(0.92, 0.1, 0.62, 0.05), this.plaster); lid.position.set(0, 0.5, -0.3); lid.castShadow = true; const lg = new THREE.Group(); lg.position.set(0, 0.48, -0.3); lid.position.set(0, 0, 0.3); lg.add(lid); lg.rotation.x = -0.2; g.add(lg); this.lids.push(lg as any); this.chests.push(g); this.plat.add(g); });
    // carpet from the door
    this.carpet = new THREE.Mesh(rbox(1.3, 0.04, 5.0, 0.02), this.plaster); this.carpet.position.set(PALC[0], 0.025, PALC[2] + 4.6); this.carpet.receiveShadow = true; this.carpet.visible = false; S.add(this.carpet);
    // town massing (seeded), kept clear of the palace and the plaza
    const house = (p: [number, number, number], w: number, h: number, d: number, dm: boolean, ry = 0, door = true) => {
      const g = new THREE.Group(); g.position.set(p[0], 0, p[2]); g.rotation.y = ry;
      const b = new THREE.Mesh(rbox(w, h, d, 0.12), this.plaster); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
      const par = new THREE.Mesh(rbox(w + 0.12, 0.16, d + 0.12, 0.06), this.plaster); par.position.y = h + 0.02; par.castShadow = true; g.add(par);
      if (dm) { const dd = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), this.plaster); dd.position.y = h + 0.08; dd.castShadow = true; g.add(dd); }
      if (door) { const dr = new THREE.Mesh(rbox(0.9, 1.7, 0.2, 0.06), new THREE.MeshStandardMaterial({color: '#1d1e22', roughness: 1})); dr.position.set(0, 0.85, d / 2 - 0.05); g.add(dr); }
      const wn = new THREE.Mesh(rbox(0.45, 0.5, 0.12, 0.04), new THREE.MeshStandardMaterial({color: '#2a2b30', roughness: 1})); wn.position.set(w * 0.3, h * 0.66, d / 2 - 0.03); g.add(wn);
      S.add(g); return g; };
    const R2 = rng(42); for (let i = 0; i < 30; i++) { const x = -13 + R2() * 26, z = -15 + R2() * 6.0; if (Math.abs(x) < 6.2 && z > -14.5 && z < -8.8) continue; const w = 1.6 + R2() * 2.2, h = 1.6 + R2() * 2.6, d = 1.6 + R2() * 2; house([x, 0, z], w, h, d, R2() < 0.3, (R2() - 0.5) * 0.3, R2() < 0.5); }
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1; const x = side * (7.5 + R2() * 4.2), z = -8 + R2() * 17.5; house([x, 0, z], 1.5 + R2() * 1.5, 1.4 + R2() * 1.8, 1.5 + R2() * 1.6, R2() < 0.25, R2() * 0.5, false); }
    for (let i = 0; i < 6; i++) { const x = -10 + i * 4 + (R2() - 0.5) * 1.5, z = 8.6 + R2() * 2.4; house([x, 0, z], 1.6 + R2() * 1.4, 1.3 + R2() * 1.4, 1.6 + R2(), R2() < 0.3, (R2() - 0.5) * 0.3, true); }
    const palm = (x: number, z: number, h: number, s: number) => { const g = new THREE.Group(); g.position.set(x, 0, z);
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new THREE.Vector3(Math.sin(k * 1.4) * 0.5 * s, k * h, 0)); }
      const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.1, 10), this.plaster); tr.castShadow = true; g.add(tr);
      const tp = new THREE.Group(); tp.position.copy(pts[8]); g.add(tp); g.userData.top = tp;
      for (let i = 0; i < 8; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), this.plaster); lf.scale.set(0.16, 0.035, 0.95); lf.position.set(Math.sin(i / 8 * Math.PI * 2) * 0.7, -0.18, Math.cos(i / 8 * Math.PI * 2) * 0.7); lf.rotation.set(0.45, i / 8 * Math.PI * 2, 0, 'YXZ'); lf.castShadow = true; tp.add(lf); }
      S.add(g); this.palms.push(g); };
    palm(-6.2, 1.2, 3.6, 1); palm(6.4, 0.6, 3.1, -1); palm(-9.8, -1.2, 4.2, 1); palm(10.2, 2.4, 3.8, -1); palm(-6.8, -6.2, 4.4, 1); palm(7.0, -5.6, 3.4, -1); palm(-6.0, 9.6, 4.0, 1); palm(5.5, 9.8, 3.6, -1);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.7, 32, 1, true), this.plasterD); well.position.set(-4.4, 0.35, 5.6); well.castShadow = true; S.add(well);
    // cracks (thin dark wedges that lengthen before the plug sinks)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.12; const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1), new THREE.MeshBasicMaterial({color: '#050506'})); c.position.set(PALC[0] + Math.cos(a) * 4.5, 0.04, PALC[2] + Math.sin(a) * 4.5); c.rotation.y = -a + Math.PI / 2; (c as any).userData.a = a; S.add(c); this.cracks.push(c); c.visible = false; }
    // dust + falling coins
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({color: '#d8d2c6', transparent: true, opacity: 0.3, depthWrite: false}), 60); this.dust.count = 0; this.dust.frustumCulled = false; S.add(this.dust);
    this.coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.016, 14), this.goldMat, 120); this.coins.count = 0; this.coins.frustumCulled = false; S.add(this.coins);
    // the key ring on a carrying frame: two poles, a cross bar, a rope, a great ring with seven keys
    const mk = (g: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => { const m = new THREE.Mesh(g, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = true; return m; };
    for (const s of [-1, 1]) this.pole.add(mk(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 12), this.plaster, [s * 0.6, 0, 0], [Math.PI / 2, 0, 0]));
    this.pole.add(mk(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 10), this.plaster, [0, 0, 0], [0, 0, Math.PI / 2]));
    this.pole.add(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), this.plaster, [0, -0.25, 0]));
    const ironM = new THREE.MeshStandardMaterial({color: '#d9c27a', metalness: 0.7, roughness: 0.35, emissive: new THREE.Color('#ff9f1c'), emissiveIntensity: 0.45});
    this.ringKey.position.set(0, -0.78, 0); this.pole.add(this.ringKey);
    this.ringKey.add(mk(new THREE.TorusGeometry(0.46, 0.045, 10, 36), ironM, [0, 0, 0], [0, 0, 0]));
    for (let i = 0; i < 9; i++) { const k = new THREE.Group(); const a = Math.PI * 0.18 + (i / 8) * Math.PI * 1.64; k.position.set(Math.cos(a - Math.PI / 2) * 0.46, Math.sin(a - Math.PI / 2) * 0.46, 0); k.rotation.z = a - Math.PI / 2 + Math.PI;
      k.add(mk(new THREE.BoxGeometry(0.07, 0.62, 0.05), ironM, [0, -0.31, 0])); k.add(mk(new THREE.TorusGeometry(0.1, 0.03, 8, 16), ironM, [0, 0, 0])); k.add(mk(new THREE.BoxGeometry(0.16, 0.06, 0.05), ironM, [0.06, -0.55, 0])); k.add(mk(new THREE.BoxGeometry(0.12, 0.05, 0.05), ironM, [0.05, -0.46, 0]));
      this.ringKey.add(k); this.keys.push(k); }
    this.pole.visible = true; S.add(this.pole);
    // characters
    this.Q = new Figure({kind: 'turban', scale: 1.08, wide: 1.2, tint: new THREE.Color('#ffb340'), tintAmt: 0.4, seed: 3, stoop: 0.0, hemUp: 0});
    this.W = new Figure({kind: 'kufiya', scale: 1, wide: 0.95, tint: new THREE.Color('#2fb6ff'), tintAmt: 0.34, seed: 7});
    S.add(this.Q.g); S.add(this.W.g);
    const kk: ('cap' | 'wrap' | 'turban' | 'kufiya')[] = ['cap', 'wrap', 'kufiya', 'turban'];
    for (let i = 0; i < 4; i++) { const f = new Figure({kind: kk[i], scale: 1.04, wide: 1.18, seed: 40 + i, stoop: 0.3, tint: new THREE.Color('#ff9a3c'), tintAmt: 0.15}); this.carriers.push(f); S.add(f.g); }
    const R4 = rng(99); const kinds: ('kufiya' | 'turban' | 'veil' | 'cap' | 'wrap')[] = ['wrap', 'veil', 'cap', 'turban', 'kufiya'];
    const pts: {x: number; z: number}[] = [];
    for (let tries = 0; pts.length < 10 && tries < 600; tries++) { const x = PLAZA[0] + (R4() - 0.5) * 8.0, z = PLAZA[2] + (R4() - 0.5) * 3.4; if (pts.every((p) => Math.hypot(p.x - x, p.z - z) > 0.95) && Math.hypot(x, z - 1.2) > 1.3) pts.push({x, z}); }
    pts.forEach((p, i) => { const f = new Figure({kind: kinds[i % 5], scale: 0.84 + R4() * 0.2, wide: 0.88 + R4() * 0.34, seed: 20 + i, stoop: R4() * 0.8, hemUp: R4() * 0.05, tint: new THREE.Color('#ff7a4a'), tintAmt: 0}); this.crowd.push(f); S.add(f.g);
      this.crowdP.push({x: p.x, z: p.z, ry: Math.atan2(PALC[0] - p.x, PALC[2] + 3 - p.z) + (R4() - 0.5) * 0.7, seed: i}); });
  }
}
export {U};
