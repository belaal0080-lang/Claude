"""All three eNova reels on the client's own recorded Urdu voice notes.

usage: python3 buildv.py A|B|C        (A = reel 1, B = reel 2 walkthrough, C = reel 3 15s hook)

Voice notes (enhanced by enhance.sh into notes/n*_e.wav):
  n1  26s  full script: intro, Giga Mall Extension, DHA Phase 2 / GT Road, limited units, floors, call to action
  n2  20s  second take of the intro .. floors (no call to action)
  n3   8s  call to action only
Each reel's voice is a list of segments cut in the pauses (boundaries from an energy scan),
joined with tightened gaps. Caption marks are (note, time) pairs mapped through that assembly.
Every shot is checked against whitelisted clean scene ranges (no presenter, no old agency slates
or titles); a shot that would overrun its scene is slowed down to fit.
"""
import json, os, subprocess, sys
import numpy as np

G = "/home/user/tools/gm/"
W = G + "work/"
P = G + "proj/"
N = G + "notes/"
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
# clean scene ranges per source (scdet + visual check). Presenter: fb2 0-5.1 and 22-28; slates: fb2 28+, fb3 18.7+
SAFE = {
    FB2: [(5.2, 6.5), (6.62, 8.3), (10.6, 11.75), (11.86, 14.83), (14.93, 19.0), (19.1, 21.4)],
    FB3: [(0.02, 1.6), (1.72, 5.48), (5.6, 9.13), (9.22, 10.3), (10.37, 11.0), (11.14, 14.04), (14.12, 16.88), (16.98, 18.65)],
    AQ1: [(0, 2.07), (2.13, 6.5), (6.56, 9.1)], AQ2: [(0, 1.2), (1.26, 3.07), (3.13, 5.24)], AQ3: [(5.56, 7.5)],
    I176: [(0, 6.33)], I178: [(0, 7.7)], U1: [(0, 5.2), (5.3, 20.2)],
}

SPEC = {
    # reel 1: second take (n2) + call-to-action take (n3)
    "A": dict(out="", lead=0.45, endHold=3.0,
        voice=[("n2", 0.55, 4.45, 0.18), ("n2", 5.15, 7.10, 0.25), ("n2", 8.08, 11.85, 0.22),
               ("n2", 12.27, 13.38, 0.15), ("n2", 13.80, 19.15, 0.45), ("n3", 0.68, 7.35, 0)],
        marks=dict(hum=("n2", 0.65), comm=("n2", 1.80), opp=("n2", 3.00), giga=("n2", 5.25), dha=("n2", 8.16),
                   units=("n2", 12.35), lim=("n2", 13.86), lg=("n2", 16.22), gf=("n2", 16.50), mid=("n2", 18.12),
                   book=("n3", 0.75), call=("n3", 2.30)),
        lift=("dha", "book"),
        shots=[  # (mark or reel time, src, in, zoom, speed)
            ("hum",  FB3, 0.02, 1.12, 0.7),   # aerial, mall and city
            ("comm", I178, 1.0, 1.07, 1.0),   # golden frontage
            ("opp",  FB2, 19.12, 1.06, 1.0),  # tower render
            ("giga", AQ3, 5.57, 1.08, 0.64),  # drone, blue sky
            ("dha",  FB2, 15.0, 1.06, 1.0),   # GT Road from the air
            ("+1.9", FB3, 1.75, 1.08, 1.0),   # towers rising
            ("units", I176, 0.4, 1.06, 1.0),  # facade
            ("lim",  FB2, 11.86, 1.06, 1.0),  # tower with crane
            ("lg",   FB3, 15.40, 1.10, 0.62), # empty shop floor
            ("mid",  FB3, 5.65, 1.06, 1.0),   # glass and interior
            ("book", AQ1, 2.16, 1.08, 1.0),
            ("call", AQ1, 6.58, 1.08, 0.88),
            ("+2.1", FB3, 17.0, 1.06, 1.0),
            ("+1.6", I178, 4.4, 1.07, 1.0),
            ("end",  None, 0, 1, 1),
        ]),
    # reel 2: walkthrough on the full take (n1), built around the client's own clip
    "B": dict(out="_B", lead=0.4, endHold=2.6,
        voice=[("n1", 0.84, 6.08, 0.35), ("n1", 7.16, 17.60, 0.45), ("n1", 18.54, 25.10, 0)],
        marks=dict(hum=("n1", 0.92), comm=("n1", 2.10), opp=("n1", 3.30), giga=("n1", 4.76), dha=("n1", 7.24),
                   gt=("n1", 10.47), units=("n1", 12.30), lg=("n1", 15.80), gf=("n1", 16.30), mid=("n1", 16.85),
                   book=("n1", 18.62), call=("n1", 20.30)),
        lift=("gt", "book"),
        shots=[
            ("hum",   U1, 0.0, 1.06, 0.89),   # walking up to the tower
            ("giga",  I178, 1.0, 1.07, 1.0),  # golden frontage
            ("dha",   U1, 5.4, 1.05, 1.0),    # green-netted tower
            ("gt",    FB2, 15.0, 1.06, 1.0),  # GT Road from the air
            ("units", U1, 9.0, 1.06, 1.0),    # tower from the lawn
            ("lg",    FB3, 15.40, 1.10, 0.62),# empty shop floor
            ("book",  AQ3, 5.57, 1.08, 0.64), # drone, blue sky
            ("call",  U1, 13.0, 1.06, 1.0),   # tower close (location card with number)
            ("end",   None, 0, 1, 1),
        ]),
    # reel 3: 15s hook, pieces of n1 + n2
    "C": dict(out="_C", lead=0.2, endHold=2.0,
        voice=[("n1", 0.84, 6.08, 0.22), ("n2", 13.78, 16.03, 0.28), ("n1", 18.54, 23.45, 0)],
        marks=dict(hum=("n1", 0.92), comm=("n1", 2.10), opp=("n1", 3.30), giga=("n1", 4.76), lim=("n2", 13.86),
                   book=("n1", 18.62), call=("n1", 20.30)),
        lift=None,
        shots=[
            (0.0,    FB3, 0.02, 1.12, 0.7),
            ("comm", I178, 1.2, 1.08, 1.0),
            ("opp",  FB2, 19.12, 1.06, 1.0),
            ("giga", AQ3, 5.57, 1.08, 0.64),
            ("lim",  FB3, 15.40, 1.10, 0.62),
            ("+1.15", U1, 1.6, 1.08, 1.0),
            ("book", FB2, 15.0, 1.06, 1.0),
            ("call", AQ1, 6.58, 1.08, 0.88),
            ("+1.7", FB3, 17.0, 1.06, 1.0),
            ("end",  None, 0, 1, 1),
        ]),
}

R = sys.argv[1]
S = SPEC[R]
fr = lambda x: int(round(x * FPS))

# ---------- voice assembly ----------
notes = {}
def load(n):
    if n not in notes:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{N}{n}_e.wav", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                             capture_output=True, check=True).stdout
        notes[n] = np.frombuffer(raw, np.float32).copy()
    return notes[n]

pieces, place, t = [], [], S["lead"]
for n, a, b, gap in S["voice"]:
    seg = load(n)[int(a * SR):int(b * SR)].copy()
    f = int(0.015 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    place.append((n, a, b, t)); pieces.append((t, seg)); t += (b - a) + gap
voice_end = round(t, 3)
TOTAL = round(round((voice_end + 0.25 + S["endHold"]) * FPS) / FPS, 4)

def at(n, x):
    for pn, a, b, t0 in place:
        if pn == n and a - 0.1 <= x <= b + 0.1:
            return round(t0 + max(0.0, x - a), 3)
    raise SystemExit(f"mark {n}@{x} is outside the voice segments")

ev = {k: at(*v) for k, v in S["marks"].items()}
ev["end"] = round(voice_end + 0.25, 3)
if S["lift"]:
    ev["lift0"], ev["lift1"] = ev[S["lift"][0]], ev[S["lift"][1]]

buf = np.zeros(int(TOTAL * SR), np.float32)
for t0, seg in pieces:
    i = int(t0 * SR); buf[i:i + len(seg)] += seg[: len(buf) - i]
raw = W + f"voice_raw{S['out']}.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", raw], input=buf.tobytes(), check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=7", "-ar", "48000", P + f"public/voice{S['out']}.wav"], check=True)

# ---------- shots ----------
shots, prev = [], 0.0
for mk, src, ss, z, sp in S["shots"]:
    if isinstance(mk, str) and mk.startswith("+"):
        t0 = round(prev + float(mk[1:]), 3)
    else:
        t0 = ev[mk] if isinstance(mk, str) else mk
    shots.append(dict(t0=t0, src=src, ss=ss, z=z, sp=sp)); prev = t0
shots[0]["t0"] = 0.0
for k in range(len(shots) - 1):
    assert shots[k + 1]["t0"] > shots[k]["t0"] + 0.3, f"shot {k} too short"

cmds, names = [], []
os.makedirs(W + f"piecesV{R}", exist_ok=True)
for k, s in enumerate(shots):
    t1 = shots[k + 1]["t0"] if k + 1 < len(shots) else TOTAL
    n = fr(t1) - fr(s["t0"]); s["nf"] = n
    out = f"{W}piecesV{R}/p{k:02d}.mp4"; names.append(out)
    if s["src"] is None:
        cmds.append(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0xFFFFFF:s=1080x1920:r={FPS}",
                     "-frames:v", str(n), "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-pix_fmt", "yuv420p", out])
        continue
    rng = [r for r in SAFE[s["src"]] if r[0] - 0.01 <= s["ss"] < r[1]]
    assert rng, f"shot {k}: in-point {s['ss']} of {os.path.basename(s['src'])} is not in a clean scene"
    avail = rng[0][1] - s["ss"] - 0.04
    need = (n + 1) / FPS * s["sp"]
    if need > avail:
        s["sp"] = round(avail / ((n + 1) / FPS), 3)
        print(f"  shot {k}: slowed to x{s['sp']} to stay inside its scene")
    chain = [PRE[KIND[s["src"]]]]
    if s["sp"] != 1.0:
        chain.append(f"setpts=(PTS-STARTPTS)/{s['sp']}")
    chain += [f"fps={FPS}",
              f"scale=2160:3840:flags=lanczos,zoompan=z='1+({s['z']}-1)*on/{max(n,1)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps={FPS}",
              GRADE, "setsar=1,format=yuv420p"]
    cmds.append(["ffmpeg", "-v", "error", "-y", "-ss", str(s["ss"]), "-t", f"{min(avail, n / FPS / s['sp'] + 0.3):.3f}", "-i", s["src"],
                 "-vf", ",".join(chain) + ",tpad=stop_mode=clone:stop=30", "-frames:v", str(n), "-an",
                 "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-r", str(FPS), out])

from concurrent.futures import ThreadPoolExecutor
for i, r in enumerate(ThreadPoolExecutor(3).map(lambda c: subprocess.run(c, capture_output=True, text=True), cmds)):
    if r.returncode: print("piece", i, r.stderr[-300:])
open(W + f"piecesV{R}.txt", "w").write("".join(f"file '{x}'\n" for x in names))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", W + f"piecesV{R}.txt", "-c", "copy",
                P + f"public/base{S['out']}.mp4"], check=True)

cuts = [round(fr(s["t0"]) / FPS, 4) for s in shots]
u1 = [[round(fr(s["t0"]) / FPS, 4), round((fr(s["t0"]) + s["nf"]) / FPS, 4)] for s in shots if s["src"] == U1]
json.dump(dict(fps=FPS, total=TOTAL, voiceEnd=voice_end, ev=ev, cuts=cuts, u1=u1),
          open(P + f"src/timeline{S['out']}.json", "w"), indent=1)
print(R, "total", TOTAL, "voice end", voice_end, "marks", ev)
for s in shots:
    print(f"  {s['t0']:6.2f} {s['nf']/FPS:5.2f}s {os.path.basename(s['src']) if s['src'] else 'END'} @{s['ss']} x{s['sp']}")
