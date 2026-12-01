#!/bin/bash
# usage: .preview/shot.sh OUT.png WIDTHxVIEWPORT_HEIGHT "query"   (run with vite already serving on :5199 in the SAME bash call)
# headless Chrome loses ~87px of height to browser chrome: this script adds it, so pass the viewport height you want.
W=${2%x*}; H=$(( ${2#*x} + 87 ))
google-chrome --headless --no-sandbox --disable-gpu --disable-webgl --disable-3d-apis --window-size=$W,$H --virtual-time-budget=7000 --screenshot="$1" "http://localhost:5199/h2.html?$3" >/dev/null 2>&1
