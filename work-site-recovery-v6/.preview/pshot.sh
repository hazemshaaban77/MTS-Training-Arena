#!/bin/bash
# usage: pshot.sh OUT.png "query"  -> 390x780 phone-sized iframe, cropped
google-chrome --headless --no-sandbox --disable-gpu --disable-webgl --disable-3d-apis --window-size=600,867 --virtual-time-budget=7000 --screenshot="$1.tmp.png" "http://localhost:5199/phone.html?$2" >/dev/null 2>&1
python3 - "$1" <<'PY' 2>/dev/null || cp "$1.tmp.png" "$1"
import sys
from PIL import Image
im=Image.open(sys.argv[1]+'.tmp.png'); im.crop((0,0,390,780)).save(sys.argv[1])
PY
rm -f "$1.tmp.png"
