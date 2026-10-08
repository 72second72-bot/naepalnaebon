# -*- coding: utf-8 -*-
"""tools/data/insta_batch.json의 게시물을 순서대로 인스타에 올림 (1장=사진, 2장 이상=캐러셀)
필요: GitHub Secrets IG_USER_ID, IG_ACCESS_TOKEN / 이미지는 배포된 사이트 주소에서 인스타가 직접 가져감"""
import os, sys, json, io, time, urllib.request, urllib.parse
uid=os.environ.get("IG_USER_ID",""); tok=os.environ.get("IG_ACCESS_TOKEN","")
if not uid or not tok: print("IG_USER_ID / IG_ACCESS_TOKEN 없음"); sys.exit(1)
API="https://graph.facebook.com/v26.0"; SITE="https://naepalnaebon.vercel.app/"
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B=json.load(io.open(os.path.join(ROOT,"tools","data","insta_batch.json"),encoding="utf-8"))
def call(path,params):
    data=urllib.parse.urlencode({**params,"access_token":tok}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"{API}/{path}",data=data),timeout=90) as r: return json.load(r)
    except urllib.error.HTTPError as e: print("오류:",e.read().decode()[:500]); raise
def get(path,params):
    with urllib.request.urlopen(f"{API}/{path}?{urllib.parse.urlencode({**params,'access_token':tok})}",timeout=60) as r: return json.load(r)
def wait(cid):
    for _ in range(40):
        s=get(cid,{"fields":"status_code"}).get("status_code")
        if s=="FINISHED": return
        if s=="ERROR": raise RuntimeError("이미지 처리 실패 "+cid)
        time.sleep(4)
v=str(int(time.time()))
for i,p in enumerate(B["posts"],1):
    urls=[SITE+u+"?v="+v for u in p["images"]]
    if len(urls)==1:
        c=call(f"{uid}/media",{"image_url":urls[0],"caption":p["caption"]})["id"]
    else:
        kids=[]
        for u in urls:
            k=call(f"{uid}/media",{"image_url":u,"is_carousel_item":"true"})["id"]; wait(k); kids.append(k)
        c=call(f"{uid}/media",{"media_type":"CAROUSEL","children":",".join(kids),"caption":p["caption"]})["id"]
    wait(c)
    print(f"{i}번 게시 완료", call(f"{uid}/media_publish",{"creation_id":c})["id"])
    time.sleep(8)   # 연달아 올릴 때 순서가 뒤섞이지 않게 잠깐 쉼
