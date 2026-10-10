# -*- coding: utf-8 -*-
"""share/weekly/{stamp}.json에 적힌 캐러셀을 배포 확인 후 인스타에 게시. 사용: python tools/post_weekly.py {stamp}"""
import os, sys, io, json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ig
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if not ig.ready(): print("IG 키 없음, 건너뜀"); sys.exit(0)
stamp=sys.argv[1]
story_only=len(sys.argv)>2 and sys.argv[2]=="story"   # 게시물은 이미 올렸고 스토리만 올릴 때
mp=os.path.join(ROOT,"share","weekly",stamp+".json")
if not os.path.exists(mp): print("올릴 게시물 없음, 건너뜀"); sys.exit(0)
m=json.load(io.open(mp,encoding="utf-8"))
urls=["https://naepalnaebon.vercel.app/"+p for p in m["images"]]
first=m["caption"].splitlines()[0]
if not story_only:
    if any(c.startswith(first) for c in ig.recent_captions()): print("이미 올렸어요, 건너뜀"); sys.exit(0)
    if not ig.wait_online(urls): print("배포 확인 실패"); sys.exit(1)
    print("게시 완료", ig.publish(urls,m["caption"]))
if m.get("story"):
    su="https://naepalnaebon.vercel.app/"+m["story"]
    try:
        ig.wait_online([su]); print("스토리 완료", ig.publish([su],story=True))
    except Exception as e: print("스토리 실패(게시물은 올라감):",e)
