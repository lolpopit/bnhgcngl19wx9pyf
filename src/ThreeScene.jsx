import * as THREE from 'three';
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame, useVideoConfig, staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useLoader, useThree, useFrame} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';

// Silhouette Shadow Theatre — video 08 "The Bedouin in the Mosque".
// All figures are BLACK paper-cut silhouettes (#14100C) on a warm glowing
// amber screen (#F2C063 -> ochre #C98A3B), lamp-light, paper-torn edges.
// SET (user decision 2026-12-06): the set is the Meshy text-to-image style
// reference (Nano Banana 2) used as a flat shadow-screen backdrop — the
// arches, mihrab and lamps in the image ARE the set; the puppets play in
// front of it. (The text-to-3d mosque was a solid block; the image-to-3d
// backdrop was a 1.9-deep volume — both unusable as an interior. The flat
// image plane is the working set.)
// VFX (user decision 2026-12-06): Meshy has NO text-to-video endpoint on
// api.meshy.ai (probed 2026-12-06, 404 NoMatchingRoute) — the warm lamp
// glow overlay is procedural Remotion (flickering radial pool, see
// lampGlowMat) — the one effect overlay of this video.
// Meshy models are generated normally, then rendered as flat black
// silhouettes in code (silhouette() replaces every material) — the puppet
// look is deterministic, not dependent on Meshy textures.
// The Prophet is NEVER depicted (S5/S6 = empty light shaft + the
// companions' reaction only). The act in S3 is implied off-screen only.

export const SCENES = [
	{dur: 202, voice: 'voice/scene-01.mp3', voiceDur: 6.72, text: "A stranger walked into the mosque and did the unthinkable. Everyone lunged at him — except one man.", accent: ['unthinkable.', 'man.']},
	{dur: 298, voice: 'voice/scene-02.mp3', voiceDur: 9.92, text: "It was the mosque of the Prophet in Madinah. A Bedouin from the desert walked in — a man who had never learned the ways of the city — and stood up in a corner of the mosque.", accent: ['Madinah.', 'city']},
	{dur: 194, voice: 'voice/scene-03.mp3', voiceDur: 6.48, text: "And then, in front of everyone, he did the unthinkable — right there, in the corner of the mosque.", accent: ['unthinkable']},
	{dur: 218, voice: 'voice/scene-04.mp3', voiceDur: 7.28, text: "The people rushed at him in outrage. \"Stop him!\" they cried, hands reaching out to grab him —", accent: ['outrage.']},
	{dur: 334, voice: 'voice/scene-05.mp3', voiceDur: 11.12, text: "But the Prophet raised his hand. \"Leave him,\" he said. \"Do not interrupt him. Let him finish.\" And so they stood back — and let the stranger finish in peace.", accent: ['Leave', 'peace.']},
	{dur: 307, voice: 'voice/scene-06.mp3', voiceDur: 10.24, text: "Then the Prophet called the man to him, gently, and explained: this mosque is a place for the remembrance of Allah, and prayer, and the reading of the Qur'an.", accent: ['remembrance', "Qur'an."]},
	{dur: 295, voice: 'voice/scene-07.mp3', voiceDur: 9.84, text: "Then he had a bucket of water poured over the place. And he turned to his companions and said: \"You have been sent to make things easy — and not to make them difficult.\"", accent: ['easy', 'difficult.']},
	{dur: 90, voice: null, voiceDur: 0, text: "Sahih al-Bukhari 220", accent: []},
];
export const TOTAL = SCENES.reduce((a, s) => a + s.dur, 0);
const STARTS = SCENES.reduce((acc, s, i) => { acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].dur); return acc; }, []);
const sceneOf = (frame) => {
	for (let i = SCENES.length - 1; i >= 0; i--) if (frame >= STARTS[i]) return i;
	return 0;
};
const lerp = (a, b, t) => a + (b - a) * t;
const GROUND_Y = -1.6; // puppets stand on the backdrop's painted floor
const clamp01 = (x) => Math.max(0, Math.min(1, x));

const SILHOUETTE = '#14100C';

// Replace every material with a flat black silhouette material.
// (MeshBasicMaterial is unlit: the figure stays pure black against the
// glowing screen whatever the "lamp" does — exactly a shadow puppet.)
// transparent + renderOrder 5: the puppets draw AFTER the halo sprites and
// the lamp-glow plane (transparent pass, renderOrder 0), so no additive
// glow ever washes a puppet grey — a figure standing behind another
// figure's halo stays crisp black (QC 2026-12-06). Opacity stays 1.
function silhouette(gltf) {
	gltf.scene.traverse((obj) => {
		if (!obj.isMesh) return;
		obj.castShadow = false;
		obj.receiveShadow = false;
		obj.material = new THREE.MeshBasicMaterial({color: SILHOUETTE, side: THREE.DoubleSide});
		obj.material.transparent = true;
		obj.renderOrder = 5;
	});
}

// Synchronous normalize transform: uniform scale so the longest extent
// (or height for characters) hits `target`, floor at y=0, centered on x/z.
function normTransform(gltf, target, byHeight) {
	const box = new THREE.Box3().setFromObject(gltf.scene);
	const size = new THREE.Vector3();
	box.getSize(size);
	const c = new THREE.Vector3();
	box.getCenter(c);
	const extent = byHeight ? size.y : Math.max(size.x, size.z);
	if (extent <= 0) return {scale: 1, offset: [0, 0, 0]};
	const s = target / extent;
	return {scale: s, offset: [-c.x * s, -box.min.y * s, -c.z * s]};
}

function SkyDome({top, horizon}) {
	const mat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: {
					top: {value: new THREE.Color(top)},
					horizon: {value: new THREE.Color(horizon)},
				},
				vertexShader: /* glsl */ `
					varying vec3 vPos;
					void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
				`,
				fragmentShader: /* glsl */ `
					uniform vec3 top; uniform vec3 horizon; varying vec3 vPos;
					void main() {
						float h = clamp(normalize(vPos).y * 1.4 + 0.15, 0.0, 1.0);
						gl_FragColor = vec4(mix(horizon, top, h), 1.0);
					}
				`,
			}),
		[],
	);
	useLayoutEffect(() => {
		mat.uniforms.top.value.set(top);
		mat.uniforms.horizon.value.set(horizon);
	}, [mat, top, horizon]);
	return (
		<mesh material={mat} renderOrder={-10}>
			<sphereGeometry args={[180, 32, 16]} />
		</mesh>
	);
}

// Dust motes drifting in the lamp-light.
function Dust({visible, seed}) {
	const positions = useMemo(() => {
		const count = 220;
		const arr = new Float32Array(count * 3);
		let s = seed * 7919 + 13;
		const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
		for (let i = 0; i < count; i++) {
			arr[i * 3] = (rnd() - 0.5) * 16;
			arr[i * 3 + 1] = rnd() * 6 + 0.2;
			arr[i * 3 + 2] = (rnd() - 0.5) * 10 - 1;
		}
		return arr;
	}, [seed]);
	if (!visible) return null;
	return (
		<points>
			<bufferGeometry>
				<bufferAttribute attach="attributes-position" args={[positions, 3]} />
			</bufferGeometry>
			<pointsMaterial size={0.07} sizeAttenuation color="#FFE9B0" transparent opacity={0.8} />
		</points>
	);
}

// Per-scene look: warm lamp-light amber -> dim ember (S3) -> cinnabar
// flare (S4) -> golden calm (S5) -> warm dawn payoff (S7).
// `tint` multiplies the backdrop image (MeshBasicMaterial color).
function lookFor(sceneIdx, local) {
	// returns {top, horizon, dark, cinnabar, shaft, lampGlow, tint}
	const base = {top: '#F2C063', horizon: '#C98A3B', dark: 0, cinnabar: 0, shaft: 0, lampGlow: 1, tint: '#FFFFFF'};
	switch (sceneIdx) {
		case 0: return {...base};
		case 1: return {...base};
		case 2: return {...base, top: '#D99A3E', horizon: '#9A6A28', dark: 0.12, lampGlow: 0.55, tint: '#C0A888'};
		case 3: return {...base, top: '#E8A83E', horizon: '#B97A2E', dark: 0.06, cinnabar: 1, lampGlow: 1.2, tint: '#FFD9C8'};
		case 4: {
			const k = clamp01((local - 0.1) / 0.4);
			return {...base, top: '#F7CE7E', horizon: '#D99A3E', dark: lerp(0.06, 0, k), shaft: k, lampGlow: 1.4, tint: '#FFE9B0'};
		}
		case 5: return {...base, top: '#F2C063', horizon: '#C98A3B', shaft: 0.85, lampGlow: 1.2, tint: '#FFE9B0'};
		case 6: return {...base, top: '#FBE08A', horizon: '#E8B45A', shaft: 0.5, lampGlow: 1.5, tint: '#FFF3D0'};
		default: return {...base, top: '#FBE08A', horizon: '#E8B45A', shaft: 0.3, lampGlow: 1.2, tint: '#FFF3D0'};
	}
}

function findBone(root, names) {
	let found = null;
	root.traverse((o) => {
		if (!found && o.isBone && names.some((n) => o.name.toLowerCase().includes(n))) found = o;
	});
	return found;
}

function SceneContents({frame, onDark, onCinnabar}) {
	const bedouin = useLoader(GLTFLoader, staticFile('meshy/bedouin-rigged.glb'));
	const bWalk = useLoader(GLTFLoader, staticFile('meshy/bedouin-walking_armature.glb'));
	const bRun = useLoader(GLTFLoader, staticFile('meshy/bedouin-running_armature.glb'));
	const bAnims = useLoader(GLTFLoader, staticFile('meshy/bedouin-anims.glb'));
	const companion = useLoader(GLTFLoader, staticFile('meshy/companion-rigged.glb'));
	const cWalk = useLoader(GLTFLoader, staticFile('meshy/companion-walking_armature.glb'));
	const cRun = useLoader(GLTFLoader, staticFile('meshy/companion-running_armature.glb'));
	const cAnims = useLoader(GLTFLoader, staticFile('meshy/companion-anims.glb'));
	const bucket = useLoader(GLTFLoader, staticFile('meshy/bucket.glb'));
	// The set is the Meshy text-to-image style reference itself (Nano Banana 2),
	// used as a flat shadow-screen backdrop — the arches, mihrab and lamps in
	// the image ARE the set; the puppets play in front of it.
	const backdropTex = useLoader(THREE.TextureLoader, staticFile('meshy-style-ref.png'));
	const {camera} = useThree();

	useLayoutEffect(() => {
		[bedouin, bWalk, bRun, bAnims, companion, cWalk, cRun, cAnims, bucket].forEach(silhouette);
		// The companions on screen are SkeletonUtils CLONES of companion.scene:
		// clone() shares the material references at clone time, so swapping
		// the materials on the original does NOT reach the clones — they kept
		// the unlit Meshy PBR materials (opaque, renderOrder 0) and the halo
		// sprites washed them grey in S7. Silhouette the clones too.
		companions.forEach((scene) => silhouette({scene}));
		// NOTE: `companions` is intentionally NOT in the dep array — it is
		// declared below this effect (TDZ if referenced during render) and
		// it is recreated exactly when `companion` changes, which IS listed.
	}, [bedouin, bWalk, bRun, bAnims, companion, cWalk, cRun, cAnims, bucket]);

	// Normalize transforms (computed once, synchronously)
	const bNorm = useMemo(() => normTransform(bedouin, 1.75, true), [bedouin]);
	const cNorm = useMemo(() => normTransform(companion, 1.7, true), [companion]);
	const bucketNorm = useMemo(() => normTransform(bucket, 0.85, true), [bucket]);

	// Three companion clones (same rig, own mixers)
	const companions = useMemo(() => [0, 1, 2].map(() => cloneSkinned(companion.scene)), [companion]);

	// Mixers: one per (character instance, clip) — deterministic via setTime (v04 pattern).
	const rig = useMemo(() => {
		const pick = (gltf, re) => gltf.animations.find((c) => re.test(c.name));
		const mk = (root, clip) => {
			if (!clip) return null;
			const m = new THREE.AnimationMixer(root);
			const a = m.clipAction(clip);
			a.play();
			return {mixer: m, action: a, dur: clip.duration};
		};
		const build = (riggedScene, walkGltf, runGltf, animsGltf) => {
			const stand = riggedScene.animations[0];
			const walk = pick(walkGltf, /walk/i);
			const run = pick(runGltf, /run/i);
			const idle = pick(animsGltf, /idle/i);
			const sit = pick(animsGltf, /sit/i);
			const bow = pick(animsGltf, /bow/i);
			return {
				stand: mk(riggedScene, stand),
				walk: mk(riggedScene, walk),
				run: mk(riggedScene, run),
				idle: mk(riggedScene, idle),
				sit: mk(riggedScene, sit),
				bow: mk(riggedScene, bow),
			};
		};
		return {
			bedouin: build(bedouin.scene, bWalk, bRun, bAnims),
			companions: companions.map((c) => build(c, cWalk, cRun, cAnims)),
		};
	}, [bedouin, bWalk, bRun, bAnims, cWalk, cRun, cAnims, companions]);

	// Bone caches for procedural gestures (heads bow, arms reach)
	const bones = useMemo(() => {
		const get = (root) => ({
			rArm: findBone(root, ['rightarm']),
			rFore: findBone(root, ['rightforearm']),
			head: findBone(root, ['head']),
			spine: findBone(root, ['spine02', 'spine01', 'spine']),
		});
		return {bedouin: get(bedouin.scene), companions: companions.map(get)};
	}, [bedouin, companions]);

	const sceneIdx = sceneOf(frame);
	const localF = frame - STARTS[sceneIdx];
	const local = localF / SCENES[sceneIdx].dur;
	const localT = localF / 30;
	const look = lookFor(sceneIdx, local);

	useLayoutEffect(() => { if (onDark) onDark(look.dark); }, [look.dark, onDark]);
	useLayoutEffect(() => { if (onCinnabar) onCinnabar(look.cinnabar); }, [look.cinnabar, onCinnabar]);

	// Staging groups
	const bGroup = useRef();
	const cGroups = [useRef(), useRef(), useRef()];
	const haloB = useRef();
	const haloC0 = useRef();
	const haloC1 = useRef();
	const haloC2 = useRef();
	const haloC = [haloC0, haloC1, haloC2];
	// warm radial glow texture for the puppet halos (rim-light)
	const glowTex = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const ctx = c.getContext('2d');
		const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
		g.addColorStop(0, 'rgba(255,255,255,0.9)');
		g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 256, 256);
		return new THREE.CanvasTexture(c);
	}, []);
	const bucketGroup = useRef();
	const shaftMat = useRef();
	const lampGlowMat = useRef();
	const backdropMat = useRef();

	const setClip = (entry, t) => {
		if (!entry) return;
		const tt = ((t % entry.dur) + entry.dur) % entry.dur;
		entry.mixer.setTime(tt);
	};
	const setClipOnce = (entry, t) => {
		if (!entry) return;
		entry.mixer.setTime(Math.min(t, entry.dur - 0.05));
	};

	const breathe = (b, t, amt = 1) => {
		if (b.spine) b.spine.rotation.x += Math.sin(t * 1.6) * 0.03 * amt;
		if (b.head) b.head.rotation.x += Math.sin(t * 1.1 + 1) * 0.025 * amt;
	};

	useFrame(() => {
		const s = sceneIdx;
		const t = localT;
		const show = (grp, x, y, z, rotY, visible) => {
			if (!grp.current) return;
			grp.current.visible = visible;
			grp.current.position.set(x, y + GROUND_Y, z);
			grp.current.rotation.set(0, rotY, 0);
		};
		// Companion home seats: backs to camera (rotY ~ PI), facing the mihrab (-z).
		// Kept within the frame: at z~1.8 the horizontal half-width is ~2.3 units.
		const seats = [[-1.0, 1.8, Math.PI], [0, 2.0, Math.PI], [1.0, 1.8, Math.PI]];
		// --- BEDOUIN ---
		if (s === 0) {
			// S1 hook: walks in from the right, slow walk cycle (stays in frame)
			const k = clamp01(local / 0.9);
			show(bGroup, lerp(2.0, -1.2, k), 0, 0.6, -Math.PI / 2, true);
			setClip(rig.bedouin.walk, t);
		} else if (s === 1) {
			// S2: crosses to the corner and stands there
			const k = clamp01(local / 0.45);
			const x = lerp(-1.2, -2.0, k);
			const z = lerp(0.6, -1.0, k);
			show(bGroup, x, 0, z, k < 1 ? -Math.PI / 2 : Math.PI * 0.75, true);
			if (k < 1) setClip(rig.bedouin.walk, t);
			else setClip(rig.bedouin.idle, t);
		} else if (s === 2) {
			// S3: alone in the corner, back to camera, perfectly still (discretion)
			show(bGroup, -1.4, 0, -0.8, Math.PI * 0.9, true);
			setClip(rig.bedouin.idle, t);
		} else if (s === 3) {
			// S4: flinches back a half-step from the lunging crowd
			const k = clamp01(local / 0.3);
			show(bGroup, lerp(-2.0, -2.3, k), 0, lerp(-1.0, -1.3, k), Math.PI * 0.9, true);
			setClip(rig.bedouin.idle, t);
		} else if (s === 4) {
			// S5: stands still, head bowed a little, in the golden light
			show(bGroup, -2.3, 0, -1.3, Math.PI * 0.75, true);
			setClip(rig.bedouin.idle, t);
		} else if (s === 5) {
			// S6: walks slowly toward the light and bows his head
			const k = clamp01(local / 0.5);
			const x = lerp(-2.3, -0.9, k);
			const z = lerp(-1.3, -0.6, k);
			show(bGroup, x, 0, z, k < 1 ? -Math.PI / 2.6 : Math.PI * 0.85, true);
			if (k < 1) setClip(rig.bedouin.walk, t);
			else setClip(rig.bedouin.idle, t);
		} else if (s === 6) {
			// S7: stands by the bucket, head bowed
			show(bGroup, -0.9, 0, -0.6, Math.PI * 0.85, true);
			setClip(rig.bedouin.idle, t);
		} else {
			show(bGroup, 0, 0, 0, 0, false);
		}

		// --- COMPANIONS ---
		if (s === 0) {
			// hook: only the walking Bedouin; companions out of frame
			cGroups.forEach((g) => show(g, 0, 0, 0, 0, false));
		} else if (s === 1) {
			// seated, breathing, backs to camera
			seats.forEach(([x, z, r], i) => {
				show(cGroups[i], x, 0, z, r, true);
				setClip(rig.companions[i].idle, t);
			});
		} else if (s === 2) {
			// S3: the Bedouin ALONE in the corner — companions hidden, so no
			// figure looms behind him; their reaction lands in S4 instead.
			cGroups.forEach((g) => show(g, 0, 0, 0, 0, false));
		} else if (s === 3) {
			// the outrage: two companions rise and lunge toward the corner
			const k = clamp01(local / 0.35);
			const lunge = (i, fromX, fromZ) => {
				const x = lerp(fromX, -1.4 + i * 0.4, k);
				const z = lerp(fromZ, 0.2, k);
				show(cGroups[i], x, 0, z, Math.PI + 0.7, true);
				if (k < 1) setClip(rig.companions[i].run, t * 1.4);
				else setClip(rig.companions[i].idle, t);
			};
			lunge(0, seats[0][0], seats[0][1]);
			lunge(2, seats[2][0], seats[2][1]);
			show(cGroups[1], seats[1][0], 0, seats[1][1], Math.PI, true);
			setClip(rig.companions[1].idle, t);
		} else if (s === 4) {
			// the freeze, then step back and bow heads
			const k = clamp01((local - 0.15) / 0.45);
			const back = (i) => {
				const x = lerp(-1.4 + i * 0.4, seats[i][0], k);
				const z = lerp(0.2, seats[i][1], k);
				show(cGroups[i], x, 0, z, Math.PI, true);
				if (k < 1) setClip(rig.companions[i].walk, t);
				else setClip(rig.companions[i].idle, t);
			};
			back(0);
			back(2);
			show(cGroups[1], seats[1][0], 0, seats[1][1], Math.PI, true);
			setClip(rig.companions[1].idle, t);
		} else if (s === 5 || s === 6) {
			// seated again, listening, heads bowed
			seats.forEach(([x, z, r], i) => {
				show(cGroups[i], x, 0, z, r, true);
				setClip(rig.companions[i].idle, t);
			});
		} else {
			cGroups.forEach((g) => show(g, 0, 0, 0, 0, false));
		}

		// --- procedural gestures ---
		if (s === 1) {
			breathe(bones.bedouin, t, 0.7);
			bones.companions.forEach((b) => breathe(b, t, 0.8));
		}
		if (s === 2) {
			// heads turn toward the corner, one by one (discretion beat)
			bones.companions.forEach((b, i) => {
				if (!b.head) return;
				const k = clamp01((local - i * 0.22) / 0.2);
				b.head.rotation.y += (i === 0 ? -0.55 : 0.55) * k;
			});
		}
		if (s === 3) {
			// lunging companions reach their right arms toward the corner
			[0, 2].forEach((i) => {
				const b = bones.companions[i];
				const k = clamp01((local - 0.2) / 0.25);
				if (b.rArm) b.rArm.rotation.x -= 1.1 * k;
				if (b.rFore) b.rFore.rotation.x -= 0.25 * k;
			});
		}
		if (s === 4) {
			// heads bow as the Prophet's words land
			bones.companions.forEach((b) => { if (b.head) b.head.rotation.x += 0.22; });
			if (bones.bedouin.head) bones.bedouin.head.rotation.x += 0.15;
		}
		if (s === 5) {
			// listening, heads bowed (procedural — the bow clip hunches)
			bones.companions.forEach((b) => { breathe(b, t, 0.5); if (b.head) b.head.rotation.x += 0.22; });
			if (bones.bedouin.head) bones.bedouin.head.rotation.x += 0.18;
		}
		if (s === 6) {
			// payoff: heads bowed in humility
			if (bones.bedouin.head) bones.bedouin.head.rotation.x += 0.22;
			bones.companions.forEach((b) => { if (b.head) b.head.rotation.x += 0.22; });
		}

		// --- puppet halos: a warm glow pool behind each figure so the black
		// silhouette reads against the backdrop's dark columns (rim-light) ---
		if (haloB.current && bGroup.current) {
			haloB.current.visible = bGroup.current.visible;
			haloB.current.position.set(bGroup.current.position.x, bGroup.current.position.y + 0.9, bGroup.current.position.z - 0.5);
		}
		haloC.forEach((h, i) => {
			if (h.current && cGroups[i].current) {
				h.current.visible = cGroups[i].current.visible;
				h.current.position.set(cGroups[i].current.position.x, cGroups[i].current.position.y + 0.9, cGroups[i].current.position.z - 0.5);
			}
		});

		// --- bucket (S7): tips and pours ---
		if (bucketGroup.current) {
			const vis = s === 6;
			bucketGroup.current.visible = vis;
			if (vis) {
				bucketGroup.current.position.set(0.7, GROUND_Y, -0.9);
				const k = clamp01((local - 0.15) / 0.35) * (1 - clamp01((local - 0.75) / 0.25));
				bucketGroup.current.rotation.set(0, 0, -1.9 * k);
			}
		}

		// --- golden light shaft (S5/S6): the Prophet's empty place ---
		if (shaftMat.current) {
			shaftMat.current.opacity = 0.30 * look.shaft;
		}
		// VFX FALLBACK (Meshy has no text-to-video endpoint on api.meshy.ai —
		// probed 2026-12-06, 404 NoMatchingRoute): the warm lamp glow is a
		// procedural Remotion overlay — a flickering radial pool over the
		// screen, stronger in S5/S7. It is the one effect overlay of this video.
		if (lampGlowMat.current) {
			const flicker = 0.9 + 0.1 * Math.sin(t * 7) * Math.sin(t * 3.1);
			lampGlowMat.current.opacity = 0.16 * look.lampGlow * flicker;
		}
		// --- backdrop tint per scene (dims in S3, golden in S5/S7) ---
		if (backdropMat.current) {
			backdropMat.current.color.set(look.tint);
		}

		// --- camera: the screen stays mostly still; slow push-ins and pans inside it ---
		const cams = [
			{pos: [0.4, 2.0, 9.4], tgt: [-0.2, 0.3, -0.2]}, // S1 hook: walk-in, push-in
			{pos: [0.3, 2.2, 9.8], tgt: [0, 0.3, -0.6]}, // S2 setup: whole mosque interior
			{pos: [-1.2, 1.7, 4.6], tgt: [-1.4, 0.2, -0.8]}, // S3 corner: the Bedouin alone, against the light arch (not the dark column)
			{pos: [-0.4, 2.0, 8.4], tgt: [-1.6, 0.2, -0.8]}, // S4 outrage: lunge toward the corner
			{pos: [0.2, 2.1, 9.2], tgt: [0.3, 0.4, -0.6]}, // S5 gentleness: light shaft (mihrab)
			{pos: [0.2, 2.1, 9.2], tgt: [-0.2, 0.3, -0.6]}, // S6 explanation: quiet wide
			{pos: [0, 2.4, 10.6], tgt: [0, 0.3, -0.6]}, // S7 payoff: pull back, bright screen
			{pos: [0, 2.0, 9.0], tgt: [0, 0.3, -0.5]}, // S8 source card
		];
		const c = cams[s];
		const drift = Math.sin(frame / 90) * 0.1;
		const push = s === 0 ? -local * 0.5 : 0;
		camera.position.set(c.pos[0] + drift, c.pos[1], c.pos[2] + push);
		camera.lookAt(c.tgt[0], c.tgt[1], c.tgt[2]);
		camera.updateProjectionMatrix();
	});

	return (
		<>
			{/* Shadow-screen backdrop: the Meshy style-reference image, flat.
			    The arches, mihrab and lamps in the image ARE the set; the
			    black puppets play in front of it. Overscanned so the camera
			    drift/push never exposes its edges. NOTE: no 3D floor disc —
			    it occluded the image's own painted floor and left the bottom
			    half of the frame empty (QC 2026-12-06). */}
			<mesh position={[0, 1.5, -3.5]}>
				<planeGeometry args={[11, 19.6]} />
				<meshBasicMaterial ref={backdropMat} map={backdropTex} toneMapped={false} />
			</mesh>
			{/* the Prophet's place: an empty shaft of warm light over the mihrab, no figure */}
			<mesh position={[0.3, 1.2, -1.4]} rotation={[0, 0, 0.1]}>
				<planeGeometry args={[1.6, 6.4]} />
				<meshBasicMaterial ref={shaftMat} color="#FFE9B0" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
			</mesh>
			{/* warm lamp glow pool over the screen */}
			<mesh position={[0, 2.6, 2.5]}>
				<planeGeometry args={[16, 9]} />
				<meshBasicMaterial ref={lampGlowMat} color="#FFD98A" transparent opacity={0.16} depthWrite={false} />
			</mesh>
			<group ref={bGroup}>
				<group scale={bNorm.scale} position={bNorm.offset}>
					<primitive object={bedouin.scene} />
				</group>
			</group>
			<sprite ref={haloB} scale={[3.6, 4.0, 1]}>
				<spriteMaterial map={glowTex} color="#FFD98A" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
			</sprite>
			{haloC.map((h, i) => (
				<sprite key={i} ref={h} scale={[3.4, 3.8, 1]}>
					<spriteMaterial map={glowTex} color="#FFD98A" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
				</sprite>
			))}
			{cGroups.map((g, i) => (
				<group key={i} ref={g}>
					<group scale={cNorm.scale} position={cNorm.offset}>
						<primitive object={companions[i]} />
					</group>
				</group>
			))}
			<group ref={bucketGroup}>
				<group scale={bucketNorm.scale} position={bucketNorm.offset}>
					<primitive object={bucket.scene} />
				</group>
			</group>
			{/* hanging lamps live in the backdrop image itself; the 3D glow
			    pool below is the flickering lamp-light (VFX fallback) */}
			<SkyDome top={look.top} horizon={look.horizon} />
			<Dust visible seed={8} />
		</>
	);
}

export const ThreeScene = ({onDark, onCinnabar}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<ThreeCanvas
			width={width}
			height={height}
			frameloop="always"
			camera={{fov: 50, near: 0.1, far: 400, position: [0, 2.4, 9]}}
			gl={{antialias: true}}
			onCreated={({gl, scene}) => {
				gl.toneMapping = THREE.ACESFilmicToneMapping;
				gl.toneMappingExposure = 1.1;
				scene.fog = new THREE.Fog(0xE8A83E, 22, 90);
			}}
		>
			<SceneContents frame={frame} onDark={onDark} onCinnabar={onCinnabar} />
		</ThreeCanvas>
	);
};
