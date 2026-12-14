import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import tl from './timeline_B.json';
import {C, PHONE, Stack, Chip, Flash, FloorTag, EndCard, LocationCard, useFonts, clamp, display, shadow} from './kit';

// Reel 2: warm walkthrough (female voice), built on the client's own clip
const FPS = tl.fps;
const f = (s: number) => Math.round(s * FPS);
const E = tl.ev as Record<string, number>;

// white location card; also covers the erased burned-in text of the client's clip
// soft word-by-word subtitle in Roman Urdu for the gentle lines
const Soft: React.FC<{text: string; top: number}> = ({text, top}) => {
  const fr = useCurrentFrame();
  const op = interpolate(fr, [0, 6], [0, 1], clamp);
  const y = interpolate(fr, [0, 8], [18, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', left: 90, right: 140, top, opacity: op, transform: `translateY(${y}px)`}}>
      <span style={{fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 110, lineHeight: 1.05, color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,.6), 0 4px 30px rgba(0,0,0,.55)'}}>{text}</span>
    </div>
  );
};

const sfx: {file: string; at: number; vol: number}[] = [];
const add = (file: string, at: number, vol = 0.5) => sfx.push({file, at, vol});
add('whoosh.wav', 0, 0.18);
['giga', 'gt', 'units', 'call'].forEach((k) => add('tick.wav', E[k] + 1 / FPS, 0.05));
['lg', 'gf', 'mid'].forEach((k) => add('pop.wav', E[k], 0.07));
add('whoosh.wav', E.end - 0.12, 0.25);

export const ReelB: React.FC<{withMusic: boolean}> = ({withMusic}) => {
  useFonts();
  const musicVolume = (frame: number) => {
    const t = frame / FPS;
    const r = (a: number, b: number, v0: number, v1: number) => interpolate(t, [a, b], [v0, v1], clamp);
    if (t < 0.4) return r(0, 0.4, 0.45, 0.16);
    if (t >= tl.voiceEnd - 0.1) return r(tl.voiceEnd - 0.1, tl.voiceEnd + 0.4, 0.16, 0.8);
    return 0.16;   // music under the voice (raised on request)
  };
  const seq = (k: string, until: string, el: React.ReactNode, layout: 'none' | undefined = 'none') => (
    <Sequence key={k} from={f(E[k])} durationInFrames={f(E[until]) - f(E[k])} layout={layout}>{el}</Sequence>
  );
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <OffthreadVideo src={staticFile('base_B.mp4')} muted />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(12,12,12,.4) 0%, rgba(12,12,12,0) 25%, rgba(12,12,12,0) 75%, rgba(12,12,12,.25) 100%)'}} />

      {seq('hum', 'comm', <Soft text="hum aap ke liye laaye hain..." top={500} />)}
      {seq('comm', 'giga', <Stack con="commercial investment ki" word="Behtareen" mod="opportunity" top={480} />)}
      {seq('giga', 'dha', <Stack con="yeh hai" word="Giga Mall" mod="Extension" top={480} />)}
      {seq('dha', 'gt', <Stack con="DHA Phase 2 ki" word="Best" mod="location" top={480} />)}
      {seq('gt', 'units', <Stack con="bilkul" word="GT Road" mod="ke upar" top={480} />)}
      {seq('units', 'lg', <Stack con="hamare paas" word="Limited" mod="commercial units" top={480} />)}
      {([['LG Floor', 'lg', 820], ['Ground Floor', 'gf', 660], ['Middle Ground', 'mid', 500]] as const).map(([label, k, bottom]) => (
        <Sequence key={k} from={f(E[k])} durationInFrames={f(E.book) - f(E[k])} layout="none"><FloorTag label={label} bottom={bottom} /></Sequence>
      ))}
      {seq('book', 'call', <Soft text="apna unit book karane ke liye..." top={500} />)}
      {seq('call', 'end', <Stack con="aaj hi" word="Rabta" mod="karein" top={480} />)}

      {/* location card over every shot of the client's clip (hides the erased old text) */}
      {tl.u1.map(([a, b], i) => (
        <Sequence key={i} from={f(a)} durationInFrames={f(b) - f(a)} layout="none"><LocationCard animate={i === 0} /></Sequence>
      ))}

      {tl.cuts.slice(1, -1).map((c) => <Sequence key={c} from={f(c)} durationInFrames={4}><Flash color="#ffffff" /></Sequence>)}
      <Sequence durationInFrames={f(E.end)} layout="none"><Chip /></Sequence>
      <Sequence from={f(E.end)}><EndCard headline="Apna unit, apna future" tags={['Limited units', 'DHA-2 · GT Road']} /></Sequence>

      <Audio src={staticFile('voice_B.wav')} />
      {withMusic ? <Audio src={staticFile('music_B.wav')} volume={musicVolume} /> : null}
      {withMusic ? sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} layout="none"><Audio src={staticFile(s.file)} volume={s.vol} /></Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
