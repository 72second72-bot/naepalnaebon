# -*- coding: utf-8 -*-
"""
오늘의 운세 이미지를 인스타그램(비즈니스/크리에이터 계정)에 게시 — Instagram Graph API
필요한 값(GitHub Secrets): IG_USER_ID, IG_ACCESS_TOKEN  → 없으면 아무것도 하지 않고 끝냄
이미지는 이미 배포된 https://…/today/insta.jpg 를 인스타 서버가 직접 가져감
"""
import os, sys, json, time, urllib.request, urllib.parse
from datetime import datetime, timedelta
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
uid=os.environ.get("IG_USER_ID",""); tok=os.environ.get("IG_ACCESS_TOKEN","")
if not uid or not tok:
    print("IG_USER_ID / IG_ACCESS_TOKEN 이 없어 건너뜀"); sys.exit(0)
import build_today as T
import ig
API="https://graph.facebook.com/v26.0"
d=(datetime.utcnow()+timedelta(hours=9)).date()
F=[T.fortune(d,b) for b in range(12)]
cnt={}
for b,f in enumerate(F):   # build_today와 같은 규칙으로 한 줄 문장 배정
    k=cnt.get(f["rel"],0); cnt[f["rel"]]=k+1
    L=T.T["short"][f["rel"]]; f["short"]=L[(T.seed(d,f["rel"])+k)%len(L)]
lines="\n".join(f'{T.ICON[b]} {T.ANIMALS[b]}띠 {T.star_text(f["total"])} {f["short"]}' for b,f in enumerate(F))
best=[T.ANIMALS[b] for b,f in enumerate(F) if f["total"]==max(x["total"] for x in F)]
care=[T.ANIMALS[b] for b,f in enumerate(F) if f["rel"]=="chung"]
caption=f"""📅 {d.month}월 {d.day}일 {T.WEEK[d.weekday()]}요일 오늘의 띠별 운세
오늘 가장 운 좋은 띠는 {"·".join(best)}띠 🍀{f" / 조심할 띠는 {'·'.join(care)}띠" if care else ""}

(★ 1점 · ☆ 0.5점)
{lines}

📩 {"·".join(best)}띠 친구에게 보내 주세요! 오늘 운이 좋대요
🔖 매일 아침 7시 30분에 올라와요. 팔로우하고 받아 보세요
👉 넘겨서 년생별 운세도 확인하세요 · 내 사주 무료 풀이는 프로필 링크에서

#오늘의운세 #띠별운세 #무료운세 #운세 #사주 #내팔내본"""
# GitHub 예약 실행은 늦거나 빠질 수 있어 아침에 여러 번 돌림 → 이미 올렸거나 오늘 이미지가 아직이면 건너뜀
head=f"📅 {d.month}월 {d.day}일 {T.WEEK[d.weekday()]}요일 오늘의 띠별 운세"
if any(c.startswith(head) for c in ig.recent_captions()):
    print("오늘 운세는 이미 올렸어요, 건너뜀"); sys.exit(0)
import urllib.request
import time
for _ in range(40):   # 방금 만든 오늘 페이지가 배포될 때까지 최대 10분 기다림
    page=urllib.request.urlopen(f"https://naepalnaebon.vercel.app/today/?t={int(time.time())}",timeout=30).read().decode("utf-8")
    if f"{d.month}월 {d.day}일" in page: break
    time.sleep(15)
else:
    print("오늘 운세 페이지가 아직 배포 전이라 다음 실행 때 올림"); sys.exit(0)
site="https://naepalnaebon.vercel.app/today/"
v=d.strftime("%Y%m%d")
# 1장 띠별 + 2~5장 년생별 (넘겨 보기)
print("게시물", ig.publish([f"{site}insta.jpg?d={v}"]+[f"{site}insta_{k}.jpg?d={v}" for k in range(2,6)],caption))
try: print("스토리", ig.publish([f"{site}insta-story.jpg?d={v}"],story=True))
except Exception as e: print("스토리 실패(게시물은 올라감):",e)
