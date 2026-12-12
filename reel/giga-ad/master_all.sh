set -e
cd /home/user/tools/gm/proj
for pair in "GigaAd:enova_reel1_giga_mall_extension" "ReelB:enova_reel2_walkthrough" "ReelC:enova_reel3_15s_hook"; do
  id=${pair%%:*}; name=${pair##*:}
  npx remotion render src/index.ts $id out/${id}_raw.mov --browser-executable=/opt/pw-browsers/chromium --concurrency=3 --codec=h264 --crf=12 --audio-codec=pcm-16 --log=error
  J=$(ffmpeg -hide_banner -i out/${id}_raw.mov -af loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  set -- $(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'])")
  ffmpeg -hide_banner -loglevel error -y -i out/${id}_raw.mov -af "loudnorm=I=-14:TP=-1.5:LRA=7:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:linear=true,alimiter=limit=0.85:attack=2:release=60:level=disabled,aresample=48000" \
    -c:v libx264 -profile:v high -preset slow -b:v 11M -maxrate 15M -bufsize 22M -pix_fmt yuv420p -r 30 -c:a aac -b:a 256k -ar 48000 -movflags +faststart out/$name.mp4
  echo "$name $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$name.mp4)s $(ffmpeg -hide_banner -i out/$name.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tr -s ' ' | tr '\n' ' ')"
done
