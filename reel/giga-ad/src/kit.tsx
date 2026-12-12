import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Img, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';

// eNova Properties brand, from their logo: signal red + black + white
export const C = {ink: '#111111', bone: '#FFFFFF', sand: '#CFCFCF', ember: '#F5112F', emberDeep: '#B30A21', glow: '#FFD3D9'};
export const PHONE = '0312 708 8889';
export const BRAND = 'eNova Properties';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const display: React.CSSProperties = {fontFamily: 'Archivo', fontVariationSettings: '"wdth" 125', fontWeight: 850};
export const shadow = '0 4px 24px rgba(12,12,12,.5)';

export const useFonts = () => {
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
export const Stack: React.FC<{con: string; word: string; mod: string; top: number}> = ({con, word, mod, top}) => {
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
        <div style={{position: 'absolute', left: 0, bottom: 10, height: '38%', width: '100%', background: C.ember, transform: `scaleX(${swipe})`, transformOrigin: 'left'}} />
        <div style={{position: 'relative', ...display, fontSize: Math.min(160, Math.floor(820 / (word.length * 0.9))), lineHeight: 1, textTransform: 'uppercase', color: C.bone, textShadow: shadow, whiteSpace: 'nowrap'}}>{word}</div>
      </div>
      {mod ? (
        <div style={{marginLeft: '16%', marginTop: 10, padding: '2px 26px 12px', background: 'rgba(12,12,12,.62)', borderRadius: 14, fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 108, lineHeight: 1, color: C.glow, opacity: mOp, transform: `translateY(${mY}px)`, whiteSpace: 'nowrap', textShadow: '0 1px 3px rgba(0,0,0,.8), 0 2px 18px rgba(0,0,0,.6)'}}>{mod}</div>
      ) : null}
    </div>
  );
};

// top-left brand chip
export const Chip: React.FC<{sub?: string}> = ({sub = 'GIGA MALL EXTENSION'}) => (
  <div style={{position: 'absolute', top: 110, left: 80, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(12,12,12,.74)', padding: '10px 22px 10px 10px', borderRadius: 16}}>
    <div style={{width: 64, height: 64, borderRadius: 14, background: '#fff', display: 'grid', placeItems: 'center'}}>
      <Img src={staticFile('enova_icon.png')} style={{height: 50}} />
    </div>
    <div style={{display: 'flex', flexDirection: 'column'}}>
      <span style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 34, color: C.bone, lineHeight: 1, letterSpacing: '-.01em'}}><span style={{color: C.ember}}>e</span>Nova <span style={{fontWeight: 700, fontSize: 26, letterSpacing: '.12em'}}>PROPERTIES</span></span>
      <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 20, color: C.sand, letterSpacing: '.16em', marginTop: 5}}>{sub}</span>
    </div>
  </div>
);

export const Flash: React.FC<{color?: string}> = ({color = C.ember}) => {
  const op = interpolate(useCurrentFrame(), [0, 1, 3], [0.55, 0.4, 0], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: color, mixBlendMode: 'screen', opacity: op}} />;
};

export const Whip: React.FC = () => {
  const fr = useCurrentFrame();
  const x = interpolate(fr, [0, 8], [-1300, 1300], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const op = interpolate(fr, [0, 2, 6, 8], [0, 0.85, 0.85, 0], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -200, bottom: -200, left: 0, width: 900, transform: `translateX(${x}px) skewX(-12deg)`, background: `linear-gradient(90deg, transparent, ${C.ember} 45%, #FFD2BF 50%, ${C.ember} 55%, transparent)`, filter: 'blur(40px)', opacity: op}} />
    </AbsoluteFill>
  );
};

export const MapPin: React.FC<{x: number; y: number; label: string}> = ({x, y, label}) => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: fr, fps, config: {damping: 9, stiffness: 220, mass: 0.6}});
  const dy = interpolate(s, [0, 1], [-160, 0]);
  const lOp = interpolate(fr, [6, 10], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translateY(${dy}px)`, opacity: Math.min(1, fr / 2), display: 'flex', alignItems: 'center', gap: 14}}>
      <svg width="96" height="128" viewBox="0 0 48 64"><path d="M24 2C12 2 3 11 3 23c0 16 21 38 21 38s21-22 21-38C45 11 36 2 24 2z" fill={C.ember} /><circle cx="24" cy="23" r="8" fill={C.bone} /></svg>
      <span style={{opacity: lOp, background: C.bone, color: C.ink, ...display, fontVariationSettings: '"wdth" 110', fontSize: 40, padding: '10px 18px', borderRadius: 10, boxShadow: shadow}}>GT ROAD · DHA</span>
    </div>
  );
};

// big 25% moment
export const Percent: React.FC = () => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: fr, fps, config: {damping: 11, stiffness: 180, mass: 0.7}});
  const n = Math.round(interpolate(fr, [0, 12], [0, 25], {...clamp, easing: Easing.out(Easing.cubic)}));
  const bar = interpolate(fr, [4, 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const sub = interpolate(fr, [8, 13], [0, 1], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 260}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(12,12,12,.15), rgba(12,12,12,.6))'}} />
      <div style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 64, color: C.bone, textShadow: '0 0 6px rgba(0,0,0,.9)', opacity: sub, marginBottom: 10}}>sirf</div>
      <div style={{...display, fontSize: 380, lineHeight: 0.9, color: C.bone, transform: `scale(${interpolate(s, [0, 1], [0.6, 1])})`, textShadow: '0 10px 50px rgba(0,0,0,.55)', fontVariantNumeric: 'tabular-nums'}}>
        {n}<span style={{color: C.ember}}>%</span>
      </div>
      <div style={{marginTop: 26, background: C.ember, padding: '16px 40px', transform: `scaleX(${bar})`}}>
        <span style={{...display, fontVariationSettings: '"wdth" 115', fontSize: 72, color: C.bone, whiteSpace: 'nowrap'}}>DOWN PAYMENT</span>
      </div>
      <div style={{marginTop: 22, fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 92, color: C.glow, opacity: sub, background: 'rgba(12,12,12,.62)', borderRadius: 14, padding: '0 28px 10px'}}>aur dukaan aap ki</div>
    </AbsoluteFill>
  );
};

export const FloorTag: React.FC<{label: string; sub?: string; bottom: number}> = ({label, sub, bottom}) => {
  const fr = useCurrentFrame();
  const y = interpolate(fr, [0, 5], [60, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const op = interpolate(fr, [0, 3], [0, 1], clamp);
  const bar = interpolate(fr, [0, 4], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 150, bottom, transform: `translateY(${y}px)`, opacity: op, background: 'rgba(12,12,12,.86)', display: 'flex', alignItems: 'center'}}>
      <div style={{width: 24, alignSelf: 'stretch', background: C.ember, transform: `scaleY(${bar})`}} />
      <div style={{display: 'flex', flexDirection: 'column', padding: '18px 32px'}}>
        <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 74, color: C.bone, textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{label}</span>
        {sub ? <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 34, color: C.sand, whiteSpace: 'nowrap', marginTop: 4}}>{sub}</span> : null}
      </div>
    </div>
  );
};

export const NumberCard: React.FC = () => {
  const fr = useCurrentFrame();
  const y = interpolate(fr, [0, 6], [80, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const op = interpolate(fr, [0, 3], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 70, right: 150, top: 1180, transform: `translateY(${y}px)`, opacity: op, background: C.ink, display: 'flex'}}>
      <div style={{width: 22, background: C.ember}} />
      <div style={{padding: '22px 32px', display: 'flex', flexDirection: 'column'}}>
        <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 38, color: C.sand}}>Call / WhatsApp · {BRAND}</span>
        <span style={{...display, fontVariationSettings: '"wdth" 112', fontSize: 78, color: C.bone, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{PHONE}</span>
      </div>
    </div>
  );
};

export const EndCard: React.FC<{tags?: string[]; headline?: string}> = ({tags = ['25% down payment', 'Easy installments'], headline = 'Shops available'}) => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = (d: number) => interpolate(fr, [d, d + 7], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const logo = spring({frame: fr, fps, config: {damping: 12, stiffness: 170}});
  return (
    <AbsoluteFill style={{background: '#FFFFFF', alignItems: 'center', paddingTop: 170}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 24%, #FFFFFF 30%, #F1F1F1 75%)'}} />
      <Img src={staticFile('enova_logo.png')} style={{position: 'relative', width: 500, transform: `scale(${interpolate(logo, [0, 1], [0.75, 1])})`, opacity: Math.min(1, fr / 4)}} />
      <div style={{position: 'relative', marginTop: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16}}>
        <div style={{height: 8, width: 160 * a(3), background: C.ember}} />
        <div style={{...display, fontVariationSettings: '"wdth" 100', fontSize: 70, color: C.ink, opacity: a(5), transform: `translateY(${(1 - a(5)) * 16}px)`, whiteSpace: 'nowrap', marginTop: 8}}>GIGA MALL EXTENSION</div>
        <div style={{fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 92, color: C.ember, opacity: a(8), lineHeight: 1}}>{headline}</div>
        <div style={{display: 'flex', gap: 16, marginTop: 10, opacity: a(11)}}>
          {tags.map((x) => (
            <span key={x} style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 34, color: C.ink, border: `3px solid ${C.ink}`, borderRadius: 40, padding: '10px 26px'}}>{x}</span>
          ))}
        </div>
        <div style={{marginTop: 44, background: C.ember, padding: '20px 48px', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a(14), transform: `scale(${interpolate(a(14), [0, 1], [0.92, 1])})`, boxShadow: '0 14px 40px rgba(245,17,47,.28)'}}>
          <span style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 36, color: '#fff'}}>Call / WhatsApp</span>
          <span style={{...display, fontVariationSettings: '"wdth" 108', fontSize: 98, color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{PHONE}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// white location/phone card; also hides the delogo smear on the user clip
export const LocationCard: React.FC<{animate: boolean}> = ({animate}) => {
  const fr = useCurrentFrame();
  const y = animate ? interpolate(fr, [0, 7], [40, 0], {...clamp, easing: Easing.out(Easing.cubic)}) : 0;
  const op = animate ? interpolate(fr, [0, 4], [0, 1], clamp) : 1;
  return (
    <div style={{position: 'absolute', left: 110, right: 110, top: 1240, height: 400, transform: `translateY(${y}px)`, opacity: op,
      background: 'rgba(255,255,255,.96)', borderRadius: 28, boxShadow: '0 18px 50px rgba(0,0,0,.35)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 46px'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
        <svg width="54" height="72" viewBox="0 0 48 64"><path d="M24 2C12 2 3 11 3 23c0 16 21 38 21 38s21-22 21-38C45 11 36 2 24 2z" fill={C.ember} /><circle cx="24" cy="23" r="8" fill="#fff" /></svg>
        <div style={{display: 'flex', flexDirection: 'column'}}>
          <span style={{...display, fontVariationSettings: '"wdth" 96', fontSize: 50, color: C.ink, lineHeight: 1.02, whiteSpace: 'nowrap'}}>GIGA MALL EXTENSION</span>
          <span style={{fontFamily: 'Manrope', fontWeight: 700, fontSize: 36, color: '#555', marginTop: 6}}>DHA-2 Islamabad · GT Road</span>
        </div>
      </div>
      <div style={{height: 3, background: '#E6E6E6', margin: '26px 0 22px'}} />
      <div style={{display: 'flex', alignItems: 'baseline', gap: 18}}>
        <span style={{fontFamily: 'Manrope', fontWeight: 800, fontSize: 34, color: '#555'}}>WhatsApp</span>
        <span style={{...display, fontVariationSettings: '"wdth" 106', fontSize: 70, color: C.ember, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{PHONE}</span>
      </div>
    </div>
  );
};

