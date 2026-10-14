# -*- coding: utf-8 -*-
"""오늘의 공감 밈 릴스를 만들어 인스타에 게시 (이미 올렸으면 건너뜀). DRY=1이면 만들기만"""
import os, sys
from datetime import datetime, timedelta, date
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_meme_reel as B, ig
# REEL_DATE=YYYY-MM-DD: 그날 차례의 릴스를 지금 올림(수동 실행용). 없으면 오늘(한국 날짜)
d0=date.fromisoformat(os.environ["REEL_DATE"]) if os.environ.get("REEL_DATE") else (datetime.utcnow()+timedelta(hours=9)).date()
if os.environ.get("DRY")!="1":
    if not ig.ready(): print("IG 키 없음"); sys.exit(0)
    head=B.caption_head(d0)
    if any(c.startswith(head) for c in ig.recent_captions()): print("오늘 밈 릴스는 이미 올렸어요, 건너뜀"); sys.exit(0)
path,caption=B.build(d0)
print("영상 크기",os.path.getsize(path)//1024,"KB")
if os.environ.get("DRY")=="1": print("시험 실행: 게시 안 함"); sys.exit(0)
print("밈 릴스 게시 완료", ig.publish_reel_file(path,caption,getattr(B.build,"cover_ms",None)))
