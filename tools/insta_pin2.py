# -*- coding: utf-8 -*-
# 오늘의 순위표 카드 1080×1350 (내팔내본 사이트 디자인: tools/brand.py) → 매일 게시는 build_weekly.py rank가 card()를 씀
#   python tools/insta_pin2.py [번호]   → promo/insta/pin2/ 시험용 (tools/data/pin_ranks.json)
import os, json, io, sys
from PIL import Image, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,"tools"))
import build_today as T
from brand import EB,BD,RG,BG,LINE,TINT,INK,SUB,ACC,EL,card as bcard,gpill,logo,gband
W,H=1080,1350
IL={"갑목":"목","을목":"목","병화":"화","정화":"화","무토":"토","기토":"토","경금":"금","신금":"금","임수":"수","계수":"수"}
DATA=json.load(io.open(os.path.join(ROOT,"tools","data","pin_ranks.json"),encoding="utf-8"))

def card(t,no=None,total=None,badge=None):
    img=Image.new("RGB",(W,H),BG); d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,336],fill=TINT)
    # 위: 배지 · 로고 · 제목
    badge=badge or f"순위표 {no}/{total}"
    bw=d.textlength(badge,font=EB(30))+60
    gpill(img,[60,46,60+bw,100]); d=ImageDraw.Draw(img)
    d.text((60+bw/2,73),badge,font=EB(30),fill="white",anchor="mm")
    logo(d,W-60,73,40,anchor="rm")
    d.text((60,124),t["t1"],font=BD(44),fill=SUB)
    t2=t["t2"]; sp=t2.rfind(" ")
    head,last=(t2[:sp+1],t2[sp+1:]) if sp>0 else (t2,"")
    fs=84
    while d.textlength(t2,font=EB(fs))>W-120: fs-=2
    d.text((58,178),head,font=EB(fs),fill=INK); d.text((58+d.textlength(head,font=EB(fs)),178),last,font=EB(fs),fill=ACC)
    d.text((60,294),t.get("sub",""),font=BD(29),fill=SUB)
    # 순위 목록 (흰 카드 안)
    n=len(t["rank"]); top,bot=362,1180
    bcard(img,[40,top,W-40,bot],r=32); d=ImageDraw.Draw(img)
    rh=(bot-top-24)/n; y0=top+12
    for i,r in enumerate(t["rank"]):
        yy=y0+i*rh; cy=int(yy+rh/2)
        if i<3: d.rounded_rectangle([56,yy+3,W-56,yy+rh-3],radius=20,fill=TINT)
        elif i<n-1: d.line([(76,yy+rh),(W-76,yy+rh)],fill=LINE,width=2)
        d.text((112,cy),str(i+1),font=EB(46 if i<3 else 38),fill=ACC if i<3 else INK,anchor="mm")
        if "il" in r:
            d.rounded_rectangle([160,cy-24,268,cy+24],radius=14,fill=EL[IL[r["il"]]])
            d.text((214,cy),r["il"],font=EB(29),fill="white",anchor="mm"); tx=296
        else:   # 띠: 그림 + 이름
            ic=Image.open(os.path.join(ROOT,"tools","data","icons",T.SLUG[r["ddi"]]+".png")).convert("RGBA").resize((50,50),Image.LANCZOS)
            img.paste(ic,(152,cy-25),ic)
            nm=T.ANIMALS[r["ddi"]]+"띠"; d.text((208,cy),nm,font=EB(24 if len(nm)>3 else 28),fill=INK,anchor="lm"); tx=334
        big,small=(31,23) if n<=10 else (28,21); g1,g2=(14,20) if n<=10 else (12,17)
        f1=EB(big)
        while d.textlength(r["a"],font=f1)>W-80-tx and f1.size>24: f1=EB(f1.size-1)
        if r.get("b"):
            d.text((tx,cy-g1),r["a"],font=f1,fill=INK,anchor="lm")
            d.text((tx,cy+g2),r["b"],font=RG(small),fill=SUB,anchor="lm")
        else: d.text((tx,cy),r["a"],font=f1,fill=INK,anchor="lm")
    # 아래: 친구 태그 안내 + 빨강 띠
    d.text((W/2,1216),"친구 태그하고 몇 위인지 물어보기  ·  재미로 봐 주세요",font=BD(26),fill=SUB,anchor="mm")
    gband(img,[0,H-96,W,H]); d=ImageDraw.Draw(img)
    d.text((W/2,H-48),t["foot"],font=BD(31),fill="white",anchor="mm")
    return img

if __name__=="__main__":
    os.makedirs(os.path.join(ROOT,"promo","insta","pin2"),exist_ok=True)
    only=int(sys.argv[1]) if len(sys.argv)>1 else None
    for k,t in enumerate(DATA,1):
        if only and k!=only: continue
        card(t,k,len(DATA)).save(os.path.join(ROOT,"promo","insta","pin2",f"pin_{k}.jpg"),quality=92)
        print("pin",k)
