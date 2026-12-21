"""Stop-motion vlog edit: every source frame held 4 frames (6 img/s at 24fps), 1.5x time,
hard cuts on the beat.  usage: python3 build.py <clips_dir> <music_or_reference.mp4> <out.mp4>"""
import sys, os, subprocess, numpy as np
CLIPS, MUSIC, OUT = sys.argv[1:4]
W, H, FPS, HOLD, ADV = 1080, 1920, 24, 4, 0.25        # 4 frames per image, +0.25s source per image
FILES = {"car": "A6C90BB3.mp4", "mall": "IMG_9347.mov", "couple": "IMG_9348.mov",
         "fit": "IMG_9867.mov", "food": "IMG_9862.mov", "eat": "IMG_9865.mov"}
# (clip, source start s, number of images). 3 images = one beat (0.5s)
SHOTS = [("car",0.0,4), ("car",2.2,3), ("car",4.2,3),
         ("mall",0.0,3), ("mall",2.4,3), ("mall",5.0,3),
         ("couple",0.1,3), ("couple",1.4,3),
         ("fit",0.0,3), ("fit",1.6,2), ("fit",2.8,1), ("fit",4.6,3),
         ("food",0.0,2), ("food",1.3,1), ("food",2.4,2), ("food",3.6,1), ("food",4.3,3),
         ("eat",0.0,3), ("eat",0.9,3), ("eat",1.6,3),
         ("car",3.0,3), ("couple",0.9,4), ("fit",5.0,5)]
n_img = sum(s[2] for s in SHOTS); END = n_img * HOLD / FPS

def grab(path, t):
    out = subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{t:.3f}","-i",path,"-frames:v","1",
        "-vf",f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
              "eq=contrast=1.04:saturation=1.05,colorbalance=rh=.03:bh=-.03",
        "-f","rawvideo","-pix_fmt","rgb24","-"], capture_output=True).stdout
    return out if len(out) == W*H*3 else None

ff = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}",
    "-r",str(FPS),"-i","-","-i",MUSIC,"-map","0:v","-map","1:a","-t",f"{END:.3f}",
    "-af",f"afade=t=out:st={END-0.3:.3f}:d=0.3,loudnorm=I=-14:TP=-1.5:LRA=11","-ar","48000",
    "-c:v","libx264","-preset","slow","-crf","18","-pix_fmt","yuv420p",
    "-c:a","aac","-b:a","256k","-movflags","+faststart",OUT], stdin=subprocess.PIPE)
last = None
for clip, t0, n in SHOTS:
    path = os.path.join(CLIPS, FILES[clip])
    for j in range(n):
        img = grab(path, t0 + j * ADV) or last          # past the end of a clip: hold the last image
        for _ in range(HOLD): ff.stdin.write(img)
        last = img
ff.stdin.close(); ff.wait(); print(f"{len(SHOTS)} shots, {n_img} images, {END:.2f}s")
