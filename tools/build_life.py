# -*- coding: utf-8 -*-
"""
생활 심리 시리즈 (반말, 사주는 뒤에서 자연스럽게) — 2026-10-14 시작
  python tools/build_life.py why  [날짜]   # 「그럴 만한 이유」 넘겨 보기 6장 (수·토 20:30). 글 tools/data/why_texts.json
  python tools/build_life.py line [날짜]   # 「오늘의 한 줄」 1장 (매일 08:30). 글 tools/data/line_texts.json + 오늘의 띠별 운
  python tools/build_life.py real [날짜]   # 「생활 사주 꿀팁」 사진 넘겨 보기 9장 (목·일 20:30). 글 tools/data/real_texts.json
                                           #   사진: GitHub Secret PEXELS_API_KEY 또는 PIXABAY_API_KEY(둘 다 무료·상업 이용 가능)로 검색어 사진을 받아 씀, 없으면 어두운 그라데이션 배경
결과: share/weekly/{날짜}_{모드}_{번호}.jpg + {날짜}_{모드}.json → tools/post_weekly.py가 배포 확인 후 게시 (.github/workflows/life.yml)
디자인은 사이트와 같게(tools/brand.py): 흰 바탕 · 연분홍 면 · 빨강 그라데이션 · 남색 글자 · 둥근 카드
"""
import io, os, sys, json
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import random, urllib.request, urllib.parse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import brand as K
import build_today as T
ROOT=K.ROOT; os.chdir(ROOT)
EB,BD,RG=K.EB,K.BD,K.RG
W,H=1080,1350; X0=80
OUT=os.path.join(ROOT,"share","weekly"); os.makedirs(OUT,exist_ok=True)
DATA=os.path.join(ROOT,"tools","data")
WHY_START=date(2026,10,14); WHY_DAYS=(2,5)   # 수·토
WEEK="월화수목금토일"
WHITE=(255,255,255); PINK=(255,214,222)
import re as _re
def nohan(x):
    """그림 글꼴(Pretendard)에 한자가 없어 네모로 깨짐 → 그림에 쓰는 글에서 괄호 속 한자와 남은 한자를 뺌 (2026-11-13 운영자 제보 '꿀팁 카드 한자 깨짐').
    캡션(인스타 글)은 한자가 잘 보여서 원문 그대로 씀. 문자열·목록·사전 안까지 모두 바꾼 사본을 돌려줌"""
    if isinstance(x,str):
        t=_re.sub(r"\s?\([\u4e00-\u9fff·,\s]+\)","",x); return _re.sub(r"[\u4e00-\u9fff]","",t)
    if isinstance(x,list): return [nohan(v) for v in x]
    if isinstance(x,tuple): return tuple(nohan(v) for v in x)
    if isinstance(x,dict): return {k:nohan(v) for k,v in x.items()}
    return x

def kst_today(): return (datetime.utcnow()+timedelta(hours=9)).date()
def wrap(d,text,font,maxw):
    lines,cur=[],""
    for ch in text:
        if d.textlength(cur+ch,font=font)>maxw and cur:
            sp=cur.rfind(" ")
            if sp>0: lines.append(cur[:sp]); cur=cur[sp+1:]+ch
            else: lines.append(cur); cur=ch
        else: cur+=ch
    if cur: lines.append(cur)
    return lines
def text_box(d,x,y,text,font,maxw,fill,gap=1.45,anchor="l"):
    """줄바꿈해서 그리고 끝난 y를 돌려줌. anchor m이면 가운데 정렬"""
    for ln in wrap(d,text,font,maxw):
        if anchor=="m": d.text((x,y),ln,font=font,fill=fill,anchor="mt")
        else: d.text((x,y),ln,font=font,fill=fill)
        y+=int(font.size*gap)
    return y
def fit(d,text,sizes,maxw,maxlines,face=EB):
    for s in sizes:
        if len(wrap(d,text,face(s),maxw))<=maxlines: return face(s)
    return face(sizes[-1])
def pill(d,x,y,s,font,fg,bg,anchor="l"):
    w=d.textlength(s,font=font)+56; h=font.size+30
    if anchor=="m": x-=w/2
    d.rounded_rectangle([x,y,x+w,y+h],radius=h//2,fill=bg); d.text((x+28,y+h/2),s,font=font,fill=fg,anchor="lm")
    return x+w
def num_circle(img,cx,cy,r,n):
    g=K.grad_fast((2*r,2*r)); m=Image.new("L",g.size,0); ImageDraw.Draw(m).ellipse([0,0,2*r-1,2*r-1],fill=255)
    K.shadow(img,[cx-r,cy-r,cx+r,cy+r],r,(214,48,72),60,14,6); img.paste(g,(int(cx-r),int(cy-r)),m)
    ImageDraw.Draw(img).text((cx,cy),str(n),font=EB(int(r*1.1)),fill=WHITE,anchor="mm")
def footer(img,d,page,total,dark=False):
    y=H-90
    if dark:
        d.text((X0,y),"내팔내본",font=EB(34),fill=WHITE,anchor="lm")
    else:
        d.line([(X0,y-46),(W-X0,y-46)],fill=K.LINE,width=2); K.logo(d,X0,y,34,"lm")
    d.text((W-X0,y),f"{page} / {total}",font=BD(30),fill=PINK if dark else K.SUB,anchor="rm")
def red_bg():
    img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
    for y in range(H):
        t=y/H; d.line([(0,y),(W,y)],fill=tuple(int(K.G1[i]*(1-t)+K.G2[i]*t) for i in range(3)))
    return img,d

# ---------- ① 그럴 만한 이유 ----------
def why_index(today):
    n=sum(1 for k in range((today-WHY_START).days+1) if (WHY_START+timedelta(k)).weekday() in WHY_DAYS)
    return max(0,n-1)
def build_why(today):
    data=json.load(io.open(os.path.join(DATA,"why_texts.json"),encoding="utf-8"))["items"]
    k=why_index(today); raw=data[k%len(data)]; it=nohan(raw); no=k+1; N=6
    files=[]
    # 1장 표지
    img,d=red_bg()
    pill(d,X0,150,f"그럴 만한 이유 #{no}",BD(36),K.ACC,WHITE)
    f=fit(d,it["hook"],(104,96,88,80),W-2*X0,3)
    y=text_box(d,X0,330,it["hook"],f,W-2*X0,WHITE,1.28)
    d.line([(X0,y+30),(X0+120,y+30)],fill=PINK,width=6)
    text_box(d,X0,y+70,it["sub"],BD(46),W-2*X0,PINK,1.4)
    pill(d,W-X0-330,H-300,"넘겨 봐  →",EB(44),K.ACC,WHITE)
    footer(img,d,1,N,dark=True); files.append(img)
    # 2~4장 유형 — 글 길이를 먼저 재고, 묶음 전체를 머리글과 바닥글 사이 가운데에 놓음
    TOP,BOT=210,H-170; IW=W-2*X0
    for i,t in enumerate(it["types"],1):
        img=Image.new("RGB",(W,H),WHITE); d=ImageDraw.Draw(img)
        pill(d,X0,96,f"그럴 만한 이유 #{no}",BD(30),K.ACC,K.TINT)
        fn=fit(d,t["name"],(72,66,60,56),IW,2); nl=wrap(d,t["name"],fn,IW)
        fd=fit(d,t["desc"],(42,40,38,36,34),IW-96,5,RG); dl=wrap(d,t["desc"],fd,IW-96)
        q="“"+t["say"]+"”"; fq=fit(d,q,(46,42,38),IW-104,2,BD); ql=wrap(d,q,fq,IW-104)
        h_head=88; h_name=len(nl)*int(fn.size*1.3); h_desc=len(dl)*int(fd.size*1.65)+88; h_q=len(ql)*int(fq.size*1.45)+84
        total=h_head+36+h_name+44+h_desc+56+42+22+h_q
        y=TOP+max(0,(BOT-TOP-total)//2)
        num_circle(img,X0+44,y+44,44,i); d=ImageDraw.Draw(img)
        d.text((X0+112,y+44),f"유형 {i}",font=EB(38),fill=K.ACC,anchor="lm")
        d.text((X0+112+d.textlength(f"유형 {i}",font=EB(38))+14,y+46),"/ 3",font=BD(32),fill=K.SUB,anchor="lm")
        y+=h_head+36
        for ln in nl: d.text((X0,y),ln,font=fn,fill=K.INK); y+=int(fn.size*1.3)
        y+=44
        d.rounded_rectangle([X0,y,W-X0,y+h_desc],radius=36,fill=K.TINT)
        yy=y+44
        for ln in dl: d.text((X0+48,yy),ln,font=fd,fill=K.INK); yy+=int(fd.size*1.65)
        y+=h_desc+56
        d.text((X0,y),"이런 말 자주 해",font=BD(32),fill=K.SUB); y+=42+22
        K.card(img,[X0,y,W-X0,y+h_q],r=36,sha=20); d=ImageDraw.Draw(img)
        d.polygon([(X0+70,y+h_q-2),(X0+110,y+h_q-2),(X0+74,y+h_q+30)],fill=WHITE)   # 말풍선 꼬리
        d.line([(X0+110,y+h_q-1),(X0+74,y+h_q+30),(X0+70,y+h_q-1)],fill=K.LINE,width=3)
        yy=y+42
        for ln in ql: d.text((X0+52,yy),ln,font=fq,fill=K.INK); yy+=int(fq.size*1.45)
        footer(img,d,i+1,N); files.append(img)
    # 5장 사주로 보면 — 카드마다 [번호] | 누구 / 어떤 기운 / 왜 를 넉넉한 여백으로
    img=Image.new("RGB",(W,H),WHITE); d=ImageDraw.Draw(img)
    pill(d,X0,96,f"그럴 만한 이유 #{no}",BD(30),K.ACC,K.TINT)
    PADV,PADL,R=36,44,40; TX=X0+PADL+2*R+40; TW=W-X0-48-TX
    rows=[]
    for nm,ki,why in it["saju"]:
        fk=fit(d,ki,(46,42,38),TW,1); fw=fit(d,why,(34,32,30),TW,2,RG); wl=wrap(d,why,fw,TW)
        h=PADV+int(32*1.25)+14+int(fk.size*1.25)+12+len(wl)*int(fw.size*1.4)+PADV
        rows.append((nm,ki,wl,fk,fw,h))
    GAP=22; total=int(80*1.2)+14+int(36*1.3)+44+sum(r[5] for r in rows)+GAP*2
    y=TOP+max(0,(BOT-TOP-total)//2)
    d.text((X0,y),"사주로 보면",font=EB(80),fill=K.INK); y+=int(80*1.2)+14
    d.text((X0,y),"타고난 기운이 다르면 행동도 달라져",font=BD(36),fill=K.SUB); y+=int(36*1.3)+44
    for i,(nm,ki,wl,fk,fw,h) in enumerate(rows,1):
        d.rounded_rectangle([X0,y,W-X0,y+h],radius=34,fill=K.TINT)
        num_circle(img,X0+PADL+R,y+h//2,R,i); d=ImageDraw.Draw(img)
        yy=y+PADV
        d.text((TX,yy),nm,font=BD(32),fill=K.SUB); yy+=int(32*1.25)+14
        d.text((TX,yy),ki,font=fk,fill=K.ACC); yy+=int(fk.size*1.25)+12
        for ln in wl: d.text((TX,yy),ln,font=fw,fill=K.INK); yy+=int(fw.size*1.4)
        y+=h+GAP
    footer(img,d,5,N); files.append(img)
    # 6장 마무리
    img,d=red_bg()
    d.text((W/2,330),"너는 몇 번이야?",font=EB(100),fill=WHITE,anchor="mm")
    d.text((W/2,450),"댓글로 1 · 2 · 3 남겨 줘",font=BD(50),fill=PINK,anchor="mm")
    d.text((W/2,560),f"{it['tag']} 있으면 태그해 봐",font=BD(46),fill=WHITE,anchor="mm")
    K.card(img,[X0,690,W-X0,1060],r=40,sh=False,outline=WHITE); d=ImageDraw.Draw(img)
    d.text((W/2,770),"내 타고난 기운은 뭘까?",font=EB(54),fill=K.INK,anchor="mm")
    d.text((W/2,850),"생년월일만 넣으면 1초 만에 무료로",font=RG(38),fill=K.SUB,anchor="mm")
    K.gpill(img,[W/2-300,910,W/2+300,1010]); d=ImageDraw.Draw(img)
    d.text((W/2,960),"프로필 링크에서 보기",font=EB(44),fill=WHITE,anchor="mm")
    d.text((W/2,1150),"저장해 두고, 생각나는 사람한테 보내 줘",font=BD(40),fill=WHITE,anchor="mm")
    footer(img,d,6,N,dark=True); files.append(img)
    names="\n".join(f"{n}️⃣ {t['name']}" for n,t in zip((1,2,3),it["types"]))
    caption=f"""{raw['hook']}
{raw['sub']}

{names}

너는 몇 번이야? 댓글로 남겨 줘 💬
{raw['tag']} 있으면 태그해 봐 👇
저장해 두고 생각날 때 꺼내 봐 📌

내 타고난 기운이 궁금하면 프로필 링크에서 무료로 🔮
#심리 #성격유형 #공감 #인간관계 #사주 #그럴만한이유 #내팔내본"""
    return f"{today.isoformat()}_why",files,caption

# ---------- ③ 생활 사주 꿀팁 (사진 넘겨 보기) ----------
REAL_START=date(2026,10,22); REAL_DAYS=(3,6)   # 목·일 (첫 게시 10/22 목 = #1)
def real_index(today):
    n=sum(1 for k in range((today-REAL_START).days+1) if (REAL_START+timedelta(k)).weekday() in REAL_DAYS)
    return max(0,n-1)
PHOTO_CACHE=os.path.join(ROOT,"tools","data","photos")
def pixabay(query,n=6):
    """Pixabay 검색 → 세로 사진 n장(PIL). 무료·상업 이용 가능, 출처 표기 의무 없음. 키가 없거나 실패하면 빈 목록"""
    key=os.environ.get("PIXABAY_API_KEY","").strip()
    if not key: return []
    try:
        url="https://pixabay.com/api/?"+urllib.parse.urlencode({"key":key,"q":query,"image_type":"photo","orientation":"vertical","safesearch":"true","per_page":max(3,n),"order":"popular"})
        js=json.load(urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"naepalnaebon"}),timeout=20)); out=[]
        for h in js.get("hits",[])[:n]:
            raw=urllib.request.urlopen(urllib.request.Request(h["largeImageURL"],headers={"User-Agent":"naepalnaebon"}),timeout=30).read()
            out.append(Image.open(io.BytesIO(raw)).convert("RGB"))
        return out
    except Exception as e:
        print("Pixabay 사진 받기 실패:",query,e); return []
def pexels(query,n=6):
    """Pexels 검색 → 세로 사진 n장(PIL). 키가 없으면 Pixabay로, 둘 다 없거나 실패하면 빈 목록"""
    key=os.environ.get("PEXELS_API_KEY","").strip()
    if not key: return pixabay(query,n)
    try:
        url="https://api.pexels.com/v1/search?"+urllib.parse.urlencode({"query":query,"orientation":"portrait","per_page":n,"size":"large"})
        req=urllib.request.Request(url,headers={"Authorization":key,"User-Agent":"naepalnaebon"})
        js=json.load(urllib.request.urlopen(req,timeout=20)); out=[]
        for ph in js.get("photos",[])[:n]:
            raw=urllib.request.urlopen(urllib.request.Request(ph["src"]["large2x"],headers={"User-Agent":"naepalnaebon"}),timeout=30).read()
            out.append(Image.open(io.BytesIO(raw)).convert("RGB"))
        return out
    except Exception as e:
        print("사진 받기 실패:",query,e); return []
def cover_crop(im):
    r=max(W/im.width,H/im.height); im=im.resize((int(im.width*r+1),int(im.height*r+1)),Image.LANCZOS)
    x=(im.width-W)//2; y=(im.height-H)//2; return im.crop((x,y,x+W,y+H))
def mood_bg(seed):
    """사진이 없을 때: 남색→자주 그라데이션 + 흐릿한 빛망울"""
    rnd=random.Random(seed); img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
    a,b=(22,26,44),(78,30,62)
    for y in range(H):
        t=y/H; d.line([(0,y),(W,y)],fill=tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3)))
    lay=Image.new("RGBA",(W,H),(0,0,0,0)); ld=ImageDraw.Draw(lay)
    for _ in range(14):
        r=rnd.randint(60,220); x=rnd.randint(-80,W+80); y=rnd.randint(-80,H+80)
        col=rnd.choice([(229,72,77),(255,170,190),(255,214,170),(160,120,255)])
        ld.ellipse([x-r,y-r,x+r,y+r],fill=col+(rnd.randint(40,90),))
    lay=lay.filter(ImageFilter.GaussianBlur(60)); img.paste(lay,(0,0),lay)
    return img
def darken(img,k,bottom=0):
    img=ImageEnhance.Brightness(img).enhance(k)
    if bottom:
        g=Image.new("L",(1,H))
        for y in range(H): g.putpixel((0,y),int(max(0,(y-H*0.35)/(H*0.65))**1.4*bottom))
        img.paste(Image.new("RGB",(W,H),(10,10,18)),(0,0),g.resize((W,H)))
    return img
def counter(d,k,N):
    s=f"{k}/{N}"; f=BD(30); w=d.textlength(s,font=f)+40
    d.rounded_rectangle([W-X0-w,70,W-X0,124],radius=27,fill=(0,0,0)); d.text((W-X0-w/2,97),s,font=f,fill=WHITE,anchor="mm")
def build_real(today):
    data=json.load(io.open(os.path.join(DATA,"real_texts.json"),encoding="utf-8"))["items"]
    k=real_index(today); raw=data[k%len(data)]; it=nohan(raw); no=k+1; N=len(it["slides"])+2
    pics=[]
    for q in it["photo"]: pics+=pexels(q,4)
    print("사진",len(pics),"장")
    def bg(i,strength):
        if pics: return darken(cover_crop(pics[i%len(pics)]).filter(ImageFilter.GaussianBlur(4)),strength,0)   # 글이 잘 읽히게 살짝 흐리게
        return mood_bg(today.toordinal()*10+i)
    files=[]; tag=f"생활 사주 꿀팁 #{no}"
    # 1장 표지: 사진 전체 + 아래쪽 어둡게 + 큰 제목
    img=darken(cover_crop(pics[0]),0.8,235) if pics else darken(mood_bg(today.toordinal()),1,180)
    d=ImageDraw.Draw(img)
    d.text((X0,97),"내팔내본",font=EB(40),fill=WHITE,anchor="lm"); counter(d,1,N)
    lines=it["hook"].split("\n"); f=EB(100)
    while max(d.textlength(l,font=f) for l in lines)>W-2*X0 and f.size>64: f=EB(f.size-4)
    hgt=len(lines)*int(f.size*1.22)
    y=H-150-hgt
    d.text((W/2,y-70),it["kicker"],font=BD(40),fill=(235,235,240),anchor="mm")
    for l in lines: d.text((W/2,y),l,font=f,fill=WHITE,anchor="mt"); y+=int(f.size*1.22)
    pill(d,X0,H-118,tag,BD(30),WHITE,K.ACC); d.text((W-X0,H-118+30),"넘겨 봐 →",font=BD(34),fill=PINK,anchor="rm")
    files.append(img)
    # 2~8장: 사진 배경(어둡게) + 작은 머리말 · 분홍 제목 · 흰 줄 · 설명 · 번호 목록 (가운데 정렬 묶음)
    ACC2=(255,150,170); IW=W-2*X0
    for i,(h,lead,items) in enumerate(it["slides"],1):
        img=bg(i,0.34); d=ImageDraw.Draw(img); counter(d,i+1,N)
        d.text((X0,97),"내팔내본",font=EB(36),fill=WHITE,anchor="lm")
        sub=it.get("sub") or it["kicker"]
        fh=fit(d,h,(80,72,66,60),IW,2); hl=wrap(d,h,fh,IW)
        fl=RG(38); ll=wrap(d,lead,fl,IW) if lead else []
        fi=next((RG(z) for z in (42,40,38,36,34) if sum(len(wrap(d,f"{n}. {t}",RG(z),IW)) for n,t in enumerate(items,1))<=len(items)*2), RG(34))
        il=[wrap(d,f"{n}. {t}",fi,IW) for n,t in enumerate(items,1)]
        LH=int(fi.size*1.55)
        tot=50+16+len(hl)*int(fh.size*1.22)+40+6+44+(len(ll)*int(fl.size*1.5)+30 if ll else 0)+sum(len(x) for x in il)*LH+(len(il)-1)*14
        y=(H-tot)//2
        d.text((W/2,y),sub,font=BD(34),fill=(235,235,240),anchor="mt"); y+=50+16
        for l in hl: d.text((W/2,y),l,font=fh,fill=ACC2,anchor="mt"); y+=int(fh.size*1.22)
        y+=40; d.line([(W/2-210,y),(W/2+210,y)],fill=WHITE,width=6); y+=6+44
        for l in ll: d.text((W/2,y),l,font=fl,fill=(225,225,232),anchor="mt"); y+=int(fl.size*1.5)
        if ll: y+=30
        for lines in il:
            for j,l in enumerate(lines): d.text((X0+(0 if j==0 else int(d.textlength("0. ",font=fi))),y),l,font=fi,fill=WHITE); y+=LH
            y+=14
        d.text((W/2,H-70),"저장해 두고 꺼내 봐",font=BD(28),fill=(210,210,220),anchor="mm")
        files.append(img)
    # 마지막 장: 사이트 화면 + 안내 (참고 게시물의 '여기서 물어보면 됨' 장처럼)
    img,d=red_bg()
    d.text((W/2,150),"도움 됐으면 저장!",font=EB(84),fill=WHITE,anchor="mm")
    d.text((W/2,240),f"{it['tag']} 태그해 줘",font=BD(44),fill=PINK,anchor="mm")
    shot=Image.open(os.path.join(DATA,"shot_real.png")).convert("RGB")
    sw=560; shot=shot.resize((sw,int(shot.height*sw/shot.width))); sh=min(shot.height,640); shot=shot.crop((0,0,sw,sh))
    sx=(W-sw)//2; sy=320
    K.shadow(img,[sx,sy,sx+sw,sy+sh],36,(60,0,20),90,24,12)
    m=Image.new("L",(sw,sh),0); ImageDraw.Draw(m).rounded_rectangle([0,0,sw-1,sh-1],radius=36,fill=255); img.paste(shot,(sx,sy),m)
    d=ImageDraw.Draw(img); d.rounded_rectangle([sx-6,sy-6,sx+sw+6,sy+sh+6],radius=42,outline=WHITE,width=6)
    fc=fit(d,it["cta"],(48,44,40,36),W-2*X0,1)
    d.text((W/2,sy+sh+80),it["cta"],font=fc,fill=WHITE,anchor="mm")
    K.gpill(img,[W/2-290,sy+sh+130,W/2+290,sy+sh+222]); d=ImageDraw.Draw(img)
    d.rounded_rectangle([W/2-290,sy+sh+130,W/2+290,sy+sh+222],radius=46,fill=WHITE)
    d.text((W/2,sy+sh+176),"프로필 링크에서 무료로 →",font=EB(42),fill=K.ACC,anchor="mm")
    footer(img,d,N,N,dark=True); files.append(img)
    heads="\n".join(f"{n}. {h}" for n,(h,_,__) in enumerate(raw["slides"],1))
    caption=f"""{raw['hook'].replace(chr(10),' ')}
{raw['kicker']}

{heads}

도움 됐으면 저장해 두고 📌
{raw['tag']} 태그해 줘 👇

{raw['cta']} → 프로필 링크에서 무료로 🔮
#생활꿀팁 #현실조언 #공감 #사주 #운세 #생활사주꿀팁 #내팔내본"""
    return f"{today.isoformat()}_real",files,caption

# ---------- ② 오늘의 한 줄 ----------
def build_line(today):
    P=json.load(io.open(os.path.join(DATA,"line_texts.json"),encoding="utf-8"))
    lvl=lambda v:"hi" if v>=4 else "lo" if v<=2.5 else "mid"
    F=[T.fortune(today,b) for b in range(12)]
    used={k:0 for k in ("hi","mid","lo")}; lines=[]
    for b in range(12):
        L=lvl(F[b]["total"]); pool=P[L]
        off=(today.toordinal()*7+T.seed(today,L)%5)%len(pool)   # 날마다 시작점을 옮겨 같은 문장이 연달아 안 나오게
        lines.append((b,L,pool[(off+used[L])%len(pool)])); used[L]+=1
    img=Image.new("RGB",(W,H),WHITE); d=ImageDraw.Draw(img)
    K.logo(d,X0,110,40,"lm")
    pill(d,W-X0-380,82,f"{today.month}월 {today.day}일 {WEEK[today.weekday()]}요일",BD(32),K.ACC,K.TINT)
    d.text((X0,215),"오늘의 한 줄",font=EB(86),fill=K.INK,anchor="lm")
    d.text((X0,290),"띠별로 오늘 필요한 마음 한 줄",font=BD(36),fill=K.SUB,anchor="lm")
    y=335; rh=70
    for i,(b,L,s) in enumerate(lines):
        if i%2==0: d.rounded_rectangle([X0-24,y,W-X0+24,y+rh-6],radius=22,fill=K.TINT if L!="lo" else K.SURF)
        ic=Image.open(os.path.join(DATA,"icons",T.SLUG[b]+".png")).convert("RGBA").resize((52,52))
        img.paste(ic,(X0-8,y+(rh-6-52)//2),ic)
        d.text((X0+58,y+(rh-6)/2),T.ANIMALS[b]+"띠",font=EB(32),fill=K.ACC if L=="hi" else K.INK,anchor="lm")
        maxw=W-X0-(X0+205)+10
        f=next((RG(s2) for s2 in (31,29,27,25) if d.textlength(s,font=RG(s2))<=maxw),RG(26))
        d.text((X0+205,y+(rh-6)/2),s,font=f,fill=K.INK,anchor="lm")
        y+=rh
    d.text((W/2,H-100),"저장해 두고, 생각나는 사람한테 보내 줘",font=BD(36),fill=K.ACC,anchor="mm")
    d.text((W/2,H-50),"naepalnaebon.vercel.app",font=RG(28),fill=K.SUB,anchor="mm")
    body="\n".join(f"{T.ICON[b]} {T.ANIMALS[b]}띠 — {s}" for b,_,s in lines)
    caption=f"""오늘의 한 줄 · {today.month}월 {today.day}일 {WEEK[today.weekday()]}요일
띠별로 오늘 필요한 마음 한 줄이야 ✍️

{body}

저장해 두고, 생각나는 사람한테 보내 줘 💌
내 사주로 보는 오늘 하루는 프로필 링크에서 🔮
#오늘의한줄 #띠별 #위로 #좋은글 #오늘의운세 #내팔내본"""
    return f"{today.isoformat()}_line",[img],caption

if __name__=="__main__":
    mode=sys.argv[1] if len(sys.argv)>1 else "line"
    today=date.fromisoformat(sys.argv[2]) if len(sys.argv)>2 else kst_today()
    # 아침 글(오늘의 한 줄)은 예약 실행이 오후 2시 넘어 밀리면 그날은 건너뜀 (수동 실행은 그대로)
    if mode=="line" and len(sys.argv)<=2 and os.environ.get("GITHUB_EVENT_NAME")=="schedule" and (datetime.utcnow()+timedelta(hours=9)).hour>=14:
        print("skip 0 (너무 늦어 건너뜀)"); sys.exit(0)
    stamp,files,caption={"why":build_why,"line":build_line,"real":build_real}[mode](today)
    paths=[]
    for k,img in enumerate(files,1):
        p=f"share/weekly/{stamp}_{k}.jpg"; img.save(os.path.join(ROOT,p),quality=90,optimize=True); paths.append(p)
    io.open(os.path.join(OUT,stamp+".json"),"w",encoding="utf-8",newline="\n").write(json.dumps({"images":paths,"caption":caption},ensure_ascii=False,indent=1))
    print(stamp,len(paths),"장")
