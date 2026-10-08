# 링크 미리보기 이미지 생성 (Pretendard 글꼴 필요: jsDelivr orioncactus/pretendard@v1.3.9 packages/pretendard/dist/public/static/alternative/*.ttf 를 받아 PF 경로에 두고 실행)
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
os.chdir(r"E:\★☆ 민수의 만능도구함\★ HMS saju")
F="C:/Windows/Fonts/"
PF=r"C:/Users/User/AppData/Local/Temp/claude/E-----------------HMS-saju/c26f09cd-1263-4d32-ace6-4545cc2e408e/scratchpad/fonts/"
B=lambda s: ImageFont.truetype(PF+("Pretendard-ExtraBold.ttf" if s>=60 else "Pretendard-Bold.ttf"),s)   # 큰 제목은 ExtraBold
R=lambda s: ImageFont.truetype(PF+"Pretendard-Regular.ttf",s)
HAN=lambda s: ImageFont.truetype(F+"batang.ttc",s,index=0)
W,H=1200,630
INK=(28,36,56); SUB=(90,100,120); ACC=(214,48,75); ACC2=(194,24,91)
HEAT=[(253,230,232),(248,189,197),(238,124,141),(217,54,82),(163,18,63)]

def base():
    img=Image.new("RGB",(W,H),(255,248,247))
    # 오른쪽 위 부드러운 분홍 원 장식
    # 색은 단색으로 두고 모양(마스크)만 흐리게 해야 회색 번짐이 안 생김
    for box,col,al in [([720,-180,1380,480],(248,189,197),110),([-200,420,260,880],(253,222,226),150)]:
        m=Image.new("L",(W,H),0); ImageDraw.Draw(m).ellipse(box,fill=al); m=m.filter(ImageFilter.GaussianBlur(30))
        img.paste(Image.new("RGB",(W,H),col),(0,0),m)
    return img

def grad_pill(img,xy,text,font):
    x,y=xy; d=ImageDraw.Draw(img)
    tw=d.textlength(text,font=font); w,h=int(tw+44),56
    pill=Image.new("RGB",(w,h)); pd=ImageDraw.Draw(pill)
    for i in range(w):
        t=i/w; c=tuple(int(229*(1-t)+194*t) if k==0 else int(72*(1-t)+24*t) if k==1 else int(77*(1-t)+91*t) for k in range(3))
        pd.line([(i,0),(i,h)],fill=c)
    mask=Image.new("L",(w,h),0); ImageDraw.Draw(mask).rounded_rectangle([0,0,w-1,h-1],radius=28,fill=255)
    img.paste(pill,(x,y),mask)
    d.text((x+22,y+h/2),text,font=font,fill="white",anchor="lm")
    return w

def radar(img,cx,cy,r,vals,labels):
    lay=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(lay)
    n=len(vals); pt=lambda i,v:(cx+math.cos(-math.pi/2+i*2*math.pi/n)*r*v/5, cy+math.sin(-math.pi/2+i*2*math.pi/n)*r*v/5)
    for v in range(1,6): d.polygon([pt(i,v) for i in range(n)],outline=(221,214,216,255),width=2)
    for i in range(n): d.line([(cx,cy),pt(i,5)],fill=(221,214,216,255),width=2)
    poly=[pt(i,vals[i]) for i in range(n)]
    d.polygon(poly,fill=(214,48,75,70)); d.line(poly+[poly[0]],fill=ACC+(255,),width=5)
    for p in poly: d.ellipse([p[0]-8,p[1]-8,p[0]+8,p[1]+8],fill=ACC+(255,),outline=(255,255,255,255),width=3)
    img.paste(lay,(0,0),lay); dd=ImageDraw.Draw(img)
    for i,l in enumerate(labels):
        x,y=pt(i,6.6); dd.text((x,y),f"{l} {vals[i]}",font=B(24),fill=INK,anchor="mm")

def heat(img,x,y,vals,now=2,cell=58,gap=8,label=True):
    d=ImageDraw.Draw(img)
    # 이번 달 분홍 음영
    nx=x+now*(cell+gap)
    d.rounded_rectangle([nx-7,y-34,nx+cell+7,y+cell+7],radius=14,fill=(246,206,212))
    d.rounded_rectangle([nx+2,y-30,nx+cell-2,y-6],radius=12,fill=ACC)
    d.text((nx+cell/2,y-18),"이번 달",font=B(15),fill="white",anchor="mm")
    for i,v in enumerate(vals):
        cx=x+i*(cell+gap)
        d.rounded_rectangle([cx,y,cx+cell,y+cell],radius=12,fill=HEAT[v-1])
        d.text((cx+cell/2,y+cell/2),str(v),font=B(26),fill="white" if v>=3 else (90,26,42),anchor="mm")

FIVE=[("木",(46,139,110)),("火",(210,69,59)),("土",(192,138,30)),("金",(124,134,152)),("水",(47,74,138))]
def five(img,x,y,s=58,gap=10):
    d=ImageDraw.Draw(img)
    for i,(ch,c) in enumerate(FIVE):
        px=x+i*(s+gap); d.rounded_rectangle([px,y,px+s,y+s],radius=14,fill=c)
        d.text((px+s/2,y+s/2+2),ch,font=HAN(36),fill="white",anchor="mm")

# ---------- 1) 메인: 내팔내본 (내 팔자 내가 본다) ----------
img=base(); d=ImageDraw.Draw(img)
five(img,70,50,s=50,gap=9)
d.text((70,128),"내 팔자,",font=B(76),fill=INK)
d.text((70,218),"내가 본다",font=B(76),fill=ACC)
d.text((72,326),"생년월일만 넣으면 끝 · 전부 무료",font=R(29),fill=SUB)
# 세 가지 서비스: 사주 · 궁합 · 오늘의 운세
EMO=lambda n: ImageFont.truetype(F+"seguiemj.ttf",n)
x=70
for ic,t,hi in [("🔮","사주",True),("💞","궁합",False),("☀️","오늘의 운세",False)]:
    tw=d.textlength(t,font=B(28)); w=int(tw+86); y=384
    if hi:
        mask=Image.new("L",(w,56),0); ImageDraw.Draw(mask).rounded_rectangle([0,0,w-1,55],radius=28,fill=255)
        g=Image.new("RGB",(w,56)); gd=ImageDraw.Draw(g)
        for k in range(w): tt=k/w; gd.line([(k,0),(k,56)],fill=(int(229*(1-tt)+194*tt),int(72*(1-tt)+24*tt),int(77*(1-tt)+91*tt)))
        img.paste(g,(x,y),mask); d=ImageDraw.Draw(img); col="white"
    else:
        d.rounded_rectangle([x,y,x+w,y+56],radius=28,fill="white",outline=(240,200,206),width=3); col=INK
    d.text((x+22,y+29),ic,font=EMO(28),embedded_color=True,anchor="lm")
    d.text((x+62,y+29),t,font=B(28),fill=col,anchor="lm")
    x+=w+12
heat(img,72,508,[3,2,4,4,5,3,4],now=2,cell=44,gap=8)
radar(img,920,320,165,[3,4,3,2,4,5],["자립심","표현력","재물","책임감","배움","매력"])
d=ImageDraw.Draw(img)
d.text((W-40,H-28),"내팔내본 · naepalnaebon.vercel.app",font=B(22),fill=SUB,anchor="rs")
img.save("og.png",optimize=True)

# ---------- 2) 궁합: 우리 궁합 몇 점? ----------
img=base(); d=ImageDraw.Draw(img)
d.text((70,70),"💞",font=ImageFont.truetype(F+"seguiemj.ttf",64),embedded_color=True)
d.text((70,170),"우리 궁합",font=B(80),fill=INK)
d.text((70,266),"몇 점일까?",font=B(80),fill=ACC)
d.text((72,378),"성격 · 대화 · 돈 · 감정 케미와 데이트 좋은 날까지",font=R(28),fill=SUB)
grad_pill(img,(70,436),"두 사람 궁합 보기 →",B(28))
d.text((72,540),"연인 · 친구 · 직장 동료 · 가족",font=B(26),fill=INK)
# 점수 카드
card=Image.new("RGBA",(W,H),(0,0,0,0)); cd=ImageDraw.Draw(card)
cd.rounded_rectangle([700,50,1140,585],radius=36,fill=(255,255,255,235),outline=(240,214,218,255),width=3)
img.paste(card,(0,0),card); d=ImageDraw.Draw(img)
d.text((920,105),"큰 나무와 태양 커플",font=B(28),fill=ACC,anchor="mm")
d.text((900,180),"87",font=B(104),fill=ACC,anchor="mm"); d.text((988,202),"점",font=B(34),fill=SUB,anchor="mm")
radar(img,920,420,92,[5,4,4,3,5,4],["성격","생활","대화","돈","감정","띠"])
d.text((W-40,H-28),"내팔내본 · naepalnaebon.vercel.app",font=B(22),fill=SUB,anchor="rs")
img.save("og-gunghap.png",optimize=True)

# ---------- 3) 2027 신년운세 ----------
img=Image.new("RGB",(W,H),(163,18,63)); d=ImageDraw.Draw(img)
for i in range(H):  # 빨강 → 진한 다홍 그라데이션
    t=i/H; d.line([(0,i),(W,i)],fill=(int(229*(1-t)+150*t),int(72*(1-t)+16*t),int(77*(1-t)+60*t)))
deco=Image.new("RGBA",(W,H),(0,0,0,0)); dd=ImageDraw.Draw(deco)
dd.ellipse([760,-120,1320,440],fill=(255,255,255,40)); dd.ellipse([840,-40,1240,360],fill=(255,255,255,40))
img.paste(deco,(0,0),deco); d=ImageDraw.Draw(img)
d.text((1030,170),"未",font=HAN(260),fill=(255,240,242),anchor="mm")
d.text((70,90),"丁未年",font=HAN(36),fill=(255,214,220)); hw=d.textlength("丁未年",font=HAN(36)); d.text((70+hw+10,92),"· 붉은 양의 해",font=B(34),fill=(255,214,220))  # 한자는 명조체로
d.text((70,160),"2027년",font=B(96),fill="white")
d.text((70,270),"띠별 신년운세",font=B(84),fill="white")
d.text((72,390),"쥐띠부터 돼지띠까지 · 총운 · 연애 · 재물 · 건강",font=R(30),fill=(255,226,230))
x=70
for a in ["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]:
    w=d.textlength(a,font=B(24))+28
    d.rounded_rectangle([x,470,x+w,514],radius=22,fill=(255,255,255))
    d.text((x+w/2,492),a,font=B(24),fill=ACC2,anchor="mm"); x+=w+10
d.text((W-40,H-28),"내팔내본 · naepalnaebon.vercel.app",font=B(22),fill=(255,214,220),anchor="rs")
img.save("og-2027.png",optimize=True)
print("ok")
