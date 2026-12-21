"""Stop-motion vlog edit: every source frame held 4 frames (6 img/s at 24fps), 1.5x time,
hard cuts on the beat.  usage: python3 build.py <clips_dir> <music_or_reference.mp4> <out.mp4>"""
import sys, os, subprocess, numpy as np
CLIPS, MUSIC, OUT = sys.argv[1:4]
W, H, FPS, HOLD, ADV = 1080, 1920, 24, 4, 0.25        # 4 frames per image, +0.25s source per image
FILES = {"car": "A6C90BB3.mp4", "mall": "IMG_9347.mov", "couple": "IMG_9348.mov",
         "fit": "IMG_9867.mov", "food": "IMG_9862.mov", "eat": "IMG_9865.mov",
         "sofa_him": "SR_2156.mov", "sofa_her": "SR_2232.mov"}
BEAT, B0 = 0.5084, 0.59          # reference track: beat length and first beat
LOOP_A, LOOP_B = B0, B0 + 16 * BEAT   # music = [0, LOOP_B] + [LOOP_A, end]: one 16-beat loop, seam on a beat
# (clip, source start s, length in beats). Cuts are placed on the beat grid, then snapped to the 6 img/s grid.
FIRST = ("car", 0.0)             # opener runs until the first beat
SHOTS = [("car",2.2,1), ("car",4.2,1),
         ("mall",0.0,1), ("mall",2.4,1), ("mall",5.0,1),
         ("couple",0.1,1), ("couple",1.4,1),
         ("fit",0.0,1), ("fit",1.6,.5), ("fit",2.8,.5), ("fit",4.6,1),
         ("food",0.0,.5), ("food",1.3,.5), ("food",2.4,.5), ("food",3.6,.5), ("food",4.3,1),
         ("eat",0.0,1), ("eat",0.9,1), ("eat",1.6,1),
         # ---- music loop seam (beat 16): the new sofa clips start here
         ("sofa_her",0.0,1), ("sofa_her",2.5,1), ("sofa_her",4.0,1),
         ("sofa_him",0.0,1), ("sofa_him",2.6,1), ("sofa_him",4.5,1),
         ("sofa_her",7.4,.5), ("sofa_her",8.4,.5), ("sofa_him",5.8,1), ("sofa_her",9.2,.5),
         ("mall",3.6,.5), ("car",3.0,1), ("couple",2.0,1),
         ("food",2.0,.5), ("eat",0.4,.5), ("sofa_him",1.4,1), ("sofa_her",5.8,1),
         ("couple",0.9,1), ("fit",5.0,2)]
MUSIC_LEN = LOOP_B + (10.74 - LOOP_A)
plan, t, prev = [], 0.0, 0
bounds = [round(B0 * 6)]
acc = 0.0
for _, _, nb in SHOTS:
    acc += nb; bounds.append(round((B0 + acc * BEAT) * 6))
bounds[-1] = min(bounds[-1], int(MUSIC_LEN * 6))
sizes = [bounds[0]] + [bounds[i] - bounds[i-1] for i in range(1, len(bounds))]
SEQ = [(FIRST[0], FIRST[1], sizes[0])] + [(c, t0, n) for (c, t0, _), n in zip(SHOTS, sizes[1:])]
n_img = sum(n for *_, n in SEQ); END = n_img * HOLD / FPS

def grab(path, t):
    out = subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{t:.3f}","-i",path,"-frames:v","1",
        "-vf",f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
              "eq=contrast=1.04:saturation=1.05,colorbalance=rh=.03:bh=-.03",
        "-f","rawvideo","-pix_fmt","rgb24","-"], capture_output=True).stdout
    return out if len(out) == W*H*3 else None

ff = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}",
    "-r",str(FPS),"-i","-","-i",MUSIC,"-i",MUSIC,"-t",f"{END:.3f}",
    "-filter_complex",f"[1:a]atrim=0:{LOOP_B:.4f},asetpts=N/SR/TB[a1];[2:a]atrim={LOOP_A:.4f},asetpts=N/SR/TB[a2];"
                      f"[a1][a2]acrossfade=d=0.02:c1=tri:c2=tri,afade=t=out:st={END-0.3:.3f}:d=0.3,"
                      "loudnorm=I=-14:TP=-1.5:LRA=11[a]",
    "-map","0:v","-map","[a]","-ar","48000",
    "-c:v","libx264","-preset","slow","-crf","18","-pix_fmt","yuv420p",
    "-c:a","aac","-b:a","256k","-movflags","+faststart",OUT], stdin=subprocess.PIPE)
last = None
for clip, t0, n in SEQ:
    path = os.path.join(CLIPS, FILES[clip])
    for j in range(n):
        img = grab(path, t0 + j * ADV) or last          # past the end of a clip: hold the last image
        for _ in range(HOLD): ff.stdin.write(img)
        last = img
ff.stdin.close(); ff.wait(); print(f"{len(SEQ)} shots, {n_img} images, {END:.2f}s")
