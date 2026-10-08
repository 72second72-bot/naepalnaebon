# -*- coding: utf-8 -*-
"""tools/data/insta_batch.json의 게시물을 순서대로 인스타에 올림 (1장=사진, 2장 이상=캐러셀)"""
import os, sys, json, io, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ig
if not ig.ready(): print("IG_USER_ID / IG_ACCESS_TOKEN 없음"); sys.exit(1)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B=json.load(io.open(os.path.join(ROOT,"tools","data","insta_batch.json"),encoding="utf-8"))
v=str(int(time.time()))
for i,p in enumerate(B["posts"],1):
    urls=["https://naepalnaebon.vercel.app/"+u+"?v="+v for u in p["images"]]
    print(f"{i}번 게시 완료", ig.publish(urls,p["caption"]))
    time.sleep(8)   # 연달아 올릴 때 순서가 뒤섞이지 않게 잠깐 쉼
