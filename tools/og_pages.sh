#!/bin/sh
# 페이지별 링크 미리보기 og-mbti.png·og-group.png·og-character.png·og-tarot.png 다시 만들기 (2026-11-21)
# 저장소 맨 위에서 python -m http.server 5173 을 켠 뒤 실행. 휴대폰 화면 재료는 tools/data/og_*.jpg
CHROME=${CHROME:-/opt/pw-browsers/chromium-1194/chrome-linux/chrome}
for k in mbti group character tarot; do
  "$CHROME" --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=1200,800 --virtual-time-budget=4000 --screenshot=og_full.png "http://localhost:${PORT:-5173}/tools/og_home.html#$k"
  python3 -c "from PIL import Image;Image.open('og_full.png').crop((0,0,1200,630)).convert('RGB').save('og-$k.png',optimize=True)" && rm og_full.png
done
