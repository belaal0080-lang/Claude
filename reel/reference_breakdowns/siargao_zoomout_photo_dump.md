# Reference: "lost Siargao files" (Instagram reel, 10.1 s)

Analysed 2026-12-20 from the downloaded file (720x1280, 24 fps, -14 LUFS). Song: "vintage vuitton" (earfzilla), licensed Instagram audio.

## Style in one line
A nested "zoom-out photo dump": 35 mm film snapshots cut on every beat, each new photo holding the previous frame as a
small framed inset that shrinks in choppy 3-frame steps, so the whole reel is one recursive picture-in-picture chain.

## Decoded techniques
1. **Canvas**: 3:2 landscape photos at full width (720x480) centred on black (y = 400..880). No blurred background, no text.
2. **Recursive inset (Droste chain)**: on each cut the *entire previous frame, including its own inset* becomes an inset
   (~60 % scale) inside the new full-frame photo. Thumbnails of older photos stay visible, tiny, inside later ones.
3. **Stepped shrink ("animated on threes")**: the inset shrinks ~60 % -> ~25 % and drifts toward a point (often top
   right/centre) in jumps held for 3 frames (8 steps/s at 24 fps). Stop-motion feel, not a smooth zoom.
4. **Beat sync**: music ~63 BPM (126 double-time); a new photo lands on almost every beat (~0.95 s): 0.42, 1.46, ~2.5,
   ~3.6, 4.7, 5.75, 6.8, 7.8, 8.8, 9.3 s. Quick double-cuts (5.75/5.88/6.13/6.25) when a burst of near-identical shots is
   played as stop-motion.
5. **Burst-as-motion**: several consecutive frames of the same moment from the roll are flipped through (2-3 frames
   each) so stills feel alive.
6. **Breathing beats**: 3 moments (1.5 s, 4.7 s, 8.9 s) where the background is black/near-black with only the inset,
   a short pause before the next photo.
7. **Mixed media**: mostly stills; one real video background (motion-blurred trees from a moving vehicle, 7.8-8.5 s).
8. **Film look**: 35 mm / disposable-camera scans: grain, on-camera flash at night, warm highlights, slightly green
   shadows, soft contrast, lifted blacks, no sharpening.
9. **Sound**: music only, no voice, no SFX; ends mid-phrase (no outro, no end card) so it loops.

## How we'd build it in our toolkit (Remotion + ffmpeg)
- `<Photo>` layer = full-width 3:2 image at y 400; `<Inset>` = previous composite rendered as an image, scale/translate
  keyed per step with `Math.floor(frame/3)` for the stepped motion, thin white border optional (reference has none).
- Pre-render each stage to a PNG so the next stage can nest it (true recursion), or render stages in one comp with
  nested `<AbsoluteFill>`s scaled by the accumulated transform.
- Beat grid from onset detection (spectral flux autocorrelation), cuts snapped to beats.
- Film grade: `curves` lift blacks, `colorbalance` warm highs / green shadows, `noise=alls=8:allf=t` grain, 24 fps.
