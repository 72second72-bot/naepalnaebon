# -*- coding: utf-8 -*-
"""오늘 릴스를 만들어 인스타에 게시 (이미 올렸으면 건너뜀). DRY=1이면 만들기만"""
import os, sys
from datetime import datetime, timedelta
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_reel, ig
d0=(datetime.utcnow()+timedelta(hours=9)).date()
if os.environ.get("DRY")!="1":
    if not ig.ready(): print("IG 키 없음"); sys.exit(0)
    head=build_reel.caption_head(d0)
    if any(c.startswith(head) for c in ig.recent_captions()): print("오늘 릴스는 이미 올렸어요, 건너뜀"); sys.exit(0)
path,caption=build_reel.build(d0)
print("영상 크기",os.path.getsize(path)//1024,"KB")
if os.environ.get("DRY")=="1": print("시험 실행: 게시 안 함"); sys.exit(0)
print("릴스 게시 완료", ig.publish_reel_file(path,caption,getattr(build_reel.build,"cover_ms",None)))
