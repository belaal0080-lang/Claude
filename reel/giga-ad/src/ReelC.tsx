import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import tl from './timeline_C.json';
import {C, Chip, Flash, Whip, NumberCard, EndCard, LocationCard, useFonts, clamp, display} from './kit';

// Reel 3: 15s hype hook, centred slam typography
const FPS = tl.fps;
const f = (s: number) => Math.round(s * FPS);
const E = tl.ev as Record<string, number>;

const Slam: React.FC<{lines: string[]; red?: number; small?: string}> = ({lines, red = -1, small}) => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 200}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,.05), rgba(0,0,0,.55))'}} />
      {small ? (
        <div style={{position: 'relative', fontFamily: 'Manrope', fontWeight: 800, fontSize: 54, color: '#fff', marginBottom: 14, opacity: interpolate(fr, [0, 4], [0, 1], clamp), textShadow: '0 0 6px rgba(0,0,0,.9)'}}>{small}</div>
      ) : null}
      {lines.map((l, i) => {
        const s = spring({frame: fr - i * 3, fps, config: {damping: 10, stiffness: 260, mass: 0.6}});
        const isRed = i === red;
        return (
          <div key={i} style={{position: 'relative', transform: `scale(${interpolate(s, [0, 1], [1.8, 1])}) rotate(${interpolate(s, [0, 1], [i % 2 ? 4 : -4, 0])}deg)`, opacity: Math.min(1, s * 2),
            background: isRed ? C.ember : 'transparent', padding: isRed ? '4px 26px 10px' : 0, margin: '6px 0'}}>
            <span style={{...display, fontSize: Math.min(170, Math.floor(880 / (l.length * 0.98))), lineHeight: 1, color: '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap',
              textShadow: isRed ? 'none' : '0 6px 30px rgba(0,0,0,.6)'}}>{l}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Shake: React.FC<{children: React.ReactNode}> = ({children}) => {
  const fr = useCurrentFrame();
  const a = interpolate(fr, [0, 8], [14, 0], clamp);
  return <AbsoluteFill style={{transform: `translate(${Math.sin(fr * 2.1) * a}px, ${Math.cos(fr * 2.7) * a}px)`}}>{children}</AbsoluteFill>;
};

const sfx: {file: string; at: number; vol: number}[] = [];
const add = (file: string, at: number, vol = 0.5) => sfx.push({file, at, vol});
add('subhit.wav', 0, 0.5);
add('whoosh.wav', 0, 0.25);
['opp', 'giga', 'lim', 'book'].forEach((k) => add('pop.wav', E[k], 0.12));
add('whoosh.wav', E.call - 0.1, 0.2);
add('whoosh.wav', E.end - 0.1, 0.25);

export const ReelC: React.FC<{withMusic: boolean}> = ({withMusic}) => {
  useFonts();
  const musicVolume = (frame: number) => {
    const t = frame / FPS;
    const r = (a: number, b: number, v0: number, v1: number) => interpolate(t, [a, b], [v0, v1], clamp);
    if (t >= tl.voiceEnd - 0.1) return r(tl.voiceEnd - 0.1, tl.voiceEnd + 0.3, 0.18, 0.85);
    return 0.18;   // music under the voice (raised on request)
  };
  const seq = (k: string, until: string, el: React.ReactNode, layout: 'none' | undefined = undefined) => (
    <Sequence key={k} from={f(E[k])} durationInFrames={f(E[until]) - f(E[k])} layout={layout}>{el}</Sequence>
  );
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <Sequence durationInFrames={f(1.4)}><Shake><OffthreadVideo src={staticFile('base_C.mp4')} muted /></Shake></Sequence>
      <Sequence from={f(1.4)}><OffthreadVideo src={staticFile('base_C.mp4')} muted startFrom={f(1.4)} /></Sequence>

      <Sequence durationInFrames={f(E.opp)}><Slam small="hum aap ke liye laaye hain" lines={['Commercial', 'Investment']} red={1} /></Sequence>
      {seq('opp', 'giga', <Slam lines={['Behtareen', 'Opportunity']} red={1} />)}
      {seq('giga', 'lim', <Slam lines={['Giga Mall', 'Extension']} red={1} />)}
      {seq('lim', 'book', <Slam small="hamare paas" lines={['Limited', 'Units']} red={0} />)}
      {seq('book', 'call', <Slam lines={['Apna Unit', 'Book Karein']} red={1} />)}
      {seq('call', 'end', <Slam small="aaj hi" lines={['Call', 'Now']} red={1} />)}
      <Sequence from={f(E.call) + 3} durationInFrames={f(E.end) - f(E.call) - 3} layout="none"><NumberCard /></Sequence>

      {tl.cuts.slice(1, -1).map((c) => <Sequence key={c} from={f(c)} durationInFrames={4}><Flash /></Sequence>)}
      <Sequence from={f(E.giga) - 4} durationInFrames={9}><Whip /></Sequence>
      {tl.u1.map(([a, b], i) => (
        <Sequence key={'u'+i} from={f(a)} durationInFrames={f(b) - f(a)} layout="none"><LocationCard animate /></Sequence>
      ))}
      <Sequence durationInFrames={f(E.end)} layout="none"><Chip /></Sequence>
      <Sequence from={f(E.end)}><EndCard tags={['Limited units', 'DHA-2 · GT Road']} headline="Commercial units" /></Sequence>

      <Audio src={staticFile('voice_C.wav')} />
      {withMusic ? <Audio src={staticFile('music_C.wav')} volume={musicVolume} /> : null}
      {withMusic ? sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} layout="none"><Audio src={staticFile(s.file)} volume={s.vol} /></Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
