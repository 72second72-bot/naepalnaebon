# -*- coding: utf-8 -*-
# 인스타 프로필 상단 고정용 3장 연결 이미지 (각 1080×1440, 3:4) → promo/insta/pin/
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
FD="tools/fonts/"; EB=lambda s:ImageFont.truetype(FD+"Pretendard-ExtraBold.ttf",s); BD=lambda s:ImageFont.truetype(FD+"Pretendard-Bold.ttf",s); RG=lambda s:ImageFont.truetype(FD+"Pretendard-Regular.ttf",s)
EMO=lambda s:ImageFont.truetype("C:/Windows/Fonts/seguiemj.ttf",s)
HAN=lambda s:ImageFont.truetype("C:/Windows/Fonts/batang.ttc",s,index=0)
TW,H=1080,1440; W=TW*3
ACC=(214,48,75); INK=(28,36,56); SUB=(110,100,108)
os.makedirs("promo/insta/pin",exist_ok=True)
img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
for x in range(W):   # 왼쪽 연분홍 → 오른쪽 진한 빨강
    t=x/W; t2=max(0,(t-0.55)/0.45)
    d.line([(x,0),(x,H)],fill=(int(255*(1-t2)+194*t2),int(244*(1-t2)+24*t2),int(245*(1-t2)+91*t2)))
deco=Image.new("RGBA",(W,H),(0,0,0,0)); dd=ImageDraw.Draw(deco)
for cx,cy,r,col in [(1080,260,330,(229,72,77,40)),(2160,1180,420,(255,255,255,45)),(560,1300,260,(214,48,75,28)),(2700,140,260,(255,255,255,40))]:
    dd.ellipse([cx-r,cy-r,cx+r,cy+r],fill=col)
dd.line([(x,1010+70*math.sin(x/420)) for x in range(0,W+1,8)],fill=(214,48,75,90),width=10)   # 세 장을 잇는 물결
dd.line([(x,1050+70*math.sin(x/420+0.9)) for x in range(0,W+1,8)],fill=(255,255,255,120),width=6)
img.paste(deco,(0,0),deco); d=ImageDraw.Draw(img)
# 1장: 브랜드
x0=90
d.rounded_rectangle([x0,150,x0+380,214],radius=32,fill="white"); d.text((x0+190,182),"무료 · 회원가입 없이",font=BD(30),fill=ACC,anchor="mm")
d.text((x0,280),"내 팔자,",font=EB(168),fill=INK); d.text((x0,470),"내가 본다",font=EB(168),fill=ACC)
d.text((x0+4,700),"생년월일만 넣으면 끝",font=BD(48),fill=SUB)
d.text((x0,800),"내팔",font=EB(120),fill=INK); d.text((x0+d.textlength("내팔",font=EB(120)),800),"내본",font=EB(120),fill=ACC)
for i,(ch,c) in enumerate([("木",(46,139,110)),("火",(210,69,59)),("土",(192,138,30)),("金",(124,134,152)),("水",(47,74,138))]):
    px=x0+i*112; d.rounded_rectangle([px,1150,px+96,1246],radius=24,fill=c); d.text((px+48,1200),ch,font=HAN(60),fill="white",anchor="mm")
# 2장: 실제 결과 화면 (SNS 카드에서 화면 부분만 잘라 씀)
def phone(src): return Image.open(src).convert("RGB").crop((56,462,1024,1202))
def place(card,cx,cy,ang,scale):
    card=card.resize((int(card.width*scale),int(card.height*scale)))
    m=Image.new("L",card.size,0); ImageDraw.Draw(m).rounded_rectangle([0,0,card.width-1,card.height-1],radius=44,fill=255)
    c4=card.convert("RGBA"); c4.putalpha(m)
    sh=Image.new("RGBA",(card.width+120,card.height+120),(0,0,0,0)); ImageDraw.Draw(sh).rounded_rectangle([60,75,60+card.width,75+card.height],radius=44,fill=(120,20,50,110)); sh=sh.filter(ImageFilter.GaussianBlur(28))
    sh.paste(c4,(60,60),c4); r=sh.rotate(ang,resample=Image.BICUBIC,expand=True)
    img.paste(r,(int(cx-r.width/2),int(cy-r.height/2)),r)
place(phone("promo/sns/out/saju_post/02_ability.png"),1080+455,540,5,0.70)
place(phone("promo/sns/out/gunghap_post/01_score.png"),1080+620,900,-5,0.70)
d=ImageDraw.Draw(img); d.text((1080+540,1330),"실제 결과 화면이에요",font=BD(40),fill=SUB,anchor="mm")
# 3장: 세 가지 서비스
x3=2160+90
d.text((x3,170),"한곳에서 전부 무료",font=EB(84),fill="white")
y=330
for ic,t,s in [("🔮","사주 보기","사주 원국 · 능력치 · 10년 대운 · 월별 운세"),("💞","궁합 보기","궁합 점수 · 케미 그래프 · 좋은 날 TOP5"),("☀️","오늘의 운세","매일 아침 띠별 · 년생별 운세")]:
    d.rounded_rectangle([x3,y,x3+900,y+190],radius=36,fill="white")
    d.text((x3+60,y+95),ic,font=EMO(78),embedded_color=True,anchor="lm")
    d.text((x3+190,y+62),t,font=EB(56),fill=INK,anchor="lm"); d.text((x3+192,y+132),s,font=RG(32),fill=SUB,anchor="lm")
    y+=225
d.rounded_rectangle([x3,1080,x3+900,1196],radius=58,fill="white")
t="프로필 링크에서 무료로 보기"; tw=d.textlength(t,font=EB(46)); sx=x3+450-(tw+64)/2
d.text((sx,1138),t,font=EB(46),fill=(194,24,91),anchor="lm"); d.text((sx+tw+12,1138),"👆",font=EMO(48),embedded_color=True,anchor="lm")
d.text((x3+450,1268),"naepalnaebon.vercel.app",font=BD(40),fill=(255,226,230),anchor="mm")
img.save("promo/insta/pin/panorama.png")
for i in range(3): img.crop((i*TW,0,(i+1)*TW,H)).save(f"promo/insta/pin/pin_{i+1}.jpg",quality=92)
gap=8; pv=Image.new("RGB",(W+2*gap,H),"white")
for i in range(3): pv.paste(img.crop((i*TW,0,(i+1)*TW,H)),(i*(TW+gap),0))
pv.resize((pv.width//3,pv.height//3)).save("promo/insta/pin/preview_grid.png")
print("ok")
