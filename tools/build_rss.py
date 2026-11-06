# -*- coding: utf-8 -*-
"""
RSS 피드 rss.xml 생성 (네이버 서치어드바이저·구글 서치콘솔에 제출해 새 글을 빨리 알림)
  python tools/build_rss.py
담는 것: 최근 30일 오늘의 운세(날짜별 페이지) + 신년운세·60일주·띠 궁합·용어 사전 대표 페이지
build_today.py가 매일 끝에 run()을 불러 갱신한다.
"""
import io, os, re, html
from datetime import date, datetime, timedelta
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE="https://naepalnaebon.vercel.app"
KEEP_DAYS=30

def meta(path):
    f=os.path.join(ROOT,path+("index.html" if path.endswith("/") or path=="" else ""))
    if not os.path.exists(f): return None
    t=io.open(f,encoding="utf-8").read()
    if 'name="robots" content="noindex' in t: return None
    ti=re.search(r"<title>([^<]*)</title>",t); de=re.search(r'<meta name="description" content="([^"]*)"',t)
    title=html.unescape(ti.group(1)).replace(" | 내팔내본","") if ti else path
    return title, html.unescape(de.group(1)) if de else ""

def lastmods():
    s=io.open(os.path.join(ROOT,"sitemap.xml"),encoding="utf-8").read()
    return {SITE+"/"+m.group(1):m.group(2) for m in re.finditer(r"<loc>"+re.escape(SITE)+r"/([^<]*)</loc><lastmod>([^<]*)</lastmod>",s)}

def rfc822(d):   # 한국 시간 00:05에 올라온 것으로 표시
    return datetime(d.year,d.month,d.day,0,5).strftime("%a, %d %b %Y %H:%M:%S +0900")

def run(today=None):
    today=today or (datetime.utcnow()+timedelta(hours=9)).date()
    items=[]
    for f in sorted(os.listdir(os.path.join(ROOT,"today")),reverse=True):
        m=re.match(r"(\d{4}-\d{2}-\d{2})\.html$",f)
        if not m: continue
        d=date.fromisoformat(m.group(1))
        if (today-d).days>KEEP_DAYS or d>today: continue
        mt=meta("today/"+f)
        if mt: items.append((d,f"today/{f}",*mt))
    # 읽을거리(블로그) 글 (tools/build_blog.py)
    bdir=os.path.join(ROOT,"blog")
    if os.path.isdir(bdir):
        for f in os.listdir(bdir):
            m=re.match(r"(\d{4}-\d{2}-\d{2})-\w+\.html$",f)
            if not m: continue
            d=date.fromisoformat(m.group(1))
            if (today-d).days>KEEP_DAYS or d>today: continue
            mt=meta("blog/"+f)
            if mt: items.append((d,f"blog/{f}",*mt))
    lm=lastmods(); y=today.year+1 if today.month>=10 else today.year
    hubs=[f"{y}/","newyear.html","blog/","ilju/","gunghap-ddi/","terms/","gunghap.html",""]
    for p in hubs:
        mt=meta(p)
        if not mt: continue
        d=lm.get(SITE+"/"+p)
        items.append((date.fromisoformat(d) if d else today,p,*mt))
    items.sort(key=lambda x:x[0],reverse=True)
    out=['<?xml version="1.0" encoding="UTF-8"?>',
         '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
         '<title>내팔내본 - 내 팔자 내가 본다</title>',
         f'<link>{SITE}/</link>',
         f'<atom:link href="{SITE}/rss.xml" rel="self" type="application/rss+xml"/>',
         '<description>무료 사주·궁합·오늘의 띠별 운세·신년운세·60일주 풀이</description>',
         '<language>ko</language>',
         f'<lastBuildDate>{rfc822(today)}</lastBuildDate>']
    for d,p,title,desc in items:
        url=f"{SITE}/{p}"
        out.append(f"<item><title>{html.escape(title)}</title><link>{url}</link><guid>{url}</guid>"
                   f"<description>{html.escape(desc)}</description><pubDate>{rfc822(d)}</pubDate></item>")
    out.append("</channel></rss>")
    io.open(os.path.join(ROOT,"rss.xml"),"w",encoding="utf-8",newline="\n").write("\n".join(out)+"\n")
    return len(items)

if __name__=="__main__":
    print("rss.xml 글", run(), "개")
