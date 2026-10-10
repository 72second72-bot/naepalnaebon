# -*- coding: utf-8 -*-
"""
매일 릴스: 요일별 주제 순위 세로 영상(1080×1920, 약 21초, 주제는 tools/data/reel_texts.json) → share/reels/{날짜}.mp4 (+ .json 캡션)
장면 이미지는 PIL로 만들고 ffmpeg로 이어 붙임(장면 전환 + 잔잔한 배경음은 파이썬으로 합성).
영상은 저장소에 올리지 않고 인스타에 파일로 바로 업로드(tools/ig.py publish_reel_file). .github/workflows/reel.yml이 매일 18:30 실행
  python tools/build_reel.py [YYYY-MM-DD]
"""
import os, sys, io, json, math, wave, struct, subprocess, tempfile
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_today as T
import build_weekly as BW
ROOT=T.ROOT; W,H=1080,1920
EB,BD,RG,icon,red=BW.EB,BW.BD,BW.RG,BW.icon,BW.red
ACC=(214,48,75)

RT=json.load(io.open(os.path.join(ROOT,"tools","data","reel_texts.json"),encoding="utf-8"))
EPOCH=date(2026,10,12)   # 월요일. 금=주말 묶음, 일=다음 주 묶음, 나머지 5요일=일반 묶음을 차례로(겹치지 않게)
SAFE_L,SAFE_R=150,W-170   # 인스타 릴스 화면의 오른쪽 버튼·아래 설명에 가리지 않는 영역
def wstars(img,d,cx0,cy,n,r=40,gap=100):
    for k in range(5):   # 흰 별 = 1점, 왼쪽 반만 흰 별 = 0.5점
        cx=cx0-2*gap+k*gap
        pts=[(cx+(r if j%2==0 else r*.45)*math.cos(-math.pi/2+j*math.pi/5),cy+(r if j%2==0 else r*.45)*math.sin(-math.pi/2+j*math.pi/5)) for j in range(10)]
        d.polygon(pts,fill=(255,255,255) if k+1<=n else (235,150,170))
        if k+0.5==n:
            lay=Image.new("L",img.size,0); ImageDraw.Draw(lay).polygon(pts,fill=255); ImageDraw.Draw(lay).rectangle([cx,0,W,H],fill=0); img.paste((255,255,255),(0,0),lay)
def ctext(d,cy,text,maxw,maxh,fill,sizes=(54,50,46,42)):
    """가운데 정렬 문단(상자에 맞게 글자 크기 조절)"""
    text=BW.nohan(text)
    for fs in sizes:
        lines=BW.wrap(d,text,BD(fs),maxw)
        if len(lines)*int(fs*1.55)<=maxh: break
    for ln in lines: d.text(((SAFE_L+SAFE_R)/2,cy),ln,font=BD(fs),fill=fill,anchor="mm"); cy+=int(fs*1.55)
    return cy
def how_text(d0,th):
    ts,tb=T.day_pillar(d0)
    gz=f"{T.STEM_KR[ts]}{T.BR_KR[tb]}일"
    sp={"today":f"오늘 일진({gz})과","week":"이번 주 7일 일진과","weekend":"토·일 이틀 일진과","next":"다음 주 7일 일진과"}[th["span"]]
    return [f"{sp} 12띠의 합·충,",
            "오행이 서로 돕는지 부딪히는지로",
            f"{th['label']}{'을' if (ord(th['label'][-1])-0xAC00)%28 else '를'} 계산했어요"]
def frame(kind,d0,th,rank=None,b=None,val=None,tip=None):
    img=Image.new("RGB",(W,H)); d=red(img,H); CX=(SAFE_L+SAFE_R)/2
    if kind=="cover":
        d.text((CX,330),f"{d0.month}월 {d0.day}일 {T.WEEK[d0.weekday()]}요일",font=BD(52),fill=(255,226,230),anchor="mm")
        d.text((CX,500),th["l1"],font=EB(90),fill=(255,226,230),anchor="mm")
        for k,ln in enumerate([th["l2"],th["l3"]]):
            fs=128 if len(ln)<=6 else 104 if len(ln)<=8 else 86
            d.text((CX,680+k*190),ln,font=EB(fs),fill="white",anchor="mm")
        for k,ln in enumerate(th.get("intro","").split("|")):
            d.text((CX,1060+k*72),ln,font=BD(46),fill=(255,226,230),anchor="mm")
        d.rounded_rectangle([CX-340,1230,CX+340,1330],radius=50,fill="white")
        d.text((CX,1280),th["hook"],font=EB(48),fill=(194,24,91),anchor="mm")
    elif kind=="how":
        d.text((CX,430),"어떻게 골랐을까?",font=EB(96),fill="white",anchor="mm")
        for k,ln in enumerate(how_text(d0,th)):
            d.text((CX,620+k*82),ln,font=BD(52),fill=(255,226,230),anchor="mm")
        d.text((CX,960),"흰 별 하나 = 1점 · 반쪽 별 = 0.5점",font=BD(46),fill="white",anchor="mm")
        d.text((CX,1050),"3위부터 공개합니다!" if not th.get("reverse") else "점수가 낮은 띠부터 1위예요",font=EB(64),fill="white",anchor="mm")
        d.text((CX,1150),"끝까지 보고 내 띠를 찾아보세요",font=BD(46),fill=(255,214,220),anchor="mm")
    elif kind=="rank":
        d.text((CX,300),f"{rank}위",font=EB(150),fill=(255,226,230),anchor="mm")
        ic=icon(b,360); img.paste(ic,(int(CX-180),400),ic)
        d.text((CX,880),f"{T.ANIMALS[b]}띠",font=EB(140),fill="white",anchor="mm")
        wstars(img,d,CX,1030,val,r=38,gap=92)
        d.text((CX,1120),f"{th['label']} {val:.1f}",font=EB(54),fill=(255,226,230),anchor="mm")
        ctext(d,1215,tip,SAFE_R-SAFE_L-30,250,"white")
    else:   # cta
        d.text((CX,430),"내 띠는 몇 위?",font=EB(110),fill="white",anchor="mm")
        d.text((CX,580),"띠는 사주 여덟 글자 중 한 글자!",font=BD(48),fill=(255,226,230),anchor="mm")
        d.text((CX,650),"내 사주로 보면 훨씬 정확해요",font=BD(48),fill=(255,226,230),anchor="mm")
        d.rounded_rectangle([SAFE_L,760,SAFE_R,890],radius=65,fill="white")
        d.text((CX,825),"프로필 링크에서 무료로",font=EB(60),fill=(194,24,91),anchor="mm")
        for k,ln in enumerate(["생년월일시만 넣으면 사주 풀이·궁합·","오늘의 내 운세까지 가입 없이 무료!"]):
            d.text((CX,970+k*66),ln,font=BD(46),fill="white",anchor="mm")
        d.text((CX,1150),"팔로우하면 매일 새 주제 순위가 와요",font=EB(50),fill="white",anchor="mm")
        d.text((CX,1240),"띠 하나로 본 순위라 재미로 봐 주세요",font=BD(42),fill=(255,214,220),anchor="mm")
        d.text((CX,1340),"내팔내본 · @naepalnaebon_official",font=BD(40),fill=(255,214,220),anchor="mm")
    return img

def span_days(d0,span):
    mon=d0-timedelta(days=d0.weekday())
    if span=="today": return [d0]
    if span=="week": return [mon+timedelta(days=i) for i in range(7)]
    if span=="weekend": return [mon+timedelta(days=5),mon+timedelta(days=6)]
    return [mon+timedelta(days=7+i) for i in range(7)]   # next
def theme_of(d0):
    wk=(d0-EPOCH).days//7; w=d0.weekday()
    if w==4: g=RT["weekend"]; return g[wk%len(g)]
    if w==6: g=RT["next"]; return g[wk%len(g)]
    g=RT["general"]; pos=[0,1,2,3,None,4][w]
    return g[(wk*5+pos)%len(g)]
def caption_head(d0): return f"{d0.month}월 {d0.day}일 · {theme_of(d0)['caption']}"

def music(path,sec,sr=44100):
    """잔잔한 배경음: C-Am-F-G 화음을 부드럽게 깔고 작은 종소리"""
    chords=[[261.63,329.63,392.0],[220.0,261.63,329.63],[174.61,220.0,261.63],[196.0,246.94,293.66]]
    n=int(sec*sr); out=bytearray(); beat=sec/8
    for i in range(n):
        t=i/sr; c=chords[int(t/(beat*2))%4]
        env=min(1,t/1.0)*min(1,(sec-t)/1.2)
        v=sum(math.sin(2*math.pi*f*t)*0.05+math.sin(2*math.pi*f*2*t)*0.012 for f in c)
        bt=t%beat; bell=math.sin(2*math.pi*c[(int(t/beat))%3]*4*t)*math.exp(-bt*6)*0.06
        s=max(-1,min(1,(v+bell)*env))
        out+=struct.pack("<h",int(s*28000))
    with wave.open(path,"wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(bytes(out))

def build(d0):
    th=theme_of(d0); days=span_days(d0,th["span"])
    def val(b):
        fs=[T.fortune(x,b) for x in days]
        ms=th["metric"].split("+")
        v=sum(sum(f[m] for m in ms)/len(ms) for f in fs)/len(fs)
        return T.half(v)
    vals={b:val(b) for b in range(12)}
    top=sorted(range(12),key=lambda b:((vals[b] if th.get("reverse") else -vals[b]),T.seed(d0,b)%97))[:3]
    tips=[th["tips"][(T.seed(d0,th["key"])+k)%len(th["tips"])] for k in range(3)]
    scenes=[("cover",None,None,3.4),("how",None,None,3.0),("rank",3,top[2],4.2),("rank",2,top[1],4.2),("rank",1,top[0],4.8),("cta",None,None,3.2)]
    tmp=tempfile.mkdtemp(); paths=[]
    for i,(k,rk,b,dur) in enumerate(scenes):
        p=os.path.join(tmp,f"s{i}.png")
        frame(k,d0,th,rk,b,vals.get(b),tips[3-rk] if rk else None).save(p); paths.append((p,dur))
    X=0.45; total=sum(dd for _,dd in paths)-X*(len(paths)-1)
    wav=os.path.join(tmp,"m.wav"); music(wav,total)
    os.makedirs(os.path.join(ROOT,"share","reels"),exist_ok=True)
    out=os.path.join(ROOT,"share","reels",f"{d0.isoformat()}.mp4")
    args=["ffmpeg","-y"]
    for p,dd in paths: args+=["-loop","1","-framerate","30","-t",str(dd),"-i",p]
    args+=["-i",wav]
    # 장면을 같은 크기·속도로 맞춘 뒤 xfade(서서히 바뀌기)로 이어 붙임
    fl=[f"[{i}:v]scale=1080:1920,fps=30,format=yuv420p,setsar=1,settb=AVTB[v{i}]" for i in range(len(paths))]
    prev="v0"; off=0
    for i in range(1,len(paths)):
        off+=paths[i-1][1]-X
        fl.append(f"[{prev}][v{i}]xfade=transition=fade:duration={X}:offset={off:.2f}[x{i}]"); prev=f"x{i}"
    args+=["-filter_complex",";".join(fl),"-map",f"[{prev}]","-map",f"{len(paths)}:a","-c:v","libx264","-preset","veryfast","-crf","23","-pix_fmt","yuv420p","-r","30","-c:a","aac","-b:a","128k","-shortest","-movflags","+faststart",out]
    subprocess.run(args,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
    if os.environ.get("DRY")=="1":   # 시험 실행: 확인용 장면 사진
        for k,tt in enumerate([1.5,4.5,8,12,16.5,20.5]):
            subprocess.run(["ffmpeg","-y","-ss",str(tt),"-i",out,"-frames:v","1","-vf","scale=270:-1",out[:-4]+f"_t{k}.jpg"],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
    lines="\n".join(f"{i+1}위 {T.ICON[b]} {T.ANIMALS[b]}띠 — {tips[i]}" for i,b in enumerate(top))
    caption=f"""{caption_head(d0)}
{th.get("intro","").replace("|"," · ")}

{lines}

📩 {T.ANIMALS[top[0]]}띠 친구에게 보내 주세요!
😊 띠 하나로 본 재미용 순위예요. 내 사주로 보는 운세는 프로필 링크에서

#운세릴스 #띠별운세 #연애운 #사주 #운세 #내팔내본"""
    io.open(out[:-4]+".json","w",encoding="utf-8",newline="\n").write(json.dumps({"video":out,"caption":caption},ensure_ascii=False))
    print(out)
    return out,caption

if __name__=="__main__":
    d0=date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else (datetime.utcnow()+timedelta(hours=9)).date()
    build(d0)
