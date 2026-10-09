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

if __name__=="__main__":
    mode=sys.argv[1] if len(sys.argv)>1 else "week"
    today=date.fromisoformat(sys.argv[2]) if len(sys.argv)>2 else kst_today()
    stamp,files,caption=(build_week if mode=="week" else build_ilju)(today)
    paths=[]
    for k,img in enumerate(files,1):
        p=f"share/weekly/{stamp}_{k}.jpg"; img.save(os.path.join(ROOT,p),quality=90,optimize=True); paths.append(p)
    io.open(os.path.join(OUT,stamp+".json"),"w",encoding="utf-8",newline="\n").write(json.dumps({"images":paths,"caption":caption},ensure_ascii=False,indent=1))
    print(stamp,len(paths),"장")
