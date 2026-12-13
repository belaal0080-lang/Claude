"""Pro clean-up for a phone voice note (male VO), aimed at a studio-voiceover sound.

usage: python3 enhance_pro.py in.m4a out.wav

1. click/pop repair (adeclick) and rumble cut
2. matched EQ: long-term spectrum of the speech compared with a studio male voice (reel-1 voice lines),
   smoothed to 1/3 octave and applied at 85% strength (capped -10..+4 dB) so the speaker keeps his character:
   removes the 100-125 Hz boom, the 200-500 Hz box and the 2.5-4 kHz phone honk
3. gentle RNNoise pass, two-stage compression (fast peak catcher + slow leveller), soft sibilance dip
4. high-band regeneration above the 12 kHz phone-codec cut-off (parallel exciter, harmonics only)
5. downward expander for clean pauses, true-peak limiter
"""
import subprocess, sys
import numpy as np

SR = 48000
src, dst = sys.argv[1], sys.argv[2]
REF = "/home/user/tools/gm/notes/ltas_ref.npy"
RNN = "/home/user/tools/gm/models/sh.rnnn"


def load(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def ltas(sig, n=4096):
    w = np.hanning(n); acc = np.zeros(n // 2 + 1); c = 0
    for i in range(0, len(sig) - n, n // 2):
        f = sig[i:i + n]
        if np.sqrt(np.mean(f ** 2)) > 0.02:
            acc += np.abs(np.fft.rfft(f * w)) ** 2; c += 1
    return acc / max(c, 1)


pre = "aresample=48000,adeclick=w=40:o=75:a=2:t=2.5,highpass=f=70:p=2"
x = load(src)
# analyse after the click repair so spikes don't skew the curve
xc = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-af", pre, "-f", "f32le", "-ac", "1", "-"],
                                  capture_output=True, check=True).stdout, np.float32)
fq = np.fft.rfftfreq(4096, 1 / SR)
a, b = ltas(xc), np.load(REF)
centres = 31.25 * 2 ** (np.arange(0, 28) / 3)           # 1/3-octave grid, 31 Hz .. 20 kHz
def band(s, c):
    sel = (fq >= c / 2 ** (1 / 6)) & (fq < c * 2 ** (1 / 6))
    return 10 * np.log10(np.mean(s[sel]) + 1e-20)
A = np.array([band(a, c) for c in centres]); B = np.array([band(b, c) for c in centres])
k1 = np.argmin(abs(centres - 1000)); A -= A[k1]; B -= B[k1]
d = np.clip((B - A) * 0.85, -10, 4)
d[centres < 55] = 0; d[centres > 11000] = 0              # nothing to match outside the voice / codec band
d = np.convolve(np.pad(d, 1, mode="edge"), [0.25, 0.5, 0.25], "valid")   # smooth neighbours
entries = ";".join(f"entry({c:.0f},{g:.2f})" for c, g in zip(centres, d))
print("matched EQ (dB):", " ".join(f"{c:.0f}:{g:+.1f}" for c, g in zip(centres, d) if abs(g) >= 0.5))

chain = ",".join([
    pre,
    f"arnndn=m={RNN}:mix=0.45",
    f"firequalizer=gain_entry='{entries}':gain='cubic_interpolate(f)':delay=0.03:wfunc=hann",
    "acompressor=threshold=-18dB:ratio=4:attack=1.5:release=40:knee=2:makeup=1",      # peak catcher
    "acompressor=threshold=-26dB:ratio=2.2:attack=15:release=180:knee=6:makeup=4",    # leveller
    "equalizer=f=7200:t=q:w=1.8:g=-1.5",                                            # soft sibilance dip
    "equalizer=f=10000:t=q:w=1.2:g=-4",
    "equalizer=f=112:t=q:w=1.4:g=-3",
    "agate=threshold=0.008:ratio=2:range=0.25:attack=6:release=160",
])
# high-band regeneration in parallel: harmonics only, kept above the codec cut-off, mixed in low
graph = (f"[0:a]{chain},asplit=2[dry][wet];"
         "[wet]highpass=f=6000:p=2,aexciter=amount=3:drive=6:freq=6000:blend=0:ceil=20000:listen=1,"
         "highpass=f=12500,highpass=f=12500,highpass=f=12500,highpass=f=12500,volume=4[air];"
         "[dry][air]amix=inputs=2:weights='1 1':normalize=0,loudnorm=I=-16:TP=-1.5:LRA=6[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", graph, "-map", "[out]", "-ar", "48000", "-c:a", "pcm_s24le", dst], check=True)
