# -*- coding: utf-8 -*-
# 내팔내본 이미지 공통 스타일 (사이트 css/style.css와 같은 색·모양)
# 흰 바탕 · 따뜻한 회색 면 · 연분홍 강조 면 · 빨강 그라데이션 버튼(#E5484D→#C2185B) · 둥근 카드 + 은은한 그림자 · 오행 색
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD=os.path.join(ROOT,"tools","fonts")+"/"
EB=lambda s:ImageFont.truetype(FD+"Pretendard-ExtraBold.ttf",s)
BD=lambda s:ImageFont.truetype(FD+"Pretendard-Bold.ttf",s)
RG=lambda s:ImageFont.truetype(FD+"Pretendard-Regular.ttf",s)
BG=(255,255,255); SURF=(246,243,243); LINE=(231,224,225); TINT=(253,239,241)
INK=(28,36,56); SUB=(90,100,120); ACC=(214,48,75); G1=(229,72,77); G2=(194,24,91)
EL={"목":(46,139,110),"화":(210,69,59),"토":(192,138,30),"금":(124,134,152),"수":(47,74,138)}

def grad_fast(size,c1=G1,c2=G2):
    w,h=size; line=Image.new("RGB",(w,1))
    for x in range(w): line.putpixel((x,0),tuple(int(c1[i]+(c2[i]-c1[i])*x/max(1,w-1)) for i in range(3)))
    return line.resize((w,h))
def shadow(img,box,r,col=(214,48,75),alpha=40,blur=18,dy=8):
    x0,y0,x1,y1=[int(v) for v in box]
    lay=Image.new("RGBA",img.size,(0,0,0,0)); ImageDraw.Draw(lay).rounded_rectangle([x0,y0+dy,x1,y1+dy],radius=r,fill=col+(alpha,))
    lay=lay.filter(ImageFilter.GaussianBlur(blur)); img.paste(lay,(0,0),lay)
def card(img,box,r=28,fill=BG,outline=LINE,width=3,sh=True,shcol=(120,60,70),sha=26):
    if sh: shadow(img,box,r,shcol,sha)
    ImageDraw.Draw(img).rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=width)
def gpill(img,box,r=None):
    """빨강 그라데이션 알약(버튼) + 붉은 그림자"""
    x0,y0,x1,y1=[int(v) for v in box]; r=r if r is not None else (y1-y0)//2
    shadow(img,box,r,(214,48,72),70,16,8)
    g=grad_fast((x1-x0,y1-y0)); m=Image.new("L",g.size,0); ImageDraw.Draw(m).rounded_rectangle([0,0,g.width-1,g.height-1],radius=r,fill=255)
    img.paste(g,(x0,y0),m)
def logo(d,x,y,size,anchor="ls"):
    """내팔(남색) + 내본(빨강)"""
    f=EB(size); w=d.textlength("내팔내본",font=f)
    if anchor[0]=="r": x-=w
    elif anchor[0]=="m": x-=w/2
    d.text((x,y),"내팔",font=f,fill=INK,anchor="l"+anchor[1]); d.text((x+d.textlength("내팔",font=f),y),"내본",font=f,fill=ACC,anchor="l"+anchor[1])
def gband(img,box):
    x0,y0,x1,y1=[int(v) for v in box]; img.paste(grad_fast((x1-x0,y1-y0)),(x0,y0))
