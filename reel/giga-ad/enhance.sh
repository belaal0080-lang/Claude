#!/bin/bash
# enhance the client voice notes: declip, rumble cut, RNNoise denoise, EQ (less box, more presence), compression, soft gate, limiter
cd /home/user/tools/gm/notes
for n in n1 n2 n3; do ffmpeg -v error -y -i $n.m4a -af "aresample=48000,adeclip=w=55:o=75,highpass=f=75:p=2,arnndn=m=/home/user/tools/gm/models/sh.rnnn:mix=0.6,equalizer=f=170:t=q:w=1.0:g=1.5,equalizer=f=330:t=q:w=1.3:g=-3,equalizer=f=900:t=q:w=1.6:g=-1,equalizer=f=3200:t=q:w=1.3:g=2.5,highshelf=f=8000:g=1.5,equalizer=f=6800:t=q:w=2:g=-1.5,acompressor=threshold=-24dB:ratio=2.8:attack=6:release=100:knee=4:makeup=2.6,agate=threshold=0.006:ratio=1.8:range=0.3:attack=8:release=180,alimiter=limit=0.89:attack=3:release=50:level=disabled" -ar 48000 -c:a pcm_s24le ${n}_e.wav; done
