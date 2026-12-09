"""Giga Mall Extension shops ad (Enova Properties): cut list, voice track and Remotion timeline."""
import json, os, subprocess, wave
import numpy as np

G = "/home/user/tools/gm/"
W = G + "work/"
P = G + "proj/"
FPS = 30
SR = 48000
LEAD = 0.45          # silence before the first word (opening hit lands at 0)
GAP = 0.28           # breath between voice lines
END_HOLD = 3.0       # end card stays after the last word

lines = json.load(open(W + "lines_e.json"))   # ElevenLabs v3 Urdu, marks from silences + Whisper
L = {l["i"]: l for l in lines}

# voice line start times
starts, t = {}, LEAD
for l in lines:
    starts[l["i"]] = round(t, 3)
    t += l["dur"] + GAP
voice_end = starts[6] + L[6]["dur"]

def m(i, k):            # absolute time of a named word mark in line i
    return round(starts[i] + L[i]["marks"][k], 3)

# ---------- sources ----------
FB2, FB3 = G + "fb/fb2_v.mp4", G + "fb/fb3_v.mp4"
AQ1, AQ2, AQ3 = G + "raw/aq1.mov", G + "raw/aq2.mov", G + "raw/aq3.mov"
I176, I178 = G + "raw/IMG_0176.mov", G + "raw/IMG_0178.mov"
CROP = {  # remove watermarks/logos at the top of third-party clips, keep 9:16
    "fb": "crop=946:1682:67:222",
    "aq": "crop=590:1050:65:230",
    "hlg": None,
}
KIND = {FB2: "fb", FB3: "fb", AQ1: "aq", AQ2: "aq", AQ3: "aq", I176: "hlg", I178: "hlg"}
TM = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0:param=0.3,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
GRADE = ("eq=contrast=1.05:saturation=1.12:gamma=0.99,"
         "colorbalance=rs=-0.015:bs=0.025:rm=0.03:gm=0.005:bm=-0.025:rh=0.02:bh=-0.01,"
         "unsharp=5:5:0.4:5:5:0")

# shot list: (cut time, source, source in-point, push-in end zoom)
# cuts land on words so picture changes with the voice
# in-points chosen inside single source scenes (scdet): no stray frames of other scenes/people at the edges
S = [
    (0.0,             FB3, 0.02, 1.10, 0.70),  # aerial: Giga Mall + the extension tower (scene 0-1.63)
    (m(1, "best"),    I178, 1.0, 1.07),        # "to location bhi behtareen" - golden street view of Giga Mall
    (starts[2],       FB2, 19.12, 1.06),       # "paish hai Giga Mall Extension" - 3D render (19.05-21.96)
    (m(2, "biggest"), AQ3, 5.57, 1.08, 0.64),  # "jarwan shehron ka sab se bara" - drone, blue sky (5.53-7.5)
    (starts[3],       FB2, 15.0, 1.06),        # "DHA, GT Road" - aerial road + mall (14.88-19.05)
    (m(3, "prime"),   I178, 4.4, 1.06),        # "prime location" - street level, Giga Mall frontage
    (m(3, "build"),   FB3, 6.05, 1.10),        # "aur tameer" - glass facade (5.57-9.18)
    (m(3, "tezi"),    FB3, 9.25, 1.08),        # "tezi se" - worker cutting (9.18-10.33)
    (m(3, "jari"),    FB3, 11.18, 1.08),       # "jari hai" - tiling (11.11-14.08)
    (starts[4],       I176, 0.4, 1.07),        # "ab apni dukaan book" - tower from the street
    (m(4, "pct"),     FB3, 15.40, 1.10, 0.62), # "sirf 25% down payment" - empty floor plate (15.12-16.92)
    (m(4, "easy"),    AQ2, 0.0, 1.08, 0.64),   # "baqi asaan aqsaat" - drone over the tower (0-1.23)
    (starts[5],       FB2, 11.86, 1.06),       # floors list - close aerial of the tower (11.81-14.88)
    (m(5, "limited"), AQ1, 2.16, 1.10),        # "sirf chand dukanein baqi" - crane tower (2.1-6.53)
    (starts[6],       AQ1, 6.58, 1.08, 0.88),  # "der na karein, aaj hi rabta" - top slab, workers (6.53-9.13)
    (m(6, "end"),     None, 0, 1.0),           # end card ("Enova Properties")
]
TOTAL = round(round((voice_end + END_HOLD) * FPS) / FPS, 4)

def fr(x): return int(round(x * FPS))

pieces = []
for k, shot in enumerate(S):
    t0, src, ss, z = shot[:4]
    sp = shot[4] if len(shot) > 4 else 1.0      # playback speed (<1 = slow motion)
    t1 = S[k + 1][0] if k + 1 < len(S) else TOTAL
    nf = fr(t1) - fr(t0)
    pieces.append(dict(k=k, src=src, ss=ss, z=z, sp=sp, nf=nf, t0=round(fr(t0) / FPS, 4)))

os.makedirs(W + "pieces", exist_ok=True)
cmds = []
for p in pieces:
    out = f"{W}pieces/p{p['k']:02d}.mp4"
    if p["src"] is None:
        cmds.append(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0x121110:s=1080x1920:r={FPS}",
                     "-frames:v", str(p["nf"]), "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-pix_fmt", "yuv420p", out])
        continue
    kind = KIND[p["src"]]
    chain = []
    if kind == "hlg":
        chain.append(TM)
    if CROP[kind]:
        chain.append(CROP[kind])
    if p["sp"] != 1.0:
        chain.append(f"setpts=(PTS-STARTPTS)/{p['sp']}")
    chain.append(f"fps={FPS}")
    n = p["nf"]
    chain.append(f"scale=2160:3840:flags=lanczos,zoompan=z='1+({p['z']}-1)*on/{max(n,1)}':"
                 f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps={FPS}")
    chain.append(GRADE)
    chain.append("setsar=1,format=yuv420p")
    dur = n / FPS / p["sp"] + 0.5
    cmds.append(["ffmpeg", "-v", "error", "-y", "-ss", str(p["ss"]), "-t", f"{dur:.3f}", "-i", p["src"],
                 "-vf", ",".join(chain) + ",tpad=stop_mode=clone:stop=30", "-frames:v", str(n), "-an",
                 "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-r", str(FPS), out])
json.dump(cmds, open(W + "piece_cmds.json", "w"))
open(W + "pieces.txt", "w").write("".join(f"file 'pieces/p{p['k']:02d}.mp4'\n" for p in pieces))

# ---------- voice track ----------
buf = np.zeros(int(TOTAL * SR), np.float32)
for l in lines:
    wv = wave.open(f"{W}e{l['i']}.wav")
    x = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
    i = int(starts[l["i"]] * SR)
    buf[i:i + len(x)] += x[: len(buf) - i]
wo = wave.open(W + "voice_raw.wav", "wb"); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(SR)
wo.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes()); wo.close()

# ---------- timeline for Remotion ----------
ev = dict(
    start=m(1, "start"), best=m(1, "best"),
    giga=m(2, "giga"), biggest=m(2, "biggest"),
    dha=m(3, "dha"), prime=m(3, "prime"), build=m(3, "build"),
    book=m(4, "book"), pct=m(4, "pct"), easy=m(4, "easy"),
    gf=m(5, "gf"), lg=m(5, "lg"), mezz=m(5, "mezz"), limited=m(5, "limited"),
    call=m(6, "call"), end=m(6, "end"),
)
cuts = [round(fr(s[0]) / FPS, 4) for s in S]
json.dump(dict(fps=FPS, total=TOTAL, voiceEnd=round(voice_end, 3), starts=starts, ev=ev, cuts=cuts),
          open(P + "src/timeline.json", "w"), indent=1)
print(f"total {TOTAL}s, voice ends {voice_end:.2f}s, {len(pieces)} shots")
for p in pieces:
    print(f"  {p['t0']:6.2f} {p['nf']/FPS:5.2f}s  {os.path.basename(p['src']) if p['src'] else 'END CARD'} @{p['ss']}")
print(json.dumps(ev))
