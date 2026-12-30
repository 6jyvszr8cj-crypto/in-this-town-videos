#!/bin/bash
# renders the whole film in parallel chunks -> build/video.mp4 (video only)
cd "$(dirname "$0")"; N=$(node -e 'console.log(Math.round(JSON.parse(require("fs").readFileSync("../build/sfx.json")).total*30))'); C=600; export CRF=${CRF:-20} PRESET=${PRESET:-medium}
seq 0 $C $((N-1)) | xargs -P4 -I{} bash -c 'f=$(printf ../build/seg/%06d.mp4 {}); e=$(({}+'$C')); [ $e -gt '$N' ] && e='$N'; [ -s $f ] || { node render.js seg /tmp/seg_{}.mp4 {} $e >/dev/null 2>/tmp/seg_{}.err && mv /tmp/seg_{}.mp4 $f; }'
ls ../build/seg/*.mp4 | sed "s/.*seg\//file 'seg\//;s/$/'/" > ../build/list.txt; ffmpeg -v error -y -f concat -safe 0 -i ../build/list.txt -c copy ../build/video.mp4; echo frames $N; ffprobe -v error -show_entries stream=nb_frames,duration -of csv=p=0 ../build/video.mp4
