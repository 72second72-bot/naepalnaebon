# -*- coding: utf-8 -*-
"""저녁 릴스: 내일 운세 순위를 미리 만들어 게시 (2026-10-15 운영자 요청: 밤에 '오늘 ~'을 올리지 않게).
'오늘 ~' 주제는 날짜를 내일로 계산하고 글도 '내일 ~'로. 이미 올렸으면 건너뜀. DRY=1이면 만들기만
예약 실행이 너무 늦어 자정을 넘기면(한국 12시 전) 건너뜀 — 그날 저녁 차례가 따로 올라가므로"""
import os, sys
from datetime import datetime, timedelta
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_reel, ig
now=datetime.utcnow()+timedelta(hours=9)
if now.hour<12 and os.environ.get("GITHUB_EVENT_NAME")=="schedule": print("어젯밤 차례가 너무 늦게 실행돼 건너뜀"); sys.exit(0)
d0=now.date()+timedelta(days=1); build_reel.SAY="내일"
if os.environ.get("DRY")!="1":
    if not ig.ready(): print("IG 키 없음"); sys.exit(0)
    head=build_reel.caption_head(d0)
    if any(c.startswith(head) for c in ig.recent_captions()): print("내일 릴스는 이미 올렸어요, 건너뜀"); sys.exit(0)
path,caption=build_reel.build(d0)
print("영상 크기",os.path.getsize(path)//1024,"KB")
if os.environ.get("DRY")=="1": print("시험 실행: 게시 안 함"); sys.exit(0)
print("릴스 게시 완료", ig.publish_reel_file(path,caption,getattr(build_reel.build,"cover_ms",None)))
