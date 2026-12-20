"""Zoom-out photo-dump reel (recursive picture-in-picture), Siargao-reference style.
usage: python3 build.py <decoded_jpg_dir> <music_file> <out.mp4>"""
import sys, os, subprocess, numpy as np
from PIL import Image
SRC, MUSIC, OUT = sys.argv[1:4]
W, H, FPS = 1080, 1920, 24
MUSIC_IN = 0.16          # reference reel audio = song from 0.16s
ORDER = ["0330","0390","0143","0225","0646","1436","1584","2467","2939","3164",
         "4015","4362","4574","4946","5185","5981","6706","6890"]
BEAT = [1.23,2.18,3.12,4.08,5.02,5.97,6.91,7.86,8.80,9.75,10.69,11.64,12.59,13.54,14.49,15.43,16.37,17.32]
# stage list: (start_time, photo id or None for a black "breath" beat)
cuts = [0.0, 0.52] + BEAT[:8]          # photos 1-10
stages = [(t, ORDER[i]) for i, t in enumerate(cuts)]
stages += [(t, ORDER[10 + i]) for i, t in enumerate(BEAT[9:17])]  # photos 11-18
stages.append((17.32, None))            # end breath, collapses to loop
END = 18.55
FLASH = {16.37}
FOCUS_X = {"0225": 0.50, "1584": 0.56}    # where the people are in the wide shots
TARGETS = [(0.74,0.20),(0.50,0.18),(0.26,0.20),(0.72,0.24),(0.30,0.22)]   # drift into the sky, off faces

def grade(a):
    a = a.astype(np.float32) / 255
    l = a.mean(2, keepdims=True)
    hi = np.clip((l - .5) * 2, 0, 1); sh = np.clip(1 - l * 2.2, 0, 1)
    a = a + hi * np.array([.035, .012, -.03]) + sh * np.array([-.01, .022, .0])
    a = .055 + .93 * a                                   # lifted blacks
    a = l + (a - l) * 1.06
    return (np.clip(a, 0, 1) * 255).astype(np.uint8)

def load(pid):
    im = Image.open(os.path.join(SRC, f"IMG_{pid}.jpg")).convert("RGB")
    w, h = im.size
    bw, bh = W, int(W * 5 / 4)                           # every photo: same 4:5 frame
    if h / w >= 5 / 4:
        nh = int(w * 5 / 4); y = (h - nh) // 2
        im = im.crop((0, y, w, y + nh))
    else:
        nw = int(h * 4 / 5); cx = FOCUS_X.get(pid, 0.5) * w
        x = int(min(max(cx - nw / 2, 0), w - nw))
        im = im.crop((x, 0, x + nw, h))
    im = im.resize((bw, bh), Image.LANCZOS)
    return Image.fromarray(grade(np.asarray(im)))

ff = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24",
    "-s",f"{W}x{H}","-r",str(FPS),"-i","-","-ss",str(MUSIC_IN),"-t",str(END),"-i",MUSIC,
    "-vf","noise=alls=7:allf=t,format=yuv420p","-af",f"afade=t=out:st={END-0.35}:d=0.35,loudnorm=I=-14:TP=-1.5:LRA=11","-ar","48000",
    "-c:v","libx264","-preset","slow","-b:v","10M","-maxrate","12M","-bufsize","20M","-c:a","aac","-b:a","256k","-shortest",
    "-movflags","+faststart",OUT], stdin=subprocess.PIPE)

prev = None              # previous stage's last box image (contains its own inset)
total = int(round(END * FPS))
for si, (t0, pid) in enumerate(stages):
    t1 = stages[si + 1][0] if si + 1 < len(stages) else END
    f0, f1 = int(round(t0 * FPS)), int(round(t1 * FPS)) if si + 1 < len(stages) else total
    n = f1 - f0
    base = load(pid) if pid else Image.new("RGB", (W, int(W * 5 / 4)), (0, 0, 0))
    bw, bh = base.size
    tx, ty = TARGETS[si % len(TARGETS)] if pid else (0.5, 0.5)
    last = pid is None and si == len(stages) - 1
    def comp(p):
        """box at stage progress p (0..1): previous frame shrinks from full size into the inset"""
        box = base.copy()
        if prev is None: return box
        e = 1 - (1 - p) ** 2.2                                   # ease-out, gentle start
        s_end = 0.02 if last else 0.27
        sc = np.exp(np.log(s_end) * e)                           # 1.0 -> s_end, constant zoom speed in log space
        iw = max(2, int(round(bw * sc))); ih = max(2, int(round(bh * sc)))
        cx = (0.5 + (tx - 0.5) * e) * bw; cy = (0.5 + (ty - 0.5) * e) * bh
        x = int(round(np.clip(cx - iw / 2, 0, bw - iw))); y = int(round(np.clip(cy - ih / 2, 0, bh - ih)))
        box.paste(prev.resize((iw, ih), Image.BICUBIC), (x, y))
        return box
    for k in range(n):
        if prev is not None and k < 10:                          # motion blur while it moves fast
            subs = [np.asarray(comp((k + j / 6) / n), np.float32) for j in range(3)]   # 180-degree shutter
            box = Image.fromarray((sum(subs) / 3).astype(np.uint8))
        else:
            box = comp(k / n)
        frame = Image.new("RGB", (W, H), (0, 0, 0))
        frame.paste(box, (0, (H - bh) // 2))
        a = np.asarray(frame)
        if round(t0, 2) in FLASH and k < 3:          # flash on the photo only, bars stay black
            a = a.copy(); y0 = (H - bh) // 2
            a[y0:y0+bh] = np.clip(a[y0:y0+bh].astype(np.int16) + [40, 18, 6][k], 0, 255).astype(np.uint8)
        ff.stdin.write(a.tobytes())
        if k == n - 1 and pid: prev = box        # breath beats don't become insets
    print(f"stage {si:2d} {pid or 'BREATH':6s} t={t0:5.2f} frames={n}", flush=True)
ff.stdin.close(); ff.wait()
