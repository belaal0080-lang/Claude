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
stages.append((8.80, None))             # breath
stages += [(t, ORDER[10 + i]) for i, t in enumerate(BEAT[9:17])]  # photos 11-18
stages.append((17.32, None))            # end breath, collapses to loop
END = 18.55
FLASH = {1.23, 9.75, 16.37}
BURST = {"0143", "1436", "3164", "4015", "6890"}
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
    if h > w:                                            # portrait -> 4:5
        nh = int(w * 5 / 4); y = (h - nh) // 2
        im = im.crop((0, y, w, y + nh)); bw, bh = W, int(W * 5 / 4)
    else:
        bw, bh = W, int(W * h / w) // 2 * 2
    im = im.resize((bw, bh), Image.LANCZOS)
    return Image.fromarray(grade(np.asarray(im)))

ff = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24",
    "-s",f"{W}x{H}","-r",str(FPS),"-i","-","-ss",str(MUSIC_IN),"-t",str(END),"-i",MUSIC,
    "-vf","noise=alls=7:allf=t,format=yuv420p","-af",f"afade=t=out:st={END-0.35}:d=0.35",
    "-c:v","libx264","-crf","17","-preset","slow","-c:a","aac","-b:a","256k","-shortest",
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
    nsteps = max(1, (n - 1) // 3)
    last = pid is None and si == len(stages) - 1
    for k in range(n):
        step = min(k // 3, nsteps)                       # stepped motion, 3 frames per step
        p = step / nsteps
        e = 1 - (1 - p) ** 2
        if pid and pid in BURST and k < 8 and (k // 2) % 2 == 1:   # flicker burst: alt crop
            z = 1.07; cw, ch = int(bw / z), int(bh / z)
            box = base.crop(((bw-cw)//2, (bh-ch)//2, (bw-cw)//2+cw, (bh-ch)//2+ch)).resize((bw, bh))
        else:
            box = base.copy()
        if prev is not None:
            s_end = 0.0 if last else 0.25
            s = 0.6 * (1 - e) + s_end * e if last else 0.6 * (s_end / 0.6) ** e
            iw = max(2, int(bw * s)); ih = max(2, int(iw * prev.size[1] / prev.size[0]))
            ih = min(ih, int(bh * 0.95)); iw = max(2, int(ih * prev.size[0] / prev.size[1])) if ih == int(bh*0.95) else iw
            cx = (0.5 + (tx - 0.5) * e) * bw; cy = (0.5 + (ty - 0.5) * e) * bh
            x = int(np.clip(cx - iw / 2, 0, bw - iw)); y = int(np.clip(cy - ih / 2, 0, bh - ih))
            box.paste(prev.resize((iw, ih), Image.LANCZOS), (x, y))
        frame = Image.new("RGB", (W, H), (0, 0, 0))
        frame.paste(box, (0, (H - bh) // 2))
        a = np.asarray(frame)
        if round(t0, 2) in FLASH and k < 3:          # flash on the photo only, bars stay black
            a = a.copy(); y0 = (H - bh) // 2
            a[y0:y0+bh] = np.clip(a[y0:y0+bh].astype(np.int16) + [70, 35, 12][k], 0, 255).astype(np.uint8)
        ff.stdin.write(a.tobytes())
        if k == n - 1 and pid: prev = box        # breath beats don't become insets
    print(f"stage {si:2d} {pid or 'BREATH':6s} t={t0:5.2f} frames={n}", flush=True)
ff.stdin.close(); ff.wait()
