import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import tl from './timeline_B.json';
import {C, PHONE, Stack, Chip, Flash, Percent, EndCard, LocationCard, useFonts, clamp, display, shadow} from './kit';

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
add('subhit.wav', E.pct, 0.28);
['saath', 'booking', 'mehdood'].forEach((k) => add('tick.wav', E[k] + 1 / FPS, 0.06));
add('whoosh.wav', E.end - 0.12, 0.25);

export const ReelB: React.FC<{withMusic: boolean}> = ({withMusic}) => {
  useFonts();
  const musicVolume = (frame: number) => {
    const t = frame / FPS;
    const r = (a: number, b: number, v0: number, v1: number) => interpolate(t, [a, b], [v0, v1], clamp);
    if (t < 0.4) return r(0, 0.4, 0.35, 0.12);
    if (t >= tl.voiceEnd - 0.1) return r(tl.voiceEnd - 0.1, tl.voiceEnd + 0.4, 0.12, 0.65);
    return 0.12;
  };
  const seq = (k: string, until: string, el: React.ReactNode, layout: 'none' | undefined = 'none') => (
    <Sequence key={k} from={f(E[k])} durationInFrames={f(E[until]) - f(E[k])} layout={layout}>{el}</Sequence>
  );
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <OffthreadVideo src={staticFile('base_B.mp4')} muted />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(12,12,12,.4) 0%, rgba(12,12,12,0) 25%, rgba(12,12,12,0) 75%, rgba(12,12,12,.25) 100%)'}} />

      {seq('look', 'giga', <Soft text="zara dekhein..." top={520} />)}
      {seq('giga', 'saath', <Stack con="yeh hai" word="Giga Mall" mod="Extension" top={480} />)}
      {seq('saath', 'ronaq', <Stack con="Giga Mall ke" word="Saath" mod="GT Road par" top={480} />)}
      {seq('ronaq', 'socho', <Stack con="jahan" word="Ronaq" mod="kabhi kam nahi" top={480} />)}
      {seq('socho', 'dukaan', <Soft text="ab sochein..." top={520} />)}
      {seq('dukaan', 'booking', <Stack con="aap ki apni" word="Dukaan" mod="yahan" top={480} />)}
      {seq('pct', 'baqi', <Percent />, undefined)}
      {seq('baqi', 'mehdood', <Stack con="baqi" word="Easy" mod="installments" top={480} />)}
      {seq('mehdood', 'end', <Stack con="dukanein" word="Limited" mod="aaj hi call karein" top={480} />)}

      {/* location card over every shot of the client's clip (hides the erased old text) */}
      {tl.u1.map(([a, b], i) => (
        <Sequence key={i} from={f(a)} durationInFrames={f(b) - f(a)} layout="none"><LocationCard animate={i === 0} /></Sequence>
      ))}

      {tl.cuts.slice(1, -1).map((c) => <Sequence key={c} from={f(c)} durationInFrames={4}><Flash color="#ffffff" /></Sequence>)}
      <Sequence durationInFrames={f(E.end)} layout="none"><Chip /></Sequence>
      <Sequence from={f(E.end)}><EndCard headline="Apni dukaan, apna future" /></Sequence>

      <Audio src={staticFile('voice_B.wav')} />
      {withMusic ? <Audio src={staticFile('music_B.wav')} volume={musicVolume} /> : null}
      {withMusic ? sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} layout="none"><Audio src={staticFile(s.file)} volume={s.vol} /></Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
