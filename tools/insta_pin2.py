# -*- coding: utf-8 -*-
# 인스타 상단 고정 게시물(순위표형) 1080×1350 → promo/insta/pin2/
#   python tools/insta_pin2.py
import os, json, io
from PIL import Image, ImageDraw, ImageFont
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
FD=os.path.join(ROOT,"tools","fonts")+"/"
EB=lambda s:ImageFont.truetype(FD+"Pretendard-ExtraBold.ttf",s)
BD=lambda s:ImageFont.truetype(FD+"Pretendard-Bold.ttf",s)
RG=lambda s:ImageFont.truetype(FD+"Pretendard-Regular.ttf",s)
W,H=1080,1350
PAPER=(255,248,239); INK=(24,22,28); SUB=(108,98,96); RED=(214,48,75); PINK=(255,214,222); HL=(255,190,204)
EL={"목":(46,139,110),"화":(210,69,59),"토":(192,138,30),"금":(124,134,152),"수":(47,74,138)}
IL={"갑목":("목","큰 나무"),"을목":("목","꽃·덩굴"),"병화":("화","태양"),"정화":("화","촛불"),"무토":("토","큰 산"),"기토":("토","논밭"),"경금":("금","바위"),"신금":("금","보석"),"임수":("수","바다"),"계수":("수","빗물")}
import sys; sys.path.insert(0,"tools"); import build_today as T
DATA=json.load(io.open(os.path.join(ROOT,"tools","data","pin_ranks.json"),encoding="utf-8"))

def sticker(d,box,fill,r=18,off=6,line=4):
    x0,y0,x1,y1=box
    d.rounded_rectangle([x0+off,y0+off,x1+off,y1+off],radius=r,fill=INK)
    d.rounded_rectangle(box,radius=r,fill=fill,outline=INK,width=line)

def card(t,no=None,total=None,badge=None):
    img=Image.new("RGB",(W,H),PAPER); d=ImageDraw.Draw(img)
    # 위: 시리즈 표시 + 제목(형광펜 밑줄)
    badge=badge or f"저장각 순위표 {no}/{total}"
    bw=d.textlength(badge,font=EB(30))+64
    sticker(d,[60,48,60+bw,104],RED,r=28,off=5,line=3)
    d.text((60+bw/2,76),badge,font=EB(30),fill="white",anchor="mm")
    d.text((W-60,76),"내팔내본",font=EB(36),fill=RED,anchor="rm")
    y=128
    d.text((60,y),t["t1"],font=EB(52),fill=INK)
    tw=d.textlength(t["t2"],font=EB(84))
    d.rectangle([56,y+116,60+tw+8,y+152],fill=HL)
    d.text((60,y+62),t["t2"],font=EB(84),fill=INK)
    d.text((60,y+172),t["sub"],font=BD(30),fill=SUB)
    # 순위 10줄 (줄마다 큰 글 한 줄 + 작은 설명 한 줄, 1~3위는 연분홍 바탕)
    n=len(t["rank"]); y0=352; rh=83 if n<=10 else 69
    for i,r in enumerate(t["rank"]):
        yy=y0+i*rh; cy=yy+rh//2
        if i<3: d.rounded_rectangle([52,yy+3,W-52,yy+rh-3],radius=22,fill=(255,234,238))
        elif i<n-1: d.line([(70,yy+rh),(W-70,yy+rh)],fill=(234,224,216),width=2)
        d.text((108,cy),str(i+1),font=EB(48 if i<3 else 40),fill=RED if i<3 else INK,anchor="mm")
        if "il" in r:
            el,nick=IL[r["il"]]
            d.rounded_rectangle([158,cy-24,268,cy+24],radius=24,fill=EL[el])
            d.text((213,cy),r["il"],font=EB(29),fill="white",anchor="mm")
        else:   # 띠: 그림 + 이름
            ic=Image.open(f"{ROOT}/tools/data/icons/{T.SLUG[r['ddi']]}.png").convert("RGBA").resize((50,50),Image.LANCZOS)
            img.paste(ic,(150,cy-25),ic)
            d.text((206,cy),f"{T.ANIMALS[r['ddi']]}띠",font=EB(24 if len(T.ANIMALS[r['ddi']])>2 else 28),fill=INK,anchor="lm")
        big,small=(31,23) if n<=10 else (28,21); gap=(14,20) if n<=10 else (12,17); tx=296 if n<=10 else 334
        f1=EB(big)
        while d.textlength(r["a"],font=f1)>W-60-tx-40 and f1.size>24: f1=EB(f1.size-1)
        if r.get("b"):
            d.text((tx,cy-gap[0]),r["a"],font=f1,fill=INK,anchor="lm")
            d.text((tx,cy+gap[1]),r["b"],font=RG(small),fill=SUB,anchor="lm")
        else: d.text((tx,cy),r["a"],font=f1,fill=INK,anchor="lm")
    # 아래: 행동 유도
    by=H-148
    sticker(d,[52,by,W-58,by+86],INK,r=22,off=0,line=3)
    d.text((W/2-4,by+43),t["foot"],font=BD(31),fill="white",anchor="mm")
    d.text((W/2,H-22),"친구 태그하고 몇 위인지 물어보기  ·  내팔내본 @naepalnaebon_official",font=RG(22),fill=SUB,anchor="mb")
    return img

if __name__=="__main__":
    os.makedirs("promo/insta/pin2",exist_ok=True)
    import sys
    only=int(sys.argv[1]) if len(sys.argv)>1 else None
    for k,t in enumerate(DATA,1):
        if only and k!=only: continue
        card(t,k,len(DATA)).save(f"promo/insta/pin2/pin_{k}.jpg",quality=92)
        print("pin",k)
