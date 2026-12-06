import React, {useState} from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, interpolate, useVideoConfig, Easing} from 'remotion';
import {ThreeScene, SCENES, TOTAL} from './ThreeScene';
import captionsData from './captions.json';

export {TOTAL, SCENES};

// Silhouette Shadow Theatre — video 08 "The Bedouin in the Mosque".
// Glowing amber screen #F2C063 -> ochre #C98A3B, black paper-cut silhouettes
// #14100C, one accent per scene (teal #2A9D8F calm / cinnabar #A63A2A outrage).
const C = {
	amber: '#F2C063', ochre: '#C98A3B', screen: '#E8A83E', ink: '#14100C',
	teal: '#070D10', gold: '#C9A227', goldLight: '#EBCB87', cinnabar: '#A63A2A',
	mercy: '#2A9D8F', field: '#FFF8EE',
};
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const STARTS = SCENES.reduce((acc, s, i) => { acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].dur); return acc; }, []);

const FontStyles = () => (
	<style>{`
    @font-face { font-family: 'Unbounded'; src: url('${staticFile('fonts/Unbounded.ttf')}') format('truetype'); font-weight: 100 900; }
    @font-face { font-family: 'Nunito'; src: url('${staticFile('fonts/Nunito.ttf')}') format('truetype'); font-weight: 100 1000; }
  `}</style>
);

const Captions = ({scene}) => {
	const frame = useCurrentFrame();
	// `frame` is already the GLOBAL frame — do not add startFrame (v04 bugfix).
	const t = frame / 30;
	const cap = captionsData.find((c) => t >= c.start && t < c.end);
	if (!cap) return null;
	const words = cap.text.split(' ');
	const wordStart = cap.start;
	const wordSpan = (cap.end - cap.start) / words.length;
	const accent = scene.accent;
	// 2026-12-06 user rule: captions at the TOP of the frame (bottom is
	// covered by the Shorts description overlay) and plain text ONLY —
	// no background box, fill or shadow-box behind the words.
	// The screen is bright amber, so dark ink text reads directly; each
	// word carries a soft light halo (textShadow, NOT a box) for legibility
	// over the darker silhouette tops.
	return (
		<div style={{position: 'absolute', left: 54, right: 54, top: 150}}>
			<div style={{fontFamily: 'Nunito', fontWeight: 800, fontSize: 47, lineHeight: 1.28, color: C.ink}}>
				{words.map((w, i) => {
					const on = t >= wordStart + i * wordSpan;
					const acc = accent.includes(w);
					return <span key={i} style={{opacity: on ? 1 : 0.14, color: acc && on ? '#7A1E12' : C.ink, textShadow: '0 0 22px rgba(255,240,200,1), 0 0 8px rgba(255,240,200,1), 0 2px 3px rgba(255,240,200,0.95)'}}>{w} </span>;
				})}
			</div>
		</div>
	);
};

const sceneOf = (frame) => {
	for (let i = SCENES.length - 1; i >= 0; i--) if (frame >= STARTS[i]) return i;
	return 0;
};

const Overlay = ({dark, cinnabar}) => {
	const frame = useCurrentFrame();
	const s = sceneOf(frame);
	const localF = frame - STARTS[s];
	const local = localF / SCENES[s].dur;
	// S1 hook card
	const hook = s === 0 ? interpolate(localF, [8, 26, 120, 150], [0, 1, 1, 0], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S4 "STOP HIM!" card
	const stop = s === 3 ? interpolate(local, [0.08, 0.18, 0.8, 0.92], [0, 1, 1, 0], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S5 "LEAVE HIM" card — the Prophet's words, gold on dark
	const leave = s === 4 ? interpolate(local, [0.12, 0.22, 0.55, 0.68], [0, 1, 1, 0], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S7 payoff card
	const payoff = s === 6 ? interpolate(local, [0.55, 0.65, 0.92, 1], [0, 1, 1, 0.6], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S8 source card
	const card = s === 7 ? interpolate(localF, [10, 30], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S5 golden light wash as the Prophet's words land
	const wash = s === 4 ? interpolate(local, [0.1, 0.4, 0.8, 1], [0, 0.25, 0.25, 0.1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	// S7 dawn brightening wash
	const dawn = s === 6 ? interpolate(local, [0.4, 0.8], [0, 0.22], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
	return (
		<>
			<div style={{position: 'absolute', inset: 0, background: 'rgba(7,13,16,1)', opacity: dark, pointerEvents: 'none'}} />
			{cinnabar > 0 && <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(166,58,42,0) 55%, rgba(166,58,42,0.55) 100%)', opacity: cinnabar, pointerEvents: 'none'}} />}
			{/* torn-paper screen edge: a dark deckled border framing the glowing screen */}
			<div style={{position: 'absolute', inset: 0, border: '26px solid rgba(20,16,12,0.92)', borderRadius: 4, pointerEvents: 'none'}} />
			<div style={{position: 'absolute', inset: 26, border: '2px solid rgba(201,162,39,0.7)', pointerEvents: 'none'}} />
			{wash > 0 && <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 42%, rgba(242,192,99,0.9), rgba(242,192,99,0) 70%)', opacity: wash, pointerEvents: 'none'}} />}
			{dawn > 0 && <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(255,236,180,0.9), rgba(255,236,180,0) 75%)', opacity: dawn, pointerEvents: 'none'}} />}
			{hook > 0 && (
				<div style={{position: 'absolute', left: 150, right: 150, top: 330, opacity: hook, transform: `translateY(${interpolate(hook, [0, 1], [26, 0])}px) rotate(-1.2deg)`}}>
					<div style={{textAlign: 'center', padding: '30px 34px', background: C.ink, borderRadius: 18, boxShadow: '9px 11px 0 rgba(20,16,12,0.25)'}}>
						<span style={{fontFamily: 'Unbounded', fontWeight: 800, fontSize: 60, color: C.goldLight, letterSpacing: 1}}>EXCEPT ONE MAN</span>
						<div style={{fontFamily: 'Nunito', fontWeight: 800, fontSize: 38, color: C.amber, marginTop: 8}}>everyone lunged — except him</div>
					</div>
				</div>
			)}
			{stop > 0 && (
				<div style={{position: 'absolute', left: 220, right: 220, top: 330, opacity: stop, transform: `translateY(${interpolate(stop, [0, 1], [26, 0])}px) rotate(1.2deg)`}}>
					<div style={{textAlign: 'center', padding: '28px 34px', background: C.cinnabar, borderRadius: 18, boxShadow: '9px 11px 0 rgba(20,16,12,0.25)'}}>
						<span style={{fontFamily: 'Unbounded', fontWeight: 800, fontSize: 58, color: '#FFF8EE', letterSpacing: 1}}>STOP HIM!</span>
					</div>
				</div>
			)}
			{leave > 0 && (
				<div style={{position: 'absolute', left: 200, right: 200, top: 330, opacity: leave, transform: `translateY(${interpolate(leave, [0, 1], [26, 0])}px) rotate(-1.2deg)`}}>
					<div style={{textAlign: 'center', padding: '30px 34px', background: C.ink, borderRadius: 18, boxShadow: '9px 11px 0 rgba(20,16,12,0.25)'}}>
						<span style={{fontFamily: 'Unbounded', fontWeight: 800, fontSize: 62, color: C.goldLight, letterSpacing: 1}}>LEAVE HIM</span>
						<div style={{fontFamily: 'Nunito', fontWeight: 800, fontSize: 38, color: C.amber, marginTop: 8}}>let him finish</div>
					</div>
				</div>
			)}
			{payoff > 0 && (
				<div style={{position: 'absolute', left: 150, right: 150, top: 700, opacity: payoff, transform: `translateY(${interpolate(payoff, [0, 1], [28, 0])}px) rotate(-1.2deg)`}}>
					<div style={{textAlign: 'center', padding: '34px 36px', background: C.ink, borderRadius: 18, boxShadow: '9px 11px 0 rgba(20,16,12,0.25)'}}>
						<span style={{fontFamily: 'Unbounded', fontWeight: 800, fontSize: 50, color: C.goldLight, letterSpacing: 1}}>MAKE THINGS EASY</span>
						<div style={{fontFamily: 'Nunito', fontWeight: 800, fontSize: 40, color: C.amber, marginTop: 10}}>not difficult</div>
					</div>
				</div>
			)}
			{card > 0 && (
				<div style={{position: 'absolute', left: 200, right: 200, top: 760, opacity: card, transform: `translateY(${interpolate(card, [0, 1], [30, 0])}px) rotate(-1.2deg)`}}>
					<div style={{background: C.field, color: C.ink, fontFamily: 'Nunito', fontWeight: 800, borderRadius: 14, padding: '28px 30px', boxShadow: '7px 9px 0 rgba(20,16,12,0.16)', fontSize: 41, textAlign: 'center', lineHeight: 1.5}}>
						Source:<br />Sahih al-Bukhari, 220
						<div style={{marginTop: 16, fontFamily: 'Unbounded', fontWeight: 700, fontSize: 30, color: C.mercy}}>Noor — Islamic Stories</div>
					</div>
				</div>
			)}
			{(s === 0 || s === 7) && (
				<div style={{position: 'absolute', left: 54, top: 64, background: 'rgba(20,16,12,0.85)', borderRadius: 999, padding: '12px 26px', fontFamily: 'Unbounded', fontWeight: 700, fontSize: 26, color: C.goldLight}}>
					Noor — Islamic Stories
				</div>
			)}
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(20,16,12,0) 62%, rgba(20,16,12,0.14) 100%)', pointerEvents: 'none'}} />
		</>
	);
};

export const Video = () => {
	const [dark, setDark] = useState(0);
	const [cinnabar, setCinnabar] = useState(0);
	const frame = useCurrentFrame();
	const s = sceneOf(frame);
	const scene = SCENES[s];
	return (
		<AbsoluteFill style={{background: '#E8A83E'}}>
			<FontStyles />
			<ThreeScene onDark={setDark} onCinnabar={setCinnabar} />
			<Overlay dark={dark} cinnabar={cinnabar} />
			<Captions scene={scene} />
			{SCENES.map((sc, i) =>
				sc.voice ? (
					<Sequence key={i} from={STARTS[i]} durationInFrames={sc.dur}>
						<Audio src={staticFile(sc.voice)} />
					</Sequence>
				) : null,
			)}
			<Audio src={staticFile('music.mp3')} volume={(f) => interpolate(f, [0, 45, TOTAL - 150, TOTAL], [0, 0.08, 0.08, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
		</AbsoluteFill>
	);
};
