# -*- coding: utf-8 -*-
"""
생활 심리 시리즈 (반말, 사주는 뒤에서 자연스럽게) — 2026-10-14 시작
  python tools/build_life.py why  [날짜]   # 「그럴 만한 이유」 넘겨 보기 6장 (수·토 20:30). 글 tools/data/why_texts.json
  python tools/build_life.py line [날짜]   # 「오늘의 한 줄」 1장 (매일 08:30). 글 tools/data/line_texts.json + 오늘의 띠별 운
결과: share/weekly/{날짜}_{모드}_{번호}.jpg + {날짜}_{모드}.json → tools/post_weekly.py가 배포 확인 후 게시 (.github/workflows/life.yml)
디자인은 사이트와 같게(tools/brand.py): 흰 바탕 · 연분홍 면 · 빨강 그라데이션 · 남색 글자 · 둥근 카드
"""
import io, os, sys, json
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw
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
    k=why_index(today); it=data[k%len(data)]; no=k+1; N=6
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
    # 2~4장 유형
    for i,t in enumerate(it["types"],1):
        img=Image.new("RGB",(W,H),WHITE); d=ImageDraw.Draw(img)
        pill(d,X0,120,f"그럴 만한 이유 #{no}",BD(30),K.ACC,K.TINT)
        num_circle(img,X0+60,330,60,i); d=ImageDraw.Draw(img)
        d.text((X0+150,330),f"유형 {i}",font=BD(40),fill=K.ACC,anchor="lm")
        f=fit(d,t["name"],(74,68,62,56),W-2*X0,2)
        y=text_box(d,X0,430,t["name"],f,W-2*X0,K.INK,1.3)+30
        fd=fit(d,t["desc"],(44,42,40,37,34),W-2*X0-80,5,RG)
        hd=len(wrap(d,t["desc"],fd,W-2*X0-60))*int(fd.size*1.55)+70   # 글 길이만큼만 분홍 상자
        bx=[X0-10,y,W-X0+10,y+hd]; d.rounded_rectangle(bx,radius=32,fill=K.TINT)
        text_box(d,X0+30,y+40,t["desc"],fd,W-2*X0-60,K.INK,1.55)
        y=bx[3]+50
        d.text((X0,y),"이런 말 자주 해",font=BD(34),fill=K.SUB); y+=60
        q="“"+t["say"]+"”"; fq=fit(d,q,(50,46,42,38),W-2*X0-80,2)
        lines=wrap(d,q,fq,W-2*X0-80); hq=len(lines)*int(fq.size*1.4)+70
        K.card(img,[X0,y,W-X0,y+hq],r=30); d=ImageDraw.Draw(img)
        text_box(d,X0+40,y+36,q,fq,W-2*X0-80,K.INK,1.4)
        footer(img,d,i+1,N); files.append(img)
    # 5장 사주로 보면
    img=Image.new("RGB",(W,H),WHITE); d=ImageDraw.Draw(img)
    pill(d,X0,120,f"그럴 만한 이유 #{no}",BD(30),K.ACC,K.TINT)
    d.text((X0,250),"사주로 보면",font=EB(84),fill=K.INK,anchor="lm")
    d.text((X0,340),"세 사람은 타고난 기운이 달라",font=BD(40),fill=K.SUB,anchor="lm")
    y=420
    for i,(nm,ki,why) in enumerate(it["saju"],1):
        K.card(img,[X0,y,W-X0,y+220],r=30); d=ImageDraw.Draw(img)
        num_circle(img,X0+70,y+70,40,i); d=ImageDraw.Draw(img)
        d.text((X0+130,y+70),nm,font=BD(38),fill=K.SUB,anchor="lm")
        d.text((X0+40,y+140),ki,font=EB(48),fill=K.ACC,anchor="lm")
        d.text((X0+40,y+190),why,font=RG(36),fill=K.INK,anchor="lm")
        y+=245
    d.text((X0,y),"* 사주 여덟 글자 속 기운이 많고 적은 걸로 본 경향이야",font=RG(28),fill=K.SUB)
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
    caption=f"""{it['hook']}
{it['sub']}

{names}

너는 몇 번이야? 댓글로 남겨 줘 💬
{it['tag']} 있으면 태그해 봐 👇
저장해 두고 생각날 때 꺼내 봐 📌

내 타고난 기운이 궁금하면 프로필 링크에서 무료로 🔮
#심리 #성격유형 #공감 #인간관계 #사주 #그럴만한이유 #내팔내본"""
    return f"{today.isoformat()}_why",files,caption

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
    stamp,files,caption={"why":build_why,"line":build_line}[mode](today)
    paths=[]
    for k,img in enumerate(files,1):
        p=f"share/weekly/{stamp}_{k}.jpg"; img.save(os.path.join(ROOT,p),quality=90,optimize=True); paths.append(p)
    io.open(os.path.join(OUT,stamp+".json"),"w",encoding="utf-8",newline="\n").write(json.dumps({"images":paths,"caption":caption},ensure_ascii=False,indent=1))
    print(stamp,len(paths),"장")
