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
API="https://graph.facebook.com/v26.0"
d=(datetime.utcnow()+timedelta(hours=9)).date()
F=[T.fortune(d,b) for b in range(12)]
cnt={}
for b,f in enumerate(F):   # build_today와 같은 규칙으로 한 줄 문장 배정
    k=cnt.get(f["rel"],0); cnt[f["rel"]]=k+1
    L=T.T["short"][f["rel"]]; f["short"]=L[(T.seed(d,f["rel"])+k)%len(L)]
lines="\n".join(f'{T.ICON[b]} {T.ANIMALS[b]}띠 {"★"*f["total"]}{"☆"*(5-f["total"])} {f["short"]}' for b,f in enumerate(F))
best=[T.ANIMALS[b] for b,f in enumerate(F) if f["total"]==max(x["total"] for x in F)]
care=[T.ANIMALS[b] for b,f in enumerate(F) if f["rel"]=="chung"]
caption=f"""📅 {d.month}월 {d.day}일 {T.WEEK[d.weekday()]}요일 오늘의 띠별 운세
오늘 가장 운 좋은 띠는 {"·".join(best)}띠 🍀{f" / 조심할 띠는 {'·'.join(care)}띠" if care else ""}

{lines}

📩 {"·".join(best)}띠 친구에게 보내 주세요! 오늘 운이 좋대요
🔖 매일 아침 7시 30분에 올라와요. 팔로우하고 받아 보세요
👉 년생별 자세한 운세 · 내 사주 무료 풀이는 프로필 링크에서

#오늘의운세 #띠별운세 #무료운세 #운세 #사주 #내팔내본"""
def call(path,params):
    data=urllib.parse.urlencode({**params,"access_token":tok}).encode()
    with urllib.request.urlopen(urllib.request.Request(f"{API}/{path}",data=data),timeout=60) as r: return json.load(r)
def get(path,params):
    q=urllib.parse.urlencode({**params,"access_token":tok})
    with urllib.request.urlopen(f"{API}/{path}?{q}",timeout=60) as r: return json.load(r)
def publish(params):
    c=call(f"{uid}/media",params)["id"]
    for _ in range(30):     # 인스타 서버가 이미지를 다 가져갈 때까지 대기
        if get(c,{"fields":"status_code"}).get("status_code")=="FINISHED": break
        time.sleep(5)
    return call(f"{uid}/media_publish",{"creation_id":c})["id"]
site="https://naepalnaebon.vercel.app/today/"
v=d.strftime("%Y%m%d")
print("게시물", publish({"image_url":f"{site}insta.jpg?d={v}","caption":caption}))
try: print("스토리", publish({"image_url":f"{site}insta-story.jpg?d={v}","media_type":"STORIES"}))
except Exception as e: print("스토리 실패(게시물은 올라감):",e)
