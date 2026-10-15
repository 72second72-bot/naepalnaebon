#!/bin/sh
# og.png 다시 만들기: 저장소 맨 위에서 python -m http.server 5173 을 켠 뒤 실행 (창을 크게 찍고 1200x630으로 자름)
CHROME=${CHROME:-/opt/pw-browsers/chromium-1194/chrome-linux/chrome}
"$CHROME" --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=1200,800 --virtual-time-budget=4000 --screenshot=og_full.png http://localhost:5173/tools/og_main.html
python3 -c "from PIL import Image;Image.open('og_full.png').crop((0,0,1200,630)).convert('RGB').save('og.png',optimize=True)" && rm og_full.png
