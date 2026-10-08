# -*- coding: utf-8 -*-
"""share/weekly/{stamp}.json에 적힌 캐러셀을 배포 확인 후 인스타에 게시. 사용: python tools/post_weekly.py {stamp}"""
import os, sys, io, json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ig
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if not ig.ready(): print("IG 키 없음, 건너뜀"); sys.exit(0)
stamp=sys.argv[1]
m=json.load(io.open(os.path.join(ROOT,"share","weekly",stamp+".json"),encoding="utf-8"))
urls=["https://naepalnaebon.vercel.app/"+p for p in m["images"]]
if not ig.wait_online(urls): print("배포 확인 실패"); sys.exit(1)
print("게시 완료", ig.publish(urls,m["caption"]))
