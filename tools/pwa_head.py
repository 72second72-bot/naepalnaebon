# 홈 화면 앱(PWA) 머리 태그 넣기 (2026-12-31 민수님 'PWA 만들기')
# 모든 페이지 <head>의 apple-touch-icon 줄 바로 뒤에 manifest 링크·아이폰 앱 이름 태그를 넣음(이미 있으면 건너뜀).
# 새로 만드는 페이지는 tools/build_pages.py 머리 틀(HEAD_PWA)에 같은 줄이 있어 저절로 들어감.
# 실행: python tools/pwa_head.py   (몇 번 돌려도 같음)
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = ("인수인계파일", "tools", "promo", "tests", "tistory", "node_modules", ".git", ".claude")
HEAD_PWA = ('<link rel="manifest" href="/manifest.webmanifest">'
            '<meta name="apple-mobile-web-app-title" content="내팔내본">'
            '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">')
ICON_RE = re.compile(r'(<link rel="apple-touch-icon" href="[^"]*apple-touch-icon\.png\?v=3">)')


def run():
    done = skipped = nohook = 0
    for d, dirs, files in os.walk(ROOT):
        rel = os.path.relpath(d, ROOT)
        if rel != "." and rel.split(os.sep)[0] in SKIP:
            dirs[:] = []
            continue
        for f in files:
            if not f.endswith(".html"):
                continue
            p = os.path.join(d, f)
            s = open(p, encoding="utf-8").read()
            if 'rel="manifest"' in s:
                skipped += 1
                continue
            if not ICON_RE.search(s):
                nohook += 1
                continue
            s = ICON_RE.sub(lambda m: m.group(1) + HEAD_PWA, s, count=1)
            if 'name="theme-color"' not in s:
                s = s.replace(HEAD_PWA, HEAD_PWA + '<meta name="theme-color" content="#D6304B">', 1)
            open(p, "w", encoding="utf-8").write(s)
            done += 1
    print(f"넣음 {done} · 이미 있음 {skipped} · 아이콘 줄 없음 {nohook}")


if __name__ == "__main__":
    run()
