# -*- coding: utf-8 -*-
"""
첫 화면 빠르게 (2026-11-21 민수님 '첫 화면 빠르게 하자'): 손으로 쓴 맨 위 html의 <head>에
그 페이지가 처음에 받는 js 모듈 전체를 <link rel="modulepreload">로 적어 둠.
브라우저는 원래 파일을 열어 봐야 다음에 받을 파일을 알아서 2~3단계로 나눠 받는데(느린 인터넷에선 단계마다 0.15초 이상),
이 목록이 있으면 처음부터 한꺼번에 받음. import를 바꾸거나 새 js를 더하면 `python tools/preload.py`를 다시 실행.
나중에 받는 파일(import("./x.js"), main.js loadResult)은 목록에 넣지 않음.
"""
import io, os, re, posixpath
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES=["index.html","gunghap.html","tarot.html","newyear.html","mbti.html","group.html"]
IMP=re.compile(r'^\s*import\s[^"\'\n;]*?["\'](\./[^"\']+)["\']|^\s*import\s*["\'](\./[^"\']+)["\']',re.M)
START="<!-- modulepreload (tools/preload.py) -->"; END="<!-- /modulepreload -->"

def deps(f,seen):
    if f in seen: return
    seen.append(f)
    src=io.open(os.path.join(ROOT,f),encoding="utf-8").read()
    for m in IMP.finditer(src):
        deps(posixpath.normpath(posixpath.join(posixpath.dirname(f),m.group(1) or m.group(2))),seen)

def entries(html):
    e=re.findall(r'<script type="module"[^>]*\ssrc="(?:\./)?(js/[^"]+)"',html)
    e+=[m for m in re.findall(r'from "\./(js/[^"]+)"',html) if m not in e]
    return e

def run():
    for p in PAGES:
        path=os.path.join(ROOT,p); html=io.open(path,encoding="utf-8").read()
        seen=[]
        for e in entries(html): deps(e,seen)
        block=START+"\n"+"".join(f'<link rel="modulepreload" href="{f}">' for f in seen)+"\n"+END
        if START in html: html=re.sub(re.escape(START)+r".*?"+re.escape(END),lambda m:block,html,flags=re.S)
        else: html=html.replace("</head>",block+"\n</head>",1)
        io.open(path,"w",encoding="utf-8",newline="").write(html)
        print(p,len(seen))

if __name__=="__main__": run()
