# -*- coding: utf-8 -*-
# 인스타 프로필 상단 고정용 배너 3장(각 1080×1350, 이어 붙이면 한 장의 가로 배너) → promo/insta/banner/
# 디자인은 사이트와 같게(tools/brand.py). 프로필 격자는 가운데 3:4만 보이므로 글자는 각 장의 좌우 70px 안쪽
#   python tools/insta_banner.py
import os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(ROOT,"tools"))
from brand import EB,BD,RG,BG,SURF,LINE,TINT,INK,SUB,ACC,EL,card,gpill,logo,gband,shadow
def HAN(s):   # 사이트 한자 글꼴과 같은 Noto Serif KR(굵게)
    f=ImageFont.truetype("C:/Windows/Fonts/NotoSerifKR-VF.ttf",s); f.set_variation_by_name("Black"); return f
EMO=lambda s:ImageFont.truetype("C:/Windows/Fonts/seguiemj.ttf",s)
TW,H=1080,1350; W=TW*3
def emoji(img,ch,x,y,size):
    lay=Image.new("RGBA",(160,160),(0,0,0,0)); ImageDraw.Draw(lay).text((80,80),ch,font=EMO(109),embedded_color=True,anchor="mm")
    lay=lay.resize((size,size),Image.LANCZOS); img.paste(lay,(int(x-size/2),int(y-size/2)),lay)

# 배경: 일반 피드(흰 바탕)와 구분되게 빨강 그라데이션 + 옅은 오행 한자 무늬 + 작은 반짝이
from brand import G1,G2
import math
img=Image.new("RGB",(W,H)); px=img.load()
for x in range(W):
    for y in range(0,H):
        t=min(1,max(0,(x/W)*0.75+(y/H)*0.25)); px[x,y]=tuple(int(G1[i]+(G2[i]-G1[i])*t) for i in range(3))
lay=Image.new("RGBA",(W,H),(0,0,0,0)); ld=ImageDraw.Draw(lay)
for ch,x,y,sz in [("木",-30,860,430),("火",760,-60,380),("土",1500,980,420),("金",2350,-40,380),("水",2900,820,440)]:
    ld.text((x,y),ch,font=HAN(sz),fill=(255,255,255,22))
def spark(cx,cy,r,a):
    pts=[(cx+(r if k%2==0 else r*.28)*math.cos(k*math.pi/4-math.pi/2),cy+(r if k%2==0 else r*.28)*math.sin(k*math.pi/4-math.pi/2)) for k in range(8)]
    ld.polygon(pts,fill=(255,255,255,a))
for cx,cy,r,a in [(980,170,22,150),(940,1180,14,110),(560,240,12,90),(1110,1200,18,120),(2080,250,20,140),(2110,1120,13,100),(3150,1190,22,140),(2230,190,12,90),(3170,240,15,110)]:
    spark(cx,cy,r,a)
img.paste(lay,(0,0),lay); d=ImageDraw.Draw(img)
# 위·아래 흰 띠 (문구는 장마다 가운데: 프로필 격자에서 잘리지 않게)
d.rectangle([0,0,W,112],fill=(255,255,255)); d.rectangle([0,H-104,W,H],fill=(255,255,255))
for k,(tp,bt) in enumerate([("무료 사주  •  무료 궁합","naepalnaebon.vercel.app"),("오늘의 운세  •  광고 없음","@naepalnaebon_official"),("가입 없음  •  앱 설치 없음","매일 새 운세 업데이트")]):
    d.text((k*TW+TW/2,56),tp,font=EB(40),fill=ACC,anchor="mm")
    d.text((k*TW+TW/2,H-52),bt,font=BD(36),fill=INK,anchor="mm")
WH=(255,255,255); PK=(255,222,228)

# ── 1장: 브랜드 ──
X=90
d.rounded_rectangle([X,190,X+360,250],radius=30,fill=WH)
d.text((X+180,220),"재미는 완전 있음",font=BD(28),fill=ACC,anchor="mm")
d.text((X-6,290),"내 팔자,",font=EB(150),fill=WH)
d.text((X-6,460),"내가 본다",font=EB(150),fill=PK)
d.text((X,692),"생년월일만 넣으면 끝",font=BD(46),fill=PK)
d.text((X,756),"성격 · 연애 · 돈 · 10년 운까지",font=EB(50),fill=WH)
for i,(ch,el) in enumerate([("木","목"),("火","화"),("土","토"),("金","금"),("水","수")]):
    px_=X+i*172; shadow(img,[px_,890,px_+144,1034],30,(60,0,20),70,14,8); d=ImageDraw.Draw(img)
    d.rounded_rectangle([px_,890,px_+144,1034],radius=30,fill=EL[el],outline=WH,width=5)
    d.text((px_+72,962),ch,font=HAN(84),fill="white",anchor="mm")
shadow(img,[X,1092,X+400,1196],52,(60,0,20),60,14,8); d=ImageDraw.Draw(img)
d.rounded_rectangle([X,1092,X+400,1196],radius=52,fill=WH)
logo(d,X+200,1144,64,anchor="mm")

# ── 2장: 여기서 볼 수 있어요 ──
X=TW+80
d.text((X,180),"여기서 다 볼 수 있어요",font=EB(64),fill=WH)
menu=[("🔮","사주 보기","사주 여덟 글자 · 타고난 성격 · 능력치","10년 대운 · 올해~내년 월별 운"),
      ("💞","궁합 보기","궁합 점수 · 커플 유형 · 케미 그래프","싸움 포인트 · 둘에게 좋은 날"),
      ("🌞","오늘의 운세","띠별 · 년생별 오늘 운세","내 사주로 보는 오늘의 내 운세")]
for i,(e,t,l1,l2) in enumerate(menu):
    y=290+i*275
    card(img,[X,y,X+900,y+235],r=32,outline=WH,shcol=(60,0,20),sha=70); d=ImageDraw.Draw(img)
    d.ellipse([X+40,y+57,X+160,y+177],fill=TINT)
    emoji(img,e,X+100,y+117,84)
    d.text((X+195,y+62),t,font=EB(54),fill=ACC if i==0 else INK,anchor="lm")
    d.text((X+195,y+132),l1,font=BD(32),fill=INK,anchor="lm")
    d.text((X+195,y+180),l2,font=RG(30),fill=SUB,anchor="lm")
d.text((X+450,1146),"전부 무료, 회원가입도 필요 없어요",font=BD(38),fill=WH,anchor="mm")

# ── 3장: 매일 올라와요 + 바로가기 ──
X=2*TW+80
d.text((X,180),"매일 이 시간에 올라와요",font=EB(64),fill=WH)
card(img,[X,280,X+900,820],r=32,outline=WH,shcol=(60,0,20),sha=70); d=ImageDraw.Draw(img)
sched=[("07:30","오늘의 띠별 · 년생별 운세"),("12:30","사주 · 궁합 깨알정보"),("18:30","오늘의 운세 릴스"),("21:30","오늘의 순위표")]
for i,(tm,tx) in enumerate(sched):
    y=312+i*124
    d.rounded_rectangle([X+36,y,X+226,y+88],radius=44,fill=TINT)
    d.text((X+131,y+44),tm,font=EB(40),fill=ACC,anchor="mm")
    d.text((X+256,y+44),tx,font=EB(42),fill=INK,anchor="lm")
    if i<3: d.line([(X+36,y+106),(X+864,y+106)],fill=LINE,width=2)
shadow(img,[X,880,X+900,1010],65,(60,0,20),70,16,10); d=ImageDraw.Draw(img)
d.rounded_rectangle([X,880,X+900,1010],radius=65,fill=WH)
d.text((X+450,945),"프로필 링크에서 무료로 보기",font=EB(54),fill=ACC,anchor="mm")
d.text((X+450,1080),"팔로우하면 매일 받아 볼 수 있어요",font=BD(38),fill=PK,anchor="mm")
d.text((X+450,1148),"@naepalnaebon_official",font=EB(40),fill=WH,anchor="mm")

os.makedirs(os.path.join(ROOT,"promo","insta","banner"),exist_ok=True)
out=os.path.join(ROOT,"promo","insta","banner")
img.save(os.path.join(out,"banner_full.png"))
for k in range(3):
    img.crop((k*TW,0,(k+1)*TW,H)).save(os.path.join(out,f"banner_{k+1}.jpg"),quality=92)
cw=int(H*3/4); g=Image.new("RGB",(cw*3+8,H),"white")   # 프로필 격자 미리보기(가운데 3:4, 칸 사이 흰 줄)
for k in range(3):
    t=img.crop((k*TW,0,(k+1)*TW,H)); off=(TW-cw)//2
    g.paste(t.crop((off,0,off+cw,H)),(k*(cw+4),0))
g.resize((g.width//2,H//2)).save(os.path.join(out,"preview_grid.jpg"),quality=90)
print("ok")
