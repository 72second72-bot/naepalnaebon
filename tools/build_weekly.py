# -*- coding: utf-8 -*-
"""
인스타 주간 콘텐츠 이미지 (1080×1350 캐러셀) → share/weekly/{날짜}_{모드}_{번호}.jpg + 게시 정보 {날짜}_{모드}.json
  python tools/build_weekly.py week   # 월요일: 이번 주 띠별 운세 6장
  python tools/build_weekly.py ilju   # 화요일: 60일주 시리즈 #n 5장 (2026-10-13부터 매주 한 일주씩)
.github/workflows/weekly.yml이 만들고 → 커밋·배포 → tools/post_weekly.py로 게시
"""
import io, os, sys, json
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_today as T
import build_more as M
ROOT=T.ROOT; os.chdir(ROOT)
FD=os.path.join(ROOT,"tools","fonts"); ICD=os.path.join(ROOT,"tools","data","icons")
EB=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-ExtraBold.ttf"),s)
BD=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Bold.ttf"),s)
RG=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Regular.ttf"),s)
W,H=1080,1350; ACC=(214,48,75); INK=(28,36,56); SUB=(110,100,108); CREAM=(255,248,247)
WEEK="월화수목금토일"
OUT=os.path.join(ROOT,"share","weekly"); os.makedirs(OUT,exist_ok=True)

def red(img,h=H):
    d=ImageDraw.Draw(img)
    for y in range(h):
        t=y/h; d.line([(0,y),(W,y)],fill=(int(229*(1-t)+194*t),int(72*(1-t)+24*t),int(77*(1-t)+91*t)))
    return d
def icon(b,size): return Image.open(os.path.join(ICD,T.SLUG[b]+".png")).convert("RGBA").resize((size,size))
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
def para(d,x,y,text,font,maxw,fill,gap=1.6):
    for ln in wrap(d,text,font,maxw): d.text((x,y),ln,font=font,fill=fill); y+=int(font.size*gap)
    return y
GREY=(232,214,218)
def star(d,cx,cy,r,fill,img=None,halfv=False):
    import math
    pts=[(cx+(r if k%2==0 else r*.45)*math.cos(-math.pi/2+k*math.pi/5),cy+(r if k%2==0 else r*.45)*math.sin(-math.pi/2+k*math.pi/5)) for k in range(10)]
    if not halfv: d.polygon(pts,fill=fill); return
    d.polygon(pts,fill=GREY)   # 반 별: 왼쪽 반만 색칠
    lay=Image.new("L",img.size,0); ImageDraw.Draw(lay).polygon(pts,fill=255); ImageDraw.Draw(lay).rectangle([cx,0,img.size[0],img.size[1]],fill=0)
    img.paste(ACC,(0,0),lay)
def stars(d,img,x,cy,r,gap,n):
    for k in range(5): star(d,x+k*gap,cy,r,ACC if k+1<=n else GREY,img,k+0.5==n)
def dots(d,x,cy,n,r=9,gap=26):
    for k in range(5):
        box=[x+k*gap-r,cy-r,x+k*gap+r,cy+r]
        d.ellipse(box,fill=ACC if k+1<=n else GREY)
        if k+0.5==n: d.pieslice(box,90,270,fill=ACC)   # 반 점: 왼쪽 반
def foot(d,page,total,light=True):
    d.rectangle([0,H-96,W,H],fill=ACC)
    d.text((60,H-48),"내팔내본",font=EB(34),fill="white",anchor="lm")
    d.text((W-60,H-48),f"{page} / {total}",font=BD(30),fill=(255,214,220),anchor="rm")

def kst_today(): return (datetime.utcnow()+timedelta(hours=9)).date()

# ---------- 이번 주 띠별 운세 ----------
def build_week(today):
    mon=today-timedelta(days=today.weekday()); days=[mon+timedelta(days=i) for i in range(7)]
    TX=T.T["week"]; rows=[]
    for b in range(12):
        fs=[T.fortune(dd,b) for dd in days]
        tot=[f["total"] for f in fs]; sc=T.half(sum(tot)/7+0.1)
        best=tot.index(max(tot))
        rows.append(dict(b=b,score=sc,best=WEEK[best],love=T.half(sum(f["love"] for f in fs)/7),money=T.half(sum(f["money"] for f in fs)/7)))
    cnt={}
    for r in rows:   # 같은 등급끼리 문장이 겹치지 않게
        lv="hi" if r["score"]>=4 else "lo" if r["score"]<=2 else "mid"; k=cnt.get(lv,0); cnt[lv]=k+1
        L=TX[lv]; r["line"]=L[(T.seed(mon,lv)+k)%len(L)]
    rng=f"{mon.month}.{mon.day}(월) ~ {days[6].month}.{days[6].day}(일)"
    stamp=f"{mon.isoformat()}_week"; files=[]
    # 1. 표지
    img=Image.new("RGB",(W,H)); d=red(img)
    d.text((W/2,230),"이번 주",font=EB(84),fill=(255,226,230),anchor="mm")
    d.text((W/2,350),"띠별 운세",font=EB(150),fill="white",anchor="mm")
    d.rounded_rectangle([W/2-260,450,W/2+260,520],radius=35,fill=(255,255,255))
    d.text((W/2,485),rng,font=BD(36),fill=ACC,anchor="mm")
    for i in range(12):
        ic=icon(i,120); x=W/2-3*150+(i%6)*150+15; y=610+(i//6)*170
        img.paste(ic,(int(x),y),ic)
    d.text((W/2,1000),"내 띠를 찾아 넘겨 보세요  →",font=BD(44),fill="white",anchor="mm")
    d.text((W/2,1075),"저장해 두고 한 주 동안 꺼내 보세요",font=RG(36),fill=(255,214,220),anchor="mm")
    foot(d,1,6); files.append(img)
    # 2~5. 띠 3개씩
    for p in range(4):
        img=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(img)
        d.text((60,80),"이번 주 띠별 운세",font=EB(52),fill=INK,anchor="lm"); d.text((W-60,80),rng,font=BD(30),fill=SUB,anchor="rm")
        for k in range(3):
            r=rows[p*3+k]; y=160+k*375
            d.rounded_rectangle([50,y,W-50,y+345],radius=36,fill="white",outline=(242,222,226),width=3)
            ic=icon(r["b"],150); img.paste(ic,(90,y+40),ic)
            d.text((270,y+75),f"{T.ANIMALS[r['b']]}띠",font=EB(62),fill=INK,anchor="lm")
            nx=270+d.textlength(f"{T.ANIMALS[r['b']]}띠",font=EB(62))+30
            stars(d,img,nx,y+77,21,48,r["score"])
            d.text((270,y+150),r["line"],font=BD(38),fill=(60,64,78),anchor="lm")
            d.text((270,y+215),f"최고의 날  {r['best']}요일",font=BD(32),fill=ACC,anchor="lm")
            d.text((270,y+280),"연애",font=BD(30),fill=SUB,anchor="lm"); dots(d,360,y+280,r["love"])
            d.text((540,y+280),"금전",font=BD(30),fill=SUB,anchor="lm"); dots(d,630,y+280,r["money"])
        foot(d,p+2,6); files.append(img)
    # 6. TOP3 + 안내
    top=sorted(rows,key=lambda r:(-r["score"],r["b"]))[:3]
    img=Image.new("RGB",(W,H)); d=red(img)
    d.text((W/2,170),"이번 주 운 좋은 띠",font=EB(80),fill="white",anchor="mm")
    d.text((W/2,260),"TOP 3",font=EB(110),fill=(255,226,230),anchor="mm")
    for i,r in enumerate(top):
        y=380+i*190; d.rounded_rectangle([140,y,W-140,y+160],radius=40,fill="white")
        d.text((210,y+80),f"{i+1}",font=EB(72),fill=ACC,anchor="mm")
        ic=icon(r["b"],110); img.paste(ic,(270,y+25),ic)
        d.text((410,y+80),f"{T.ANIMALS[r['b']]}띠",font=EB(60),fill=INK,anchor="lm")
        stars(d,img,680,y+80,19,44,r["score"])
    d.text((W/2,1000),"띠는 사주 여덟 글자 중 한 글자예요",font=BD(38),fill=(255,226,230),anchor="mm")
    d.text((W/2,1065),"내 사주로 보는 월별 운세는 프로필 링크에서",font=EB(42),fill="white",anchor="mm")
    d.text((W/2,1150),"naepalnaebon.vercel.app",font=BD(36),fill=(255,214,220),anchor="mm")
    foot(d,6,6); files.append(img)
    best=[T.ANIMALS[r["b"]] for r in top]
    lines="\n".join(f'{T.ICON[r["b"]]} {T.ANIMALS[r["b"]]}띠 {T.star_text(r["score"])} {r["line"]}' for r in rows)
    caption=f"""📅 이번 주({rng}) 띠별 운세
이번 주 운 좋은 띠는 {"·".join(best)}띠 🍀

(★ 1점 · ☆ 0.5점)
{lines}

🔖 저장해 두고 한 주 동안 꺼내 보세요
📩 가족·친구 띠도 확인해서 보내 주세요
👉 내 사주로 보는 월별 운세는 프로필 링크에서

#주간운세 #이번주운세 #띠별운세 #운세 #사주 #내팔내본"""
    return stamp,files,caption

# ---------- 60일주 시리즈 ----------
START=date(2026,10,13)   # 시리즈 #1(갑자일주) 화요일
def build_ilju(today):
    n=max(0,(today-START).days//7); i=n%60; s,b=i%10,i%12
    IL=M.load_js("js/ilju.js"); gz=T.STEMS[s]+T.BR[b]; kr=T.STEM_KR[s]+T.BR_KR[b]; t=IL[gz]
    sent=lambda txt,k: " ".join([x.strip()+"." for x in txt.split(". ") if x.strip()][:k]).replace("..",".")
    stamp=f"{today.isoformat()}_ilju"; files=[]; slug=M.ilju_slug(i)
    # 1. 표지
    img=Image.new("RGB",(W,H)); d=red(img)
    d.rounded_rectangle([W/2-230,170,W/2+230,240],radius=35,fill="white"); d.text((W/2,205),f"60일주 시리즈 #{n+1}",font=BD(36),fill=ACC,anchor="mm")
    d.text((W/2,420),kr,font=EB(260),fill="white",anchor="mm")
    d.text((W/2,600),"일주",font=EB(120),fill=(255,226,230),anchor="mm")
    d.text((W/2,730),f"{M.IMG[s]}의 기운 · {T.ANIMALS[b]}의 자리",font=BD(42),fill=(255,226,230),anchor="mm")
    para(d,140,820,sent(t["n"],1),BD(40),W-280,"white",1.55)
    d.text((W/2,1150),"성격 · 연애 · 일과 재물  →",font=BD(40),fill=(255,214,220),anchor="mm")
    foot(d,1,5); files.append(img)
    # 2~4. 본문
    pages=[("성격",[("",sent(t["n"],6))]),("연애",[("남성이라면",sent(t["m"],3)),("여성이라면",sent(t["f"],3))]),("일 · 재물",[("",sent(t["j"],6))])]
    for k,(h,blocks) in enumerate(pages):
        img=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(img)
        d.text((70,110),f"{kr}일주",font=EB(44),fill=ACC,anchor="lm")
        d.text((70,200),h,font=EB(96),fill=INK,anchor="lm")
        y=310
        for sub,txt in blocks:
            if sub: d.text((70,y),sub,font=EB(44),fill=ACC); y+=75
            y=para(d,70,y,txt,RG(44),W-140,(55,60,75),1.7)+40
        foot(d,k+2,5); files.append(img)
    # 5. 안내
    img=Image.new("RGB",(W,H)); d=red(img)
    d.text((W/2,330),"내 일주는 뭘까?",font=EB(96),fill="white",anchor="mm")
    para(d,140,450,"일주는 태어난 날로 정해져서 만세력을 봐야 알 수 있어요. 생년월일만 넣으면 내 일주와 사주 풀이를 무료로 볼 수 있어요.",BD(42),W-280,(255,230,234),1.6)
    d.rounded_rectangle([140,800,W-140,920],radius=60,fill="white"); d.text((W/2,860),"프로필 링크에서 무료로 보기",font=EB(48),fill=(194,24,91),anchor="mm")
    d.text((W/2,1010),f"{kr}일주인 친구를 태그해 주세요",font=BD(40),fill="white",anchor="mm")
    d.text((W/2,1080),"다음 주 화요일, 다음 일주가 이어져요",font=RG(36),fill=(255,214,220),anchor="mm")
    foot(d,5,5); files.append(img)
    caption=f"""60일주 시리즈 #{n+1} {kr}일주 🔮
{sent(t["n"],1)}

👇 {kr}일주인 친구를 태그해 주세요
💬 내 일주가 궁금하면 프로필 링크에서 생년월일만 넣어 보세요
📌 매주 화요일, 60일주가 하나씩 이어져요 (자세한 풀이: naepalnaebon.vercel.app/ilju/{slug}.html)

#{kr}일주 #일주 #사주 #사주풀이 #내팔내본"""
    return stamp,files,caption

# ---------- 매일 깨알정보 (사주 용어 ↔ 띠 궁합 번갈아) ----------
TIP_START=date(2026,10,9)
STORY=None
import re as _re, random as _random
def nohan(t):   # 이미지 글꼴(Pretendard)에 한자가 없어 괄호 속 한자와 남은 한자를 뺌
    t=_re.sub(r"\s?\([一-鿿·,\s]+\)","",t or ""); return _re.sub(r"[一-鿿]","",t)
def fit_para(d,x,y,text,maxw,maxh,fill,sizes=(56,52,48,44,40,36,33),gap=1.6):
    """상자 높이에 맞을 때까지 글자 크기를 줄여 문단을 그림"""
    text=nohan(text)
    for fs in sizes:
        lines=wrap(d,text,RG(fs),maxw)
        if len(lines)*int(fs*gap)<=maxh: break
    for ln in lines: d.text((x,y),ln,font=RG(fs),fill=fill); y+=int(fs*gap)
    return y
def body_page(title,kicker,blocks,page,total):
    img=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(img)
    d.text((70,110),kicker,font=EB(40),fill=ACC,anchor="lm")
    d.text((70,200),title,font=EB(84),fill=INK,anchor="lm")
    y=300; room=H-96-60-y
    per=room//max(1,len(blocks))
    for sub,txt in blocks:
        y0=y
        if sub: d.text((70,y),sub,font=EB(42),fill=ACC); y+=70
        y=fit_para(d,70,y,txt,W-140,y0+per-y-30,(55,60,75))+30
    foot(d,page,total); return img
def tip_story(kind,no,title,sub,one,icons=None):
    SH=1920; img=Image.new("RGB",(W,SH)); d=red(img,SH)
    d.rounded_rectangle([W/2-240,330,W/2+240,405],radius=38,fill="white")
    d.text((W/2,367),f"{kind} #{no}",font=BD(40),fill=ACC,anchor="mm")
    y=560
    if icons:
        a,b=icons; ia,ib=icon(a,250),icon(b,250); img.paste(ia,(int(W/2-280),y),ia); img.paste(ib,(int(W/2+30),y),ib)
        d.text((W/2,y+125),"×",font=EB(90),fill="white",anchor="mm"); y+=360
    d.text((W/2,y+90),title,font=EB(170 if len(title)<=4 else 120 if len(title)<=7 else 96),fill="white",anchor="mm")
    d.text((W/2,y+250),sub,font=EB(70),fill=(255,226,230),anchor="mm")
    fit_para(d,130,y+360,one,W-260,320,"white",sizes=(46,42,38))
    # 스토리 속 그림은 눌리지 않으므로 버튼 모양 대신 안내 문구로
    d.line([(W/2-200,1490),(W/2+200,1490)],fill=(255,190,200),width=2)
    d.text((W/2,1555),"자세한 풀이는 오늘 올라온 게시물에서",font=EB(44),fill="white",anchor="mm")
    d.text((W/2,1620),"프로필 → 게시물 5장 넘겨 보기",font=BD(36),fill=(255,214,220),anchor="mm")
    d.text((W/2,1700),"내팔내본 · naepalnaebon.vercel.app",font=BD(36),fill=(255,214,220),anchor="mm")
    return img
def build_tip(today):
    n=max(0,(today-TIP_START).days)
    terms=[]
    for g in "ABCD":
        p=os.path.join(ROOT,"tools","data",f"terms_{g}.json")
        if os.path.exists(p): terms+=json.load(io.open(p,encoding="utf-8"))["terms"]
    pairs=[(a,b) for a in range(12) for b in range(a,12)]
    _random.Random(7).shuffle(terms); _random.Random(11).shuffle(pairs)   # 고정된 순서로 섞어 다양하게
    HOT=["도화살","삼재","홍염살","역마살","천을귀인","대운","일주","신강","귀문관살","원진살"]   # 관심 많은 용어부터
    terms=sorted(terms,key=lambda t:HOT.index(t["term"]) if t["term"] in HOT else len(HOT))
    pairs=[p for p in pairs if p[0]!=p[1]][:6]+[p for p in pairs if not (p in [q for q in pairs if q[0]!=q[1]][:6])]
    stamp=f"{today.isoformat()}_tip"; files=[]
    if n%2==0:   # 사주 용어
        t=terms[(n//2)%len(terms)]; no=n//2+1
        img=Image.new("RGB",(W,H)); d=red(img)
        d.rounded_rectangle([W/2-220,200,W/2+220,270],radius=35,fill="white"); d.text((W/2,235),f"사주 깨알정보 #{no}",font=BD(36),fill=ACC,anchor="mm")
        d.text((W/2,470),t["term"],font=EB(200 if len(t["term"])<=3 else 150 if len(t["term"])<=4 else 120),fill="white",anchor="mm")
        d.text((W/2,640),"무슨 뜻일까?",font=EB(72),fill=(255,226,230),anchor="mm")
        fit_para(d,130,760,t["one"],W-260,300,"white",sizes=(44,40,36))
        d.text((W/2,1160),"넘겨서 알아보기  →",font=BD(40),fill=(255,214,220),anchor="mm")
        foot(d,1,5); files.append(img)
        files.append(body_page(t["term"],"쉽게 말하면",[("",t.get("easy","").replace("쉽게 말하면:","").strip())],2,5))
        files.append(body_page(t["term"],"자세히 알아보기",[("",t.get("detail",""))],3,5))
        bl=[(h,t.get(k,"")) for h,k in [("연애·인간관계","love"),("일·재물","work")] if t.get(k)] or [("내 사주에서 볼 때",t.get("traits",""))]
        files.append(body_page(t["term"],"생활 속에서는",bl,4,5))
        f=(t.get("faq") or [{"q":"","a":""}])[0]
        img=Image.new("RGB",(W,H)); d=red(img)
        d.text((70,170),"Q.",font=EB(80),fill=(255,226,230)); fit_para(d,70,280,f["q"],W-140,170,"white",sizes=(48,44,40))
        d.text((70,470),"A.",font=EB(80),fill=(255,226,230)); fit_para(d,70,580,f["a"],W-140,330,(255,236,240),sizes=(40,36,33))
        d.rounded_rectangle([110,960,W-110,1070],radius=55,fill="white"); d.text((W/2,1015),"내 사주에도 있을까? 프로필 링크에서",font=EB(40),fill=(194,24,91),anchor="mm")
        d.text((W/2,1135),"저장해 두고 필요할 때 꺼내 보세요",font=RG(34),fill=(255,214,220),anchor="mm")
        foot(d,5,5); files.append(img)
        caption=f"""사주 깨알정보 #{no} {t["term"]} 뜻 🔮
{nohan(t["one"])}

🔖 저장해 두고 필요할 때 꺼내 보세요
💬 내 사주에 {t["term"]}{"이" if (ord(t["term"][-1])-0xAC00)%28 else "가"} 있는지 궁금하면 프로필 링크에서 생년월일만 넣어 보세요
📖 자세한 풀이: naepalnaebon.vercel.app/terms/{t["slug"]}.html

#사주공부 #사주용어 #{t["term"].replace(" ","")} #사주 #운세 #내팔내본"""
        story=tip_story("사주 깨알정보",no,t["term"],"무슨 뜻일까?",t["one"])
    else:        # 띠 궁합
        a,b=pairs[(n//2)%len(pairs)]; no=n//2+1
        rk=M.ddi_rel(a,b); name,score,txt,tip=M.REL_INFO[rk]; TR=M.load("ddi_traits.json")
        A,Bn=T.ANIMALS[a],T.ANIMALS[b]; pair=f"{A}띠 × {Bn}띠" if a!=b else f"{A}띠끼리"
        img=Image.new("RGB",(W,H)); d=red(img)
        d.rounded_rectangle([W/2-220,180,W/2+220,250],radius=35,fill="white"); d.text((W/2,215),f"궁합 깨알정보 #{no}",font=BD(36),fill=ACC,anchor="mm")
        ia,ib=icon(a,230),icon(b,230); img.paste(ia,(int(W/2-260),330),ia); img.paste(ib,(int(W/2+30),330),ib)
        d.text((W/2,445),"×",font=EB(90),fill="white",anchor="mm")
        d.text((W/2,680),pair,font=EB(96),fill="white",anchor="mm")
        d.text((W/2,800),"궁합은 몇 점?",font=EB(64),fill=(255,226,230),anchor="mm")
        d.text((W/2,1000),"넘겨서 확인하기  →",font=BD(40),fill=(255,214,220),anchor="mm")
        foot(d,1,5); files.append(img)
        img=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(img)
        d.text((70,110),pair,font=EB(44),fill=ACC,anchor="lm")
        d.text((W/2,380),f"{score}",font=EB(260),fill=ACC,anchor="mm"); d.text((W/2,560),f"점 · {name}",font=EB(64),fill=INK,anchor="mm")
        fit_para(d,90,680,txt,W-180,420,(55,60,75))
        foot(d,2,5); files.append(img)
        if a!=b:
            files.append(body_page(f"{A}띠는","두 사람의 성향",[("",TR[A]["trait"]),("연애할 때",TR[A]["love"])],3,5))
            files.append(body_page(f"{Bn}띠는","두 사람의 성향",[("",TR[Bn]["trait"]),("연애할 때",TR[Bn]["love"])],4,5))
        else:
            files.append(body_page(f"{A}띠는","타고난 성향",[("",TR[A]["trait"])],3,5))
            files.append(body_page("연애할 때",f"{A}띠의 연애",[("",TR[A]["love"])],4,5))
        img=Image.new("RGB",(W,H)); d=red(img)
        d.text((W/2,250),"잘 지내는 팁",font=EB(84),fill="white",anchor="mm")
        fit_para(d,110,380,tip,W-220,330,(255,236,240),sizes=(42,38,34))
        d.text((W/2,800),"진짜 궁합은 띠보다 일주!",font=EB(54),fill="white",anchor="mm")
        d.rounded_rectangle([110,880,W-110,990],radius=55,fill="white"); d.text((W/2,935),"두 사람 궁합, 프로필 링크에서 무료로",font=EB(40),fill=(194,24,91),anchor="mm")
        d.text((W/2,1070),f"{A}띠·{Bn}띠 친구를 태그해 주세요",font=BD(38),fill=(255,214,220),anchor="mm")
        foot(d,5,5); files.append(img)
        caption=f"""궁합 깨알정보 #{no} {pair} 궁합 {score}점 💞
{txt.split(". ")[0].rstrip(".")}.

👇 {A}띠·{Bn}띠 친구나 연인을 태그해 주세요
💬 진짜 궁합은 두 사람의 생년월일로! 프로필 링크에서 무료로 볼 수 있어요
📖 12띠 궁합표: naepalnaebon.vercel.app/gunghap-ddi/

#띠궁합 #궁합 #{A}띠 #{Bn}띠 #연애운 #내팔내본"""
        story=tip_story("궁합 깨알정보",no,pair,f"궁합 {score}점",txt.split(". ")[0].rstrip(".")+".",icons=(a,b))
    global STORY; STORY=story
    return stamp,files,caption

# ---------- 사주 일간별 순위 (목·토, 포스텔러식 재미 순위표) ----------
RANK_START=date(2026,10,10)   # 첫 회(토)
IL_INFO={"갑목":("목","큰 나무"),"을목":("목","꽃·덩굴"),"병화":("화","태양"),"정화":("화","촛불"),"무토":("토","큰 산"),"기토":("토","논밭"),"경금":("금","바위·쇠"),"신금":("금","보석"),"임수":("수","바다"),"계수":("수","빗물")}
EL_RGB={"목":(46,139,110),"화":(210,69,59),"토":(192,138,30),"금":(124,134,152),"수":(47,74,138)}
def build_rank(today):
    days=[RANK_START+timedelta(days=i) for i in range(max(0,(today-RANK_START).days)+1)]
    n=max(0,sum(1 for x in days if x.weekday() in (3,5))-1)
    R=json.load(io.open(os.path.join(ROOT,"tools","data","rank_texts.json"),encoding="utf-8"))["themes"]
    t=R[n%len(R)]; no=n+1
    stamp=f"{today.isoformat()}_rank"; files=[]
    # 1장: 순위표
    img=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(img)
    for yy in range(300):   # 위쪽 분홍 띠
        c=int(253-(yy/300)*2); d.line([(0,yy),(W,yy)],fill=(253,232-yy//30,235-yy//30))
    d.rounded_rectangle([W/2-170,40,W/2+170,96],radius=28,fill=ACC); d.text((W/2,68),f"사주 일간별 #{no}",font=BD(32),fill="white",anchor="mm")
    title=t["title"]; sp=title.rfind(" ",0,len(title)-3)
    l1,l2=(title[:sp],title[sp+1:]) if sp>0 else (title,"")
    d.text((W/2,150),l1,font=EB(64),fill=INK,anchor="mm"); d.text((W/2,232),l2,font=EB(78),fill=ACC,anchor="mm")
    d.text((W/2,292),t.get("hook",""),font=BD(32),fill=SUB,anchor="mm")
    y0=330; rh=84
    for i,r in enumerate(t["rank"][:10]):
        y=y0+i*rh; cy=y+rh//2
        if i%2==0: d.rounded_rectangle([40,y+4,W-40,y+rh-4],radius=20,fill=(253,238,240))
        medal=[(214,170,40),(160,165,175),(196,128,70)]
        d.ellipse([62,cy-26,114,cy+26],fill=medal[i] if i<3 else (232,214,218)); d.text((88,cy),str(i+1),font=EB(32),fill="white" if i<3 else INK,anchor="mm")
        el,img_w=IL_INFO.get(r["ilgan"],("토",""))
        d.rounded_rectangle([140,cy-30,290,cy+30],radius=30,fill=EL_RGB[el]); d.text((215,cy),r["ilgan"],font=EB(36),fill="white",anchor="mm")
        d.text((310,cy),img_w,font=BD(26),fill=SUB,anchor="lm")
        line=r["line"]; fnt=BD(36)
        while d.textlength(line,font=fnt)>W-470 and fnt.size>26: fnt=BD(fnt.size-2)
        d.text((430,cy),line,font=fnt,fill=INK,anchor="lm")
    d.rectangle([0,H-96,W,H],fill=ACC)
    d.text((W/2,H-48),"내 일간 모르면? 프로필 링크에서 1초 확인  ·  내팔내본",font=BD(32),fill="white",anchor="mm")
    files.append(img)
    # 2장: 내 일간 찾는 법
    img=Image.new("RGB",(W,H)); d=red(img)
    d.text((W/2,170),"내 일간 찾는 법",font=EB(88),fill="white",anchor="mm")
    steps=["프로필 링크 → 내팔내본 접속","생년월일(+태어난 시간) 입력","결과 맨 위 'OO일주'의 첫 글자가 내 일간"]
    for i,st_ in enumerate(steps):
        y=290+i*120; d.rounded_rectangle([90,y,W-90,y+96],radius=48,fill="white")
        d.text((150,y+48),str(i+1),font=EB(44),fill=ACC,anchor="mm"); d.text((200,y+48),st_,font=BD(36),fill=INK,anchor="lm")
    d.text((W/2,700),"예: 을사일주 → 을목",font=EB(48),fill=(255,226,230),anchor="mm")
    for i,(k,(el,_)) in enumerate(IL_INFO.items()):
        x=110+(i%5)*176; y=800+(i//5)*130
        d.rounded_rectangle([x,y,x+156,y+100],radius=24,fill=EL_RGB[el]); d.text((x+78,y+36),k[0],font=EB(40),fill="white",anchor="mm"); d.text((x+78,y+76),k,font=BD(26),fill=(255,240,240),anchor="mm")
    d.text((W/2,1110),"무료 · 가입 없이 바로",font=BD(38),fill=(255,214,220),anchor="mm")
    foot(d,2,2); files.append(img)
    top,bot=t["rank"][0],t["rank"][-1]
    caption=f"""{t.get("caption_q","너는 몇 위야? 👀")}
사주 일간별 {title} 🔮

🥇 1위 {top["ilgan"]} — {t.get("top_comment","")}
🔟 10위 {bot["ilgan"]} — {t.get("bottom_comment","")}

👇 친구 태그해서 몇 위인지 확인해 보세요
💬 내 일간을 모르면 프로필 링크에서 생년월일만 넣으면 1초 만에 나와요

#사주 #일간 #사주궁합 #{title.replace(" ","")} #운세 #내팔내본"""
    return stamp,files,caption

if __name__=="__main__":
    mode=sys.argv[1] if len(sys.argv)>1 else "week"
    today=date.fromisoformat(sys.argv[2]) if len(sys.argv)>2 else kst_today()
    stamp,files,caption={"week":build_week,"ilju":build_ilju,"tip":build_tip,"rank":build_rank}[mode](today)
    paths=[]
    for k,img in enumerate(files,1):
        p=f"share/weekly/{stamp}_{k}.jpg"; img.save(os.path.join(ROOT,p),quality=90,optimize=True); paths.append(p)
    meta={"images":paths,"caption":caption}
    if mode=="tip" and STORY:   # 깨알정보는 세로 스토리 이미지도 함께
        sp=f"share/weekly/{stamp}_story.jpg"; STORY.save(os.path.join(ROOT,sp),quality=90,optimize=True); meta["story"]=sp
    io.open(os.path.join(OUT,stamp+".json"),"w",encoding="utf-8",newline="\n").write(json.dumps(meta,ensure_ascii=False,indent=1))
    print(stamp,len(paths),"장")
