"""Giga Mall Extension shops ad (Gulf Properties): cut list, voice track and Remotion timeline."""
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

lines = json.load(open(W + "lines_t.json"))
L = {l["i"]: l for l in lines}

# voice line start times
starts, t = {}, LEAD
for l in lines:
    starts[l["i"]] = round(t, 3)
    t += l["dur"] + GAP
voice_end = starts[6] + L[6]["dur"]

def w(i, k):            # absolute time of word k in line i
    return round(starts[i] + L[i]["words"][k][1], 3)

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
S = [
    (0.0,        FB3, 0.15, 1.10),   # aerial: Giga Mall + the extension tower
    (w(1, 5),    I178, 1.0, 1.07),   # "to location bhi behtareen" - golden street view of Giga Mall
    (starts[2],  FB2, 19.0, 1.06),   # "paish hai Giga Mall Extension" - 3D render of the finished tower
    (w(2, 5),    AQ3, 4.9, 1.08),    # "jarwan shehron ka sab se bara" - drone, blue sky, cranes
    (starts[3],  FB2, 15.1, 1.06),   # "DHA, GT Road" - aerial road + mall
    (w(3, 9),    FB3, 6.05, 1.10),   # "aur tameer" - glass facade going up
    (w(3, 11),   FB3, 9.1, 1.08),    # "tezi se" - worker cutting
    (w(3, 13),   FB3, 11.05, 1.08),  # "jari hai" - tiling
    (starts[4],  I176, 0.4, 1.07),   # "ab apni dukaan book" - tower from the street
    (w(4, 5),    FB3, 15.0, 1.10),   # "sirf 25% down payment" - empty floor plate (your shop)
    (w(4, 11),   AQ2, 0.2, 1.08),    # "baqi asaan aqsaat" - drone over the tower
    (starts[5],  FB2, 12.0, 1.06),   # floors list - close aerial of the tower
    (w(5, 8),    AQ1, 2.2, 1.10),    # "sirf chand dukanein baqi" - top slab, cranes
    (starts[6],  FB2, 5.0, 1.08),    # "aaj hi rabta" - hero drone
    (w(6, 4),    None, 0, 1.0),      # end card ("Gulf Properties")
]
TOTAL = round(round((voice_end + END_HOLD) * FPS) / FPS, 4)

def fr(x): return int(round(x * FPS))

pieces = []
for k, (t0, src, ss, z) in enumerate(S):
    t1 = S[k + 1][0] if k + 1 < len(S) else TOTAL
    nf = fr(t1) - fr(t0)
    pieces.append(dict(k=k, src=src, ss=ss, z=z, nf=nf, t0=round(fr(t0) / FPS, 4)))

os.makedirs(W + "pieces", exist_ok=True)
cmds = []
for p in pieces:
    out = f"{W}pieces/p{p['k']:02d}.mp4"
    if p["src"] is None:
        cmds.append(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0xD6AC6B:s=1080x1920:r={FPS}",
                     "-frames:v", str(p["nf"]), "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-pix_fmt", "yuv420p", out])
        continue
    kind = KIND[p["src"]]
    chain = []
    if kind == "hlg":
        chain.append(TM)
    if CROP[kind]:
        chain.append(CROP[kind])
    chain.append(f"fps={FPS}")
    n = p["nf"]
    chain.append(f"scale=2160:3840:flags=lanczos,zoompan=z='1+({p['z']}-1)*on/{max(n,1)}':"
                 f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps={FPS}")
    chain.append(GRADE)
    chain.append("setsar=1,format=yuv420p")
    dur = n / FPS + 0.5
    cmds.append(["ffmpeg", "-v", "error", "-y", "-ss", str(p["ss"]), "-t", f"{dur:.3f}", "-i", p["src"],
                 "-vf", ",".join(chain) + ",tpad=stop_mode=clone:stop=30", "-frames:v", str(n), "-an",
                 "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-r", str(FPS), out])
json.dump(cmds, open(W + "piece_cmds.json", "w"))
open(W + "pieces.txt", "w").write("".join(f"file 'pieces/p{p['k']:02d}.mp4'\n" for p in pieces))

# ---------- voice track ----------
buf = np.zeros(int(TOTAL * SR), np.float32)
for l in lines:
    wv = wave.open(f"{W}t{l['i']}.wav")
    x = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
    i = int(starts[l["i"]] * SR)
    buf[i:i + len(x)] += x[: len(buf) - i]
wo = wave.open(W + "voice_raw.wav", "wb"); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(SR)
wo.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes()); wo.close()

# ---------- timeline for Remotion ----------
ev = dict(
    start=w(1, 0), best=w(1, 5),
    giga=w(2, 2), biggest=w(2, 5),
    dha=w(3, 0), prime=w(3, 7), build=w(3, 9),
    book=w(4, 0), pct=w(4, 5), easy=w(4, 11),
    lg=w(5, 0), mg=w(5, 2), third=w(5, 5), limited=w(5, 8),
    call=w(6, 0), end=w(6, 4),
)
cuts = [round(fr(s[0]) / FPS, 4) for s in S]
json.dump(dict(fps=FPS, total=TOTAL, voiceEnd=round(voice_end, 3), starts=starts, ev=ev, cuts=cuts),
          open(P + "src/timeline.json", "w"), indent=1)
print(f"total {TOTAL}s, voice ends {voice_end:.2f}s, {len(pieces)} shots")
for p in pieces:
    print(f"  {p['t0']:6.2f} {p['nf']/FPS:5.2f}s  {os.path.basename(p['src']) if p['src'] else 'END CARD'} @{p['ss']}")
print(json.dumps(ev))
