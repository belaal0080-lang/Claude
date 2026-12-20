"""Photo dump v2 - continuous 'Droste' camera pull-back (reference: lukioh travel edit).
Every photo is a full-bleed 3:2 frame. On each half-beat the whole picture shrinks into a
spot on the next photo while that photo zooms out behind it. Stepped motion (3 frames/step),
film-scan grade.   usage: python3 build_v2.py <decoded_jpg_dir> <music> <out.mp4> [--crops sheet.jpg]"""
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw
SRC, MUSIC, OUT = sys.argv[1:4]
W, H, FPS = 1080, 1920, 24
FW, FH = 1080, 720                       # the 3:2 picture area
FY = (H - FH) // 2
SRC_SCALE = 3                            # photos kept at 3x frame res for the zoom
MUSIC_IN = 0.16                           # first reference reel's section of the song (its opening)
R = 0.27                                 # each photo sits at 27% inside the next one
# photo id, vertical crop centre (0-1) for tall photos / horizontal for wide ones, inset spot (x,y) in that photo
PHOTOS = [
 ("0330", .66, None), ("0390", .64, (.08,.10)), ("0143", .68, (.62,.08)), ("0225", .50, (.70,.03)),
 ("0646", .60, (.66,.10)), ("1436", .52, (.06,.10)), ("1584", .50, (.40,.06)), ("2467", .58, (.63,.08)),
 ("2939", .60, (.42,.03)), ("3164", .55, (.37,.30)), ("4015", .58, (.66,.06)), ("4362", .60, (.08,.06)),
 ("4574", .50, (.62,.10)), ("4946", .60, (.10,.06)), ("5185", .50, (.64,.06)), ("5981", .58, (.38,.06)),
 ("6706", .66, (.08,.08)), ("6890", .56, (.64,.08)),
]
HALF = 0.946                              # one photo per beat (was half-beat)
T0 = 0.284                                # first beat; last photo then lands on the drum lift at 16.37
END = 18.2                                # hold the last photo after the drums come in, then fade

def grade(a):                             # film-scan: teal/green cast, faded blacks, muted colour
    a = a.astype(np.float32) / 255
    l = a.mean(2, keepdims=True)
    a = l + (a - l) * 0.82
    sh = np.clip(1 - l * 1.8, 0, 1); hi = np.clip((l - .55) * 2.2, 0, 1)
    a = a + sh * np.array([-.012, .03, .022]) + hi * np.array([.03, .015, -.02]) + np.array([-.006, .012, .004])
    a = .07 + .89 * a
    a = np.clip(a, 0, 1) ** 1.04
    return (a * 255).astype(np.uint8)

def load(pid, c):
    im = Image.open(os.path.join(SRC, f"IMG_{pid}.jpg")).convert("RGB")
    w, h = im.size
    if h / w > 2 / 3:                     # taller than 3:2 -> crop vertically around c
        nh = int(w * 2 / 3); y = int(min(max(c * h - nh / 2, 0), h - nh)); im = im.crop((0, y, w, y + nh))
    else:
        nw = int(h * 3 / 2); x = int(min(max(c * w - nw / 2, 0), w - nw)); im = im.crop((x, 0, x + nw, h))
    im = im.resize((FW * SRC_SCALE, FH * SRC_SCALE), Image.LANCZOS)
    return Image.fromarray(grade(np.asarray(im)))

imgs = [load(p, c) for p, c, _ in PHOTOS]
spots = [s for _, _, s in PHOTOS[1:]] + [None]       # spots[k] = where photo k sits inside photo k+1

if "--crops" in sys.argv:
    sheet = Image.new("RGB", (6 * 360, 3 * 240))
    for i, im in enumerate(imgs):
        t = im.resize((360, 240)); d = ImageDraw.Draw(t)
        if spots[i - 1] if i else None:
            sx, sy = spots[i - 1]; d.rectangle([sx*360, sy*240, (sx+R)*360, (sy+R)*240], outline="yellow", width=2)
        d.text((4, 4), PHOTOS[i][0], fill="red"); sheet.paste(t, ((i % 6) * 360, (i // 6) * 240))
    sheet.save(sys.argv[sys.argv.index("--crops") + 1]); sys.exit()

def draw(canvas, img, x, y, s):
    """paste photo scaled to s*frame at frame-coords (x,y) top-left, clipped to frame"""
    w, h = FW * s, FH * s
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, FW), min(y + h, FH)
    if x1 - x0 < 1 or y1 - y0 < 1: return
    k = img.size[0] / w
    box = ((x0 - x) * k, (y0 - y) * k, (x1 - x) * k, (y1 - y) * k)
    ix0, iy0, ix1, iy1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    if ix1 - ix0 < 1 or iy1 - iy0 < 1: return
    canvas.paste(img.resize((ix1 - ix0, iy1 - iy0), Image.BICUBIC if s > .05 else Image.BOX, box=box), (ix0, iy0))

def render(k, c):
    """photo k drawn at scale c (1 -> full frame, R -> it has become photo k+1's inset)"""
    canvas = Image.new("RGB", (FW, FH))
    if k + 1 < len(imgs) and c < 1:
        sx, sy = spots[k]
        S = c / R                                         # photo k+1 scale
        fx, fy = sx / (1 - R) * FW, sy / (1 - R) * FH       # fixed point of the zoom
        ox, oy = fx * (1 - S), fy * (1 - S)
        draw(canvas, imgs[k + 1], ox, oy, S)
        px, py = ox + sx * FW * S, oy + sy * FH * S
    else:
        px, py = (FW - FW * c) / 2, (FH - FH * c) / 2
    s, j = c, k
    while j >= 0 and s * FW >= 3:                         # photo k and everything nested inside it
        draw(canvas, imgs[j], px, py, s)
        if j == 0: break
        sx, sy = spots[j - 1]; px += sx * FW * s; py += sy * FH * s; s *= R; j -= 1
    return canvas

ff = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}",
    "-r",str(FPS),"-i","-","-ss",str(MUSIC_IN),"-t",f"{END:.3f}","-i",MUSIC,
    "-vf","gblur=sigma=0.45,noise=alls=9:allf=t,vignette=PI/5,format=yuv420p",
    "-af",f"afade=t=out:st={END-0.7:.3f}:d=0.7,loudnorm=I=-14:TP=-1.5:LRA=11","-ar","48000",
    "-c:v","libx264","-preset","slow","-b:v","10M","-maxrate","12M","-bufsize","20M",
    "-c:a","aac","-b:a","256k","-shortest","-movflags","+faststart",OUT], stdin=subprocess.PIPE)
nfr = int(round(END * FPS))
for f in range(nfr):
    t = f / FPS
    if t < T0: k, c = 0, 1.0
    else:
        k = min(int((t - T0) / HALF), len(PHOTOS) - 1)
        if k == len(PHOTOS) - 1: c = 1.0
        else:
            n = HALF * FPS; fi = (t - T0 - k * HALF) * FPS
            p = min(1.0, (int(fi // 3) + 1) * 3 / n)          # stepped: new position every 3 frames
            e = 1 - (1 - p) ** 2.2                             # biggest jump on the beat, then settles
            c = R ** e
            if p >= 1.0: k, c = k + 1, 1.0
    frame = Image.new("RGB", (W, H)); frame.paste(render(k, c), (0, FY))
    ff.stdin.write(frame.tobytes())
ff.stdin.close(); ff.wait(); print("done", nfr, "frames", f"{END:.2f}s")
