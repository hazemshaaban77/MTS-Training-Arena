#!/bin/bash
# usage: ovf.sh WxH "query"  -> prints "win ... docScroll ..." line (vite must be running)
W=${1%x*}; H=$(( ${1#*x} + 87 ))
google-chrome --user-data-dir=$(mktemp -d) --headless --no-sandbox --disable-gpu --disable-webgl --disable-3d-apis --window-size=$W,$H --virtual-time-budget=8000 --dump-dom "http://localhost:5199/h2.html?$2" 2>/dev/null | grep -o 'win [0-9x]* docScroll [0-9]* bodyScroll [0-9]*' | head -1
