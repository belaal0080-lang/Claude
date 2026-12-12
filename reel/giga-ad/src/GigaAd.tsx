import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile} from 'remotion';
import tl from './timeline.json';
import {C, Stack, Chip, Flash, Whip, MapPin, Percent, FloorTag, NumberCard, EndCard, useFonts, clamp} from './kit';

const FPS = tl.fps;
const f = (s: number) => Math.round(s * FPS);
const E = tl.ev as Record<string, number>;

// ---------- audio ----------
const sfx: {file: string; at: number; vol: number}[] = [];
const add = (file: string, at: number, vol = 0.5) => sfx.push({file, at, vol});
add('subhit.wav', 0, 0.55);
add('whoosh.wav', 0, 0.3);
['start', 'best', 'giga', 'biggest', 'prime', 'build', 'book', 'easy', 'limited', 'call'].forEach((k) => add('tick.wav', E[k] + 1 / FPS, 0.07));
add('pop.wav', E.dha + 0.2, 0.12);
add('subhit.wav', E.pct, 0.35);
['gf', 'lg', 'mezz'].forEach((k) => add('pop.wav', E[k], 0.1));
add('whoosh.wav', E.end - 0.12, 0.3);

export const GigaAd: React.FC<{withMusic: boolean}> = ({withMusic}) => {
  useFonts();
  const musicVolume = (frame: number) => {
    const t = frame / FPS;
    const r = (a: number, b: number, v0: number, v1: number) => interpolate(t, [a, b], [v0, v1], clamp);
    const UNDER = 0.11;
    if (t < 0.5) return r(0, 0.5, 0.45, UNDER);
    if (t >= tl.voiceEnd - 0.1) return r(tl.voiceEnd - 0.1, tl.voiceEnd + 0.4, UNDER, 0.7);
    return UNDER;
  };
  const cap = (k: string, until: string, con: string, word: string, mod: string, top = 560) => (
    <Sequence key={k} from={f(E[k])} durationInFrames={f(E[until]) - f(E[k])} layout="none">
      <Stack con={con} word={word} mod={mod} top={top} />
    </Sequence>
  );
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <OffthreadVideo src={staticFile('base.mp4')} muted />
      {/* soft top/bottom vignette for legibility */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(12,12,12,.45) 0%, rgba(12,12,12,0) 22%, rgba(12,12,12,0) 70%, rgba(12,12,12,.35) 100%)'}} />

      {cap('start', 'best', 'apna business', 'Start', 'karna hai?')}
      {cap('best', 'giga', 'to location bhi', 'Best', 'chahiye')}
      {cap('giga', 'biggest', 'paish hai', 'Giga Mall', 'Extension')}
      {cap('biggest', 'dha', 'twin cities ka', 'Biggest', 'commercial mall')}
      {cap('dha', 'build', 'DHA · GT Road', 'Prime', 'location', 300)}
      {cap('build', 'book', 'tameer', 'Fast', 'jari hai')}
      {cap('book', 'pct', 'apni dukaan', 'Book', 'karwain')}
      {cap('easy', 'gf', 'baqi', 'Easy', 'installments')}
      {cap('limited', 'call', 'sirf chand', 'Limited', 'shops left')}
      {cap('call', 'end', 'der na karein', 'Call', 'aaj hi', 420)}

      <Sequence from={f(E.dha) + 6} durationInFrames={f(E.build) - f(E.dha) - 6} layout="none"><MapPin x={130} y={1080} label="GT Road" /></Sequence>
      <Sequence from={f(E.pct)} durationInFrames={f(E.easy) - f(E.pct)}><Percent /></Sequence>
      {([['Ground Floor', '', 'gf', 820], ['LG Floor', '', 'lg', 660], ['Mezzanine', '', 'mezz', 500]] as const).map(([label, sub, k, bottom]) => (
        <Sequence key={k} from={f(E[k])} durationInFrames={f(E.limited) - f(E[k])} layout="none"><FloorTag label={label} sub={sub} bottom={bottom} /></Sequence>
      ))}
      <Sequence from={f(E.call) + 4} durationInFrames={f(E.end) - f(E.call) - 4} layout="none"><NumberCard /></Sequence>

      {tl.cuts.slice(1, -1).filter((c) => ![E.build].includes(c)).map((c) => (
        <Sequence key={c} from={f(c)} durationInFrames={4}><Flash /></Sequence>
      ))}
      <Sequence from={f(E.build) - 4} durationInFrames={9}><Whip /></Sequence>
      <Sequence from={0} durationInFrames={5}><Flash color={C.bone} /></Sequence>

      <Sequence durationInFrames={f(E.end)} layout="none"><Chip /></Sequence>
      <Sequence from={f(E.end)}><EndCard /></Sequence>

      <Audio src={staticFile('voice.wav')} />
      {withMusic ? <Audio src={staticFile('music.wav')} volume={musicVolume} /> : null}
      {withMusic ? sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} layout="none"><Audio src={staticFile(s.file)} volume={s.vol} /></Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
