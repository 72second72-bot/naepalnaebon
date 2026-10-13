# -*- coding: utf-8 -*-
"""오늘(한국 날짜) 운세 페이지가 아직 없으면 만들고 커밋·푸시.
GitHub 예약 실행이 자주 늦거나 빠져서, 모든 자동 작업(인스타 게시·답글 등)이 시작할 때 이걸 먼저 돌려 빈자리를 메움"""
import os, subprocess, io, sys
from datetime import datetime, timedelta
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=(datetime.utcnow()+timedelta(hours=9)).date()
page=io.open(os.path.join(ROOT,"today","index.html"),encoding="utf-8").read()
if f"{d.month}월 {d.day}일" in page[:3000]:
    print("오늘 운세 이미 있음"); sys.exit(0)
print("오늘 운세가 없어 지금 만듦", d)
run=lambda *a: subprocess.run(list(a),cwd=ROOT,check=True)
run(sys.executable,"tools/build_today.py")
run("git","config","user.name","황민수"); run("git","config","user.email","72second72@gmail.com")
run("git","add","today","sitemap.xml","rss.xml")
if subprocess.run(["git","diff","--cached","--quiet"],cwd=ROOT).returncode:
    run("git","commit","-m",f"오늘의 운세 {d.isoformat()} (보충)")
    run("git","pull","--rebase"); run("git","push")
