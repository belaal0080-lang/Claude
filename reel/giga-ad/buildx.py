"""Reels 2 and 3 (eNova Properties, Giga Mall Extension): cut lists, voice tracks, Remotion timelines.

usage: python3 buildx.py B|C
Voice for both comes from one ElevenLabs v3 render (Sarah): reel 2 = 0-23.45s (warm), reel 3 = 23.9s-end (hype).
Marks are absolute times in that render (from silences + Whisper word timings).
"""
import json, os, subprocess, sys, wave
import numpy as np

G = "/home/user/tools/gm/"
W = G + "work/"
P = G + "proj/"
FPS, SR = 30, 48000
FB2, FB3 = G + "fb/fb2_v.mp4", G + "fb/fb3_v.mp4"
AQ1, AQ2, AQ3 = G + "raw/aq1.mov", G + "raw/aq2.mov", G + "raw/aq3.mov"
I176, I178 = G + "raw/IMG_0176.mov", G + "raw/IMG_0178.mov"
U1 = G + "new/user1.mov"
KIND = {FB2: "fb", FB3: "fb", AQ1: "aq", AQ2: "aq", AQ3: "aq", I176: "hlg", I178: "hlg", U1: "u1"}
PRE = {
    "fb": "crop=920:1636:80:270",                       # cut off the old agency watermark
    "aq": "crop=590:1050:65:230",                       # cut off the developer's logo
    "hlg": "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0:param=0.3,zscale=t=bt709:m=bt709:r=tv,format=yuv420p",
    "u1": "delogo=x=88:y=688:w=404:h=152",              # erase burned-in title + someone else's WhatsApp number
}
GRADE = ("eq=contrast=1.05:saturation=1.12:gamma=0.99,"
         "colorbalance=rs=-0.015:bs=0.02:rm=0.02:bm=-0.02:rh=0.015,unsharp=5:5:0.4:5:5:0")

SPEC = {
    # reel 2: warm walkthrough, built around the client's own street-level clip
    "B": dict(
        v0=0.0, v1=23.45, lead=0.4, endHold=2.6,
        ev=dict(look=0.0, giga=1.5, dha=3.24, saath=5.46, ronaq=8.31, socho=9.95, dukaan=11.70,
                booking=13.89, pct=14.26, baqi=16.28, mehdood=19.01, call=20.32, end=21.99),
        shots=[  # (mark, src, in, zoom, speed)
            ("look",    U1, 0.0, 1.06, 0.89),   # walking up to the tower (scene 0-5.23)
            ("saath",   I178, 1.0, 1.07, 1.0),  # Giga Mall frontage, golden light
            ("ronaq",   FB2, 15.0, 1.06, 1.0),  # busy GT Road from the air
            ("socho",   U1, 5.32, 1.05, 1.0),   # green-netted tower (scene 5.27-20.2)
            ("dukaan",  FB3, 15.40, 1.10, 0.62),# empty shop floor
            ("booking", U1, 8.5, 1.06, 1.0),    # tower from the lawn
            ("baqi",    AQ3, 5.57, 1.08, 0.64), # drone, blue sky
            ("mehdood", U1, 12.0, 1.06, 1.0),   # tower close
            ("end",     None, 0, 1, 1),
        ]),
    # reel 3: 15s hype hook
    "C": dict(
        v0=23.9, v1=36.2, lead=0.25, endHold=2.2,
        ev=dict(rukein=24.04, comm=24.90, gme=27.86, prime=29.96, pct=30.80, call=33.68, end=34.81),
        shots=[
            ("rukein",  FB3, 0.02, 1.12, 0.7),
            ("comm",    I178, 1.2, 1.08, 1.0),
            (25.95,     FB2, 15.2, 1.06, 1.0),
            (26.85,     U1, 1.6, 1.08, 1.0),
            ("gme",     FB2, 19.12, 1.06, 1.0),
            ("prime",   FB2, 16.4, 1.08, 1.0),
            ("pct",     FB3, 15.40, 1.10, 0.50),
            ("call",    AQ1, 6.58, 1.08, 0.88),
            ("end",     None, 0, 1, 1),
        ]),
}

R = sys.argv[1]
S = SPEC[R]
off = S["lead"] - S["v0"]                      # render time -> reel time
T = lambda t: round(t + off, 3)
ev = {k: T(v) for k, v in S["ev"].items()}
voice_end = T(S["v1"])
TOTAL = round(round((voice_end + S["endHold"]) * FPS) / FPS, 4)
fr = lambda x: int(round(x * FPS))

shots = []
for k, (mk, src, ss, z, sp) in enumerate(S["shots"]):
    t0 = ev[mk] if isinstance(mk, str) else T(mk)
    shots.append(dict(t0=t0, src=src, ss=ss, z=z, sp=sp))
shots[0]["t0"] = 0.0
cmds, names = [], []
os.makedirs(W + f"pieces{R}", exist_ok=True)
for k, s in enumerate(shots):
    t1 = shots[k + 1]["t0"] if k + 1 < len(shots) else TOTAL
    n = fr(t1) - fr(s["t0"]); s["nf"] = n
    out = f"{W}pieces{R}/p{k:02d}.mp4"; names.append(out)
    if s["src"] is None:
        cmds.append(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0xFFFFFF:s=1080x1920:r={FPS}",
                     "-frames:v", str(n), "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-pix_fmt", "yuv420p", out])
        continue
    chain = [PRE[KIND[s["src"]]]]
    if s["sp"] != 1.0:
        chain.append(f"setpts=(PTS-STARTPTS)/{s['sp']}")
    chain += [f"fps={FPS}",
              f"scale=2160:3840:flags=lanczos,zoompan=z='1+({s['z']}-1)*on/{max(n,1)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps={FPS}",
              GRADE, "setsar=1,format=yuv420p"]
    cmds.append(["ffmpeg", "-v", "error", "-y", "-ss", str(s["ss"]), "-t", f"{n / FPS / s['sp'] + 0.5:.3f}", "-i", s["src"],
                 "-vf", ",".join(chain) + ",tpad=stop_mode=clone:stop=30", "-frames:v", str(n), "-an",
                 "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-r", str(FPS), out])

from concurrent.futures import ThreadPoolExecutor
for i, r in enumerate(ThreadPoolExecutor(3).map(lambda c: subprocess.run(c, capture_output=True, text=True), cmds)):
    if r.returncode: print("piece", i, r.stderr[-300:])
open(W + f"pieces{R}.txt", "w").write("".join(f"file '{x}'\n" for x in names))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", W + f"pieces{R}.txt", "-c", "copy", P + f"public/base_{R}.mp4"], check=True)

# voice: slice of the shared render, placed at `lead`
wv = wave.open(G + "voBC/full.wav")
x = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
seg = x[int(S["v0"] * SR):int(S["v1"] * SR)]
fade = int(0.03 * SR); seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
buf = np.zeros(int(TOTAL * SR), np.float32); i = int(S["lead"] * SR); buf[i:i + len(seg)] = seg[: len(buf) - i]
o = wave.open(W + f"voice_raw_{R}.wav", "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes()); o.close()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", W + f"voice_raw_{R}.wav", "-af",
                "highpass=f=80,acompressor=threshold=-24dB:ratio=2:attack=8:release=120:makeup=1.5,loudnorm=I=-16:TP=-1.5:LRA=7",
                "-ar", "48000", P + f"public/voice_{R}.wav"], check=True)

cuts = [round(fr(s["t0"]) / FPS, 4) for s in shots]
u1 = [[round(fr(s["t0"]) / FPS, 4), round((fr(s["t0"]) + s["nf"]) / FPS, 4)] for s in shots if s["src"] == U1]
json.dump(dict(fps=FPS, total=TOTAL, voiceEnd=voice_end, ev=ev, cuts=cuts, u1=u1),
          open(P + f"src/timeline_{R}.json", "w"), indent=1)
print(R, "total", TOTAL, "voice end", voice_end)
for s in shots:
    print(f"  {s['t0']:6.2f} {s['nf']/FPS:5.2f}s {os.path.basename(s['src']) if s['src'] else 'END'} @{s['ss']} x{s['sp']}")
print(json.dumps(ev))
