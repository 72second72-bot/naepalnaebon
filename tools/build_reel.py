# -*- coding: utf-8 -*-
"""
매일 릴스: 요일별 주제 순위 세로 영상(1080×1920, 약 12초, 주제는 tools/data/reel_texts.json) → share/reels/{날짜}.mp4 (+ .json 캡션)
장면 이미지는 PIL로 만들고 ffmpeg로 이어 붙임(장면 전환 + 잔잔한 배경음은 파이썬으로 합성).
영상은 저장소에 올리지 않고 인스타에 파일로 바로 업로드(tools/ig.py publish_reel_file). .github/workflows/reel.yml이 매일 19:00 실행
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

RT=json.load(io.open(os.path.join(ROOT,"tools","data","reel_texts.json"),encoding="utf-8"))["themes"]
SAFE_L,SAFE_R=150,W-170   # 인스타 릴스 화면의 오른쪽 버튼·아래 설명에 가리지 않는 영역
def wstars(img,d,cx0,cy,n,r=40,gap=100):
    for k in range(5):   # 흰 별 = 1점, 왼쪽 반만 흰 별 = 0.5점
        cx=cx0-2*gap+k*gap
        pts=[(cx+(r if j%2==0 else r*.45)*math.cos(-math.pi/2+j*math.pi/5),cy+(r if j%2==0 else r*.45)*math.sin(-math.pi/2+j*math.pi/5)) for j in range(10)]
        d.polygon(pts,fill=(255,255,255) if k+1<=n else (235,150,170))
        if k+0.5==n:
            lay=Image.new("L",img.size,0); ImageDraw.Draw(lay).polygon(pts,fill=255); ImageDraw.Draw(lay).rectangle([cx,0,W,H],fill=0); img.paste((255,255,255),(0,0),lay)
def frame(kind,d0,th,rank=None,b=None,val=None,tip=None):
    img=Image.new("RGB",(W,H)); d=red(img,H); CX=(SAFE_L+SAFE_R)/2
    if kind=="cover":
        d.text((CX,330),f"{d0.month}월 {d0.day}일 {T.WEEK[d0.weekday()]}요일",font=BD(52),fill=(255,226,230),anchor="mm")
        d.text((CX,500),th["l1"],font=EB(90),fill=(255,226,230),anchor="mm")
        for k,ln in enumerate([th["l2"],th["l3"]]):
            fs=128 if len(ln)<=6 else 104 if len(ln)<=8 else 86
            d.text((CX,680+k*190),ln,font=EB(fs),fill="white",anchor="mm")
        d.rounded_rectangle([CX-330,1060,CX+330,1160],radius=50,fill="white")
        d.text((CX,1110),th["hook"],font=EB(48),fill=(194,24,91),anchor="mm")
    elif kind=="rank":
        d.text((CX,300),f"{rank}위",font=EB(150),fill=(255,226,230),anchor="mm")
        ic=icon(b,360); img.paste(ic,(int(CX-180),400),ic)
        d.text((CX,880),f"{T.ANIMALS[b]}띠",font=EB(140),fill="white",anchor="mm")
        wstars(img,d,CX,1030,val,r=38,gap=92)
        d.text((CX,1120),f"{th['label']} {val:.1f}",font=EB(54),fill=(255,226,230),anchor="mm")
        BW.fit_para(d,SAFE_L+10,1190,tip,SAFE_R-SAFE_L-20,200,"white",sizes=(52,48,44))
    else:   # cta
        d.text((CX,430),"내 띠는 몇 위?",font=EB(110),fill="white",anchor="mm")
        d.text((CX,580),"띠는 사주 여덟 글자 중 한 글자!",font=BD(48),fill=(255,226,230),anchor="mm")
        d.text((CX,650),"내 사주로 보면 훨씬 정확해요",font=BD(48),fill=(255,226,230),anchor="mm")
        d.rounded_rectangle([SAFE_L,760,SAFE_R,890],radius=65,fill="white")
        d.text((CX,825),"프로필 링크에서 무료로",font=EB(60),fill=(194,24,91),anchor="mm")
        d.text((CX,1000),"팔로우하면 매일 새 순위가 와요",font=BD(50),fill="white",anchor="mm")
        d.text((CX,1090),"재미로 봐 주세요",font=BD(44),fill=(255,214,220),anchor="mm")
        d.text((CX,1250),"내팔내본 · @naepalnaebon_official",font=BD(40),fill=(255,214,220),anchor="mm")
    return img

def span_days(d0,span):
    mon=d0-timedelta(days=d0.weekday())
    if span=="today": return [d0]
    if span=="week": return [mon+timedelta(days=i) for i in range(7)]
    if span=="weekend": return [mon+timedelta(days=5),mon+timedelta(days=6)]
    return [mon+timedelta(days=7+i) for i in range(7)]   # next
def theme_of(d0): return RT[d0.weekday()%len(RT)]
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
        if th["metric"]=="lovetotal": v=sum((f["love"]+f["total"])/2 for f in fs)/len(fs)
        else: v=sum(f[th["metric"]] for f in fs)/len(fs)
        return T.half(v)
    vals={b:val(b) for b in range(12)}
    top=sorted(range(12),key=lambda b:(-vals[b],T.seed(d0,b)%97))[:3]
    tips=[th["tips"][(T.seed(d0,th["key"])+k)%len(th["tips"])] for k in range(3)]
    scenes=[("cover",None,None,2.6),("rank",3,top[2],2.6),("rank",2,top[1],2.6),("rank",1,top[0],3.2),("cta",None,None,2.8)]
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
        for k,tt in enumerate([1,3.5,6,8.8,11.5]):
            subprocess.run(["ffmpeg","-y","-ss",str(tt),"-i",out,"-frames:v","1","-vf","scale=270:-1",out[:-4]+f"_t{k}.jpg"],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
    lines="\n".join(f"{i+1}위 {T.ICON[b]} {T.ANIMALS[b]}띠 — {tips[i]}" for i,b in enumerate(top))
    caption=f"""{caption_head(d0)}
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
