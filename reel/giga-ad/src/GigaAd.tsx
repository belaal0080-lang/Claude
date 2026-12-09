import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
import tl from './timeline.json';

// Gulf Properties brand: crimson + sand, from their end card
const C = {ink: '#15151F', bone: '#F7F2E8', sand: '#D6AC6B', sandDeep: '#B98D4E', red: '#BE0D36', redDeep: '#8E0A28'};
const PHONE = '0336 913 9999';
const AGENT = 'Talha Mushtaq';
const FPS = tl.fps;
const f = (s: number) => Math.round(s * FPS);
const E = tl.ev as Record<string, number>;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const display: React.CSSProperties = {fontFamily: 'Archivo', fontVariationSettings: '"wdth" 125', fontWeight: 850};
const shadow = '0 4px 24px rgba(10,10,20,.5)';

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace('Archivo', `url(${staticFile('fonts/archivo.woff2')})`, {weight: '400 900', stretch: '62% 125%'}),
      new FontFace('Instrument Serif', `url(${staticFile('fonts/instrument-italic.woff2')})`, {style: 'italic'}),
      new FontFace('Manrope', `url(${staticFile('fonts/manrope.woff2')})`, {weight: '500 800'}),
    ];
    Promise.all(faces.map((x) => x.load())).then((loaded) => {
      loaded.forEach((x) => (document as any).fonts.add(x));
      continueRender(handle);
    });
  }, [handle]);
};

// ---------- caption stack: Roman-Urdu connector / ENGLISH KEYWORD (crimson swipe) / italic modifier ----------
const Stack: React.FC<{con: string; word: string; mod: string; top: number}> = ({con, word, mod, top}) => {
  const t = useCurrentFrame() - 1;
  const swipe = interpolate(t, [0, 4], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const kScale = interpolate(t, [0, 3], [1.16, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const kBlur = interpolate(t, [0, 3], [3, 0], clamp);
  const kOp = interpolate(t, [-1, 0], [0, 1], clamp);
  const cOp = interpolate(t, [-2, 1], [0, 1], clamp);
  const mT = t - 2;
  const mY = interpolate(mT, [0, 4], [12, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const mOp = interpolate(mT, [0, 3], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 140, top, display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
      {con ? <div style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 56, color: C.bone, opacity: cOp, textShadow: '0 0 4px rgba(0,0,0,.9), 0 2px 18px rgba(0,0,0,.8)', marginBottom: 4}}>{con}</div> : null}
      <div style={{position: 'relative', padding: '4px 18px 12px', transform: `scale(${kScale})`, transformOrigin: 'left center', filter: `blur(${kBlur}px)`, opacity: kOp}}>
        <div style={{position: 'absolute', left: 0, bottom: 10, height: '38%', width: '100%', background: C.red, transform: `scaleX(${swipe})`, transformOrigin: 'left'}} />
        <div style={{position: 'relative', ...display, fontSize: Math.min(160, Math.floor(820 / (word.length * 0.9))), lineHeight: 1, textTransform: 'uppercase', color: C.bone, textShadow: shadow, whiteSpace: 'nowrap'}}>{word}</div>
      </div>
      {mod ? (
        <div style={{marginLeft: '16%', marginTop: 10, padding: '2px 26px 12px', background: 'rgba(21,21,31,.62)', borderRadius: 14, fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 108, lineHeight: 1, color: '#F0CB8E', opacity: mOp, transform: `translateY(${mY}px)`, whiteSpace: 'nowrap', textShadow: '0 1px 3px rgba(0,0,0,.8), 0 2px 18px rgba(0,0,0,.6)'}}>{mod}</div>
      ) : null}
    </div>
  );
};

// top-left brand chip
const Chip: React.FC = () => (
  <div style={{position: 'absolute', top: 110, left: 80, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(21,21,31,.72)', padding: '12px 22px 12px 14px', borderRadius: 14}}>
    <div style={{width: 14, height: 44, background: C.red, borderRadius: 3}} />
    <div style={{display: 'flex', flexDirection: 'column'}}>
      <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 30, color: C.bone, lineHeight: 1}}>GIGA MALL EXTENSION</span>
      <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 20, color: C.sand, letterSpacing: '.2em', marginTop: 4}}>GULF PROPERTIES</span>
    </div>
  </div>
);

const Flash: React.FC<{color?: string}> = ({color = C.sand}) => {
  const op = interpolate(useCurrentFrame(), [0, 1, 3], [0.55, 0.4, 0], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: color, mixBlendMode: 'screen', opacity: op}} />;
};

const Whip: React.FC = () => {
  const fr = useCurrentFrame();
  const x = interpolate(fr, [0, 8], [-1300, 1300], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const op = interpolate(fr, [0, 2, 6, 8], [0, 0.85, 0.85, 0], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -200, bottom: -200, left: 0, width: 900, transform: `translateX(${x}px) skewX(-12deg)`, background: `linear-gradient(90deg, transparent, ${C.red} 45%, #FFC9D3 50%, ${C.red} 55%, transparent)`, filter: 'blur(40px)', opacity: op}} />
    </AbsoluteFill>
  );
};

const MapPin: React.FC<{x: number; y: number; label: string}> = ({x, y, label}) => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: fr, fps, config: {damping: 9, stiffness: 220, mass: 0.6}});
  const dy = interpolate(s, [0, 1], [-160, 0]);
  const lOp = interpolate(fr, [6, 10], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translateY(${dy}px)`, opacity: Math.min(1, fr / 2), display: 'flex', alignItems: 'center', gap: 14}}>
      <svg width="96" height="128" viewBox="0 0 48 64"><path d="M24 2C12 2 3 11 3 23c0 16 21 38 21 38s21-22 21-38C45 11 36 2 24 2z" fill={C.red} /><circle cx="24" cy="23" r="8" fill={C.bone} /></svg>
      <span style={{opacity: lOp, background: C.bone, color: C.ink, ...display, fontVariationSettings: '"wdth" 110', fontSize: 40, padding: '10px 18px', borderRadius: 10, boxShadow: shadow}}>GT ROAD · DHA</span>
    </div>
  );
};

// big 25% moment
const Percent: React.FC = () => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: fr, fps, config: {damping: 11, stiffness: 180, mass: 0.7}});
  const n = Math.round(interpolate(fr, [0, 12], [0, 25], {...clamp, easing: Easing.out(Easing.cubic)}));
  const bar = interpolate(fr, [4, 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const sub = interpolate(fr, [8, 13], [0, 1], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 260}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(21,21,31,.15), rgba(21,21,31,.6))'}} />
      <div style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 64, color: C.bone, textShadow: '0 0 6px rgba(0,0,0,.9)', opacity: sub, marginBottom: 10}}>sirf</div>
      <div style={{...display, fontSize: 380, lineHeight: 0.9, color: C.bone, transform: `scale(${interpolate(s, [0, 1], [0.6, 1])})`, textShadow: '0 10px 50px rgba(0,0,0,.55)', fontVariantNumeric: 'tabular-nums'}}>
        {n}<span style={{color: C.red}}>%</span>
      </div>
      <div style={{marginTop: 26, background: C.red, padding: '16px 40px', transform: `scaleX(${bar})`}}>
        <span style={{...display, fontVariationSettings: '"wdth" 115', fontSize: 72, color: C.bone, whiteSpace: 'nowrap'}}>DOWN PAYMENT</span>
      </div>
      <div style={{marginTop: 22, fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 92, color: '#F0CB8E', opacity: sub, background: 'rgba(21,21,31,.62)', borderRadius: 14, padding: '0 28px 10px'}}>aur dukaan aap ki</div>
    </AbsoluteFill>
  );
};

const FloorTag: React.FC<{label: string; sub?: string; bottom: number}> = ({label, sub, bottom}) => {
  const fr = useCurrentFrame();
  const y = interpolate(fr, [0, 5], [60, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const op = interpolate(fr, [0, 3], [0, 1], clamp);
  const bar = interpolate(fr, [0, 4], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 150, bottom, transform: `translateY(${y}px)`, opacity: op, background: 'rgba(21,21,31,.86)', display: 'flex', alignItems: 'center'}}>
      <div style={{width: 24, alignSelf: 'stretch', background: C.red, transform: `scaleY(${bar})`}} />
      <div style={{display: 'flex', flexDirection: 'column', padding: '18px 32px'}}>
        <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 74, color: C.bone, textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{label}</span>
        {sub ? <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 34, color: C.sand, whiteSpace: 'nowrap', marginTop: 4}}>{sub}</span> : null}
      </div>
    </div>
  );
};

const NumberCard: React.FC = () => {
  const fr = useCurrentFrame();
  const y = interpolate(fr, [0, 6], [80, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const op = interpolate(fr, [0, 3], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 70, right: 150, top: 1180, transform: `translateY(${y}px)`, opacity: op, background: C.ink, display: 'flex'}}>
      <div style={{width: 22, background: C.red}} />
      <div style={{padding: '22px 32px', display: 'flex', flexDirection: 'column'}}>
        <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 38, color: C.sand}}>Call / WhatsApp · {AGENT}</span>
        <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 92, color: C.bone, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{PHONE}</span>
      </div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = (d: number) => interpolate(fr, [d, d + 7], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const logo = spring({frame: fr, fps, config: {damping: 13, stiffness: 160}});
  return (
    <AbsoluteFill style={{background: C.sand, alignItems: 'center', paddingTop: 230}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, #E2BC80, ${C.sand} 55%, ${C.sandDeep})`}} />
      <Img src={staticFile('gulf_logo.png')} style={{position: 'relative', width: 360, transform: `scale(${interpolate(logo, [0, 1], [0.7, 1])})`, opacity: Math.min(1, fr / 4)}} />
      <div style={{position: 'relative', marginTop: 70, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
        <div style={{...display, fontVariationSettings: '"wdth" 100', fontSize: 76, color: C.ink, opacity: a(5), transform: `translateY(${(1 - a(5)) * 16}px)`, whiteSpace: 'nowrap'}}>GIGA MALL EXTENSION</div>
        <div style={{fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 96, color: C.redDeep, opacity: a(8), lineHeight: 1}}>Shops available</div>
        <div style={{display: 'flex', gap: 16, marginTop: 14, opacity: a(11)}}>
          {['25% down payment', 'Easy installments'].map((x) => (
            <span key={x} style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 36, color: C.ink, border: `3px solid ${C.ink}`, borderRadius: 40, padding: '10px 26px'}}>{x}</span>
          ))}
        </div>
        <div style={{marginTop: 60, background: C.red, padding: '22px 44px', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a(14), transform: `scale(${interpolate(a(14), [0, 1], [0.92, 1])})`, boxShadow: '0 14px 40px rgba(120,10,40,.35)'}}>
          <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 38, color: '#FFE2E8'}}>{AGENT} · Call / WhatsApp</span>
          <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 104, color: C.bone, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{PHONE}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx: {file: string; at: number; vol: number}[] = [];
const add = (file: string, at: number, vol = 0.5) => sfx.push({file, at, vol});
add('subhit.wav', 0, 0.55);
add('whoosh.wav', 0, 0.3);
['start', 'best', 'giga', 'biggest', 'prime', 'build', 'book', 'easy', 'limited', 'call'].forEach((k) => add('tick.wav', E[k] + 1 / FPS, 0.07));
add('pop.wav', E.dha + 0.2, 0.12);
add('subhit.wav', E.pct, 0.35);
['lg', 'mg', 'third'].forEach((k) => add('pop.wav', E[k], 0.1));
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
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,10,20,.45) 0%, rgba(10,10,20,0) 22%, rgba(10,10,20,0) 70%, rgba(10,10,20,.35) 100%)'}} />

      {cap('start', 'best', 'apna business', 'Start', 'karna hai?')}
      {cap('best', 'giga', 'to location bhi', 'Best', 'chahiye')}
      {cap('giga', 'biggest', 'paish hai', 'Giga Mall', 'Extension')}
      {cap('biggest', 'dha', 'twin cities ka', 'Biggest', 'commercial mall')}
      {cap('dha', 'build', 'DHA · GT Road', 'Prime', 'location', 300)}
      {cap('build', 'book', 'tameer', 'Fast', 'jari hai')}
      {cap('book', 'pct', 'apni dukaan', 'Book', 'karwain')}
      {cap('easy', 'lg', 'baqi', 'Easy', 'installments')}
      {cap('limited', 'call', 'sirf chand', 'Limited', 'shops left')}
      {cap('call', 'end', 'aaj hi', 'Call', 'karein', 420)}

      <Sequence from={f(E.dha) + 6} durationInFrames={f(E.build) - f(E.dha) - 6} layout="none"><MapPin x={130} y={1080} label="GT Road" /></Sequence>
      <Sequence from={f(E.pct)} durationInFrames={f(E.easy) - f(E.pct)}><Percent /></Sequence>
      {([['Lower Ground', 'DHA facing', 'lg', 860], ['Middle Ground', '', 'mg', 700], ['3rd Floor', '', 'third', 540]] as const).map(([label, sub, k, bottom]) => (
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
