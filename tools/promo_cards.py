# -*- coding: utf-8 -*-
# SNS용 카드 이미지 (인스타그램 세로형 1080×1350): 2027 띠별 운세 표지 + 12장 → promo/2027/
import io, os, json, math
from PIL import Image, ImageDraw, ImageFont
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
PF=r"C:/Users/User/AppData/Local/Temp/claude/E-----------------HMS-saju/c26f09cd-1263-4d32-ace6-4545cc2e408e/scratchpad/fonts/"
F="C:/Windows/Fonts/"
EB=lambda s: ImageFont.truetype(PF+"Pretendard-ExtraBold.ttf",s)
B=lambda s: ImageFont.truetype(PF+"Pretendard-Bold.ttf",s)
R=lambda s: ImageFont.truetype(PF+"Pretendard-Regular.ttf",s)
HAN=lambda s: ImageFont.truetype(F+"batang.ttc",s,index=0)
EMO=lambda s: ImageFont.truetype(F+"seguiemj.ttf",s)
W,H=1080,1350
ACC=(214,48,75); INK=(28,36,56); SUB=(110,100,108)
D=json.load(io.open("tools/data/ddi2027.json",encoding="utf-8"))
ANIMALS=["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]
ICON=["🐭","🐮","🐯","🐰","🐲","🐍","🐴","🐑","🐵","🐔","🐶","🐷"]
SLUG=["rat","ox","tiger","rabbit","dragon","snake","horse","goat","monkey","rooster","dog","pig"]
os.makedirs("promo/2027",exist_ok=True)

def red_bg():
    img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
    for y in range(H):
        t=y/H; d.line([(0,y),(W,y)],fill=(int(229*(1-t)+150*t),int(72*(1-t)+16*t),int(77*(1-t)+60*t)))
    return img
# 한자는 Pretendard에 없어서 명조체로 섞어 그림
isH=lambda ch:"一"<=ch<="鿿"
def cw(d,ch,font): return d.textlength(ch,font=HAN(font.size) if isH(ch) else font)
def tw(d,text,font): return sum(cw(d,c,font) for c in text)
def wrap(d,text,font,maxw):
    lines,cur=[],""
    for ch in text:
        if tw(d,cur+ch,font)>maxw and cur:
            sp=cur.rfind(" ")
            if sp>0: lines.append(cur[:sp]); cur=cur[sp+1:]+ch
            else: lines.append(cur); cur=ch
        else: cur+=ch
    if cur: lines.append(cur)
    return lines
def line(d,x,y,text,font,fill):
    for ch in text:
        f=HAN(font.size) if isH(ch) else font
        d.text((x,y+(font.size*0.06 if isH(ch) else 0)),ch,font=f,fill=fill); x+=d.textlength(ch,font=f)
def para(d,xy,text,font,maxw,fill,gap=1.62):
    x,y=xy
    for ln in wrap(d,text,font,maxw):
        line(d,x,y,ln,font,fill); y+=font.size*gap
    return y

# 표지
img=red_bg(); d=ImageDraw.Draw(img)
d.text((W/2,330),"未",font=HAN(420),fill=(255,236,240),anchor="mm")
d.text((W/2,620),"丁未年",font=HAN(48),fill=(255,214,220),anchor="mm")
d.text((W/2,740),"2027년",font=EB(120),fill="white",anchor="mm")
d.text((W/2,880),"띠별 신년운세",font=EB(104),fill="white",anchor="mm")
d.text((W/2,990),"붉은 양의 해, 내 띠의 한 해는?",font=B(44),fill=(255,226,230),anchor="mm")
x0=(W-6*150)/2
for i in range(12):
    cx=x0+(i%6)*150+75; cy=1110+(i//6)*90
    d.text((cx,cy),ICON[i],font=EMO(64),embedded_color=True,anchor="mm")
d.text((W/2,1300),"넘겨서 내 띠 찾기 →  naepalnaebon.vercel.app/2027",font=B(32),fill=(255,214,220),anchor="mm")
img.save("promo/2027/00_cover.png",optimize=True)

# 띠별: 글이 아래 띠에 닿으면 글자 크기를 한 단계씩 줄여 다시 그림
def card(i,a,t,fs):
    img=Image.new("RGB",(W,H),(255,248,247)); d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,300],fill=(253,232,235))
    d.text((90,150),ICON[i],font=EMO(150),embedded_color=True,anchor="lm")
    d.text((280,110),"2027 정미년",font=B(38),fill=ACC)
    d.text((280,180),f"{a}띠 운세",font=EB(92),fill=INK)
    y=360
    q="“"+t["one"]+"”"; nl=len(wrap(d,q,B(42),W-220)); bh=68+nl*int(42*1.4)
    d.rounded_rectangle([70,y,W-70,y+bh],radius=28,fill=(255,255,255),outline=(240,214,218),width=3)
    para(d,(110,y+34),q,B(42),W-220,ACC,gap=1.4)
    y=y+bh+44
    d.text((80,y),"총운",font=EB(44),fill=INK); y+=66
    y=para(d,(80,y),t["total"],R(fs),W-160,(60,64,78),gap=1.58)
    y+=20
    for k,lab in [("love","연애"),("money","재물")]:
        d.text((80,y),lab,font=EB(38),fill=ACC); y=para(d,(200,y+2),t[k].split("요.")[0]+"요.",R(fs-2),W-280,(60,64,78),gap=1.5)+12
    d.rectangle([0,H-110,W,H],fill=ACC)
    d.text((W/2,H-55),f"전체 풀이·좋은 달 → naepalnaebon.vercel.app/2027/{SLUG[i]}.html",font=B(32),fill="white",anchor="mm")
    return img,y
for i,a in enumerate(ANIMALS):
    for fs in (34,32,30,28):
        img,y=card(i,a,D[a],fs)
        if y<=H-125: break
    img.save(f"promo/2027/{i+1:02d}_{SLUG[i]}.png",optimize=True)
print("카드 13장")
