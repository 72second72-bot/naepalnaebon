# 홈 화면 앱(PWA) 아이콘 만들기 (2026-12-31 민수님 'PWA 만들기')
# icon-maskable-512.png: 안드로이드가 아이콘을 동그라미·둥근 네모로 잘라도 글자가 안 잘리게
#   빈틈 없이 꽉 찬 빨강 그라데이션(#E5484D→#C2185B) + 가운데 80% 안에 '내팔/내본' (icon-512.png와 같은 색)
# 실행: python tools/pwa_assets.py
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "tools", "fonts", "Pretendard-ExtraBold.ttf")


def gradient(n, a=(229, 72, 77), b=(194, 24, 91)):
    im = Image.new("RGB", (n, n))
    px = im.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return im


def maskable(n=512):
    im = gradient(n)
    d = ImageDraw.Draw(im)
    size = round(n * 0.25)                       # 두 줄 글자가 가운데 약 58% 안에 들어오는 크기
    f = ImageFont.truetype(FONT, size)
    lines = [("내팔", (255, 255, 255)), ("내본", (255, 214, 222))]
    gap = round(size * 0.10)
    boxes = [d.textbbox((0, 0), t, font=f) for t, _ in lines]
    hs = [b[3] - b[1] for b in boxes]
    y = (n - (sum(hs) + gap)) / 2
    for (t, c), b, h in zip(lines, boxes, hs):
        w = b[2] - b[0]
        d.text(((n - w) / 2 - b[0], y - b[1]), t, font=f, fill=c)
        y += h + gap
    return im


if __name__ == "__main__":
    out = os.path.join(ROOT, "icon-maskable-512.png")
    maskable(512).save(out, optimize=True)
    print("saved", out)
