# -*- coding: utf-8 -*-
"""
매일 릴스: '오늘 운 좋은 띠 TOP 3' 세로 영상(1080×1920, 약 15초) → share/reels/{날짜}.mp4 (+ .json 캡션)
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

def frame(kind,d0,F=None,rank=None,b=None):
    img=Image.new("RGB",(W,H)); d=red(img,H)
    if kind=="cover":
        d.text((W/2,560),f"{d0.month}월 {d0.day}일 {T.WEEK[d0.weekday()]}요일",font=BD(56),fill=(255,226,230),anchor="mm")
        d.text((W/2,760),"오늘 운 좋은 띠",font=EB(120),fill="white",anchor="mm")
        d.text((W/2,960),"TOP 3",font=EB(220),fill=(255,226,230),anchor="mm")
        d.text((W/2,1200),"내 띠도 있을까?",font=BD(60),fill="white",anchor="mm")
    elif kind=="rank":
        f=F[b]
        d.text((W/2,420),f"{rank}위",font=EB(160),fill=(255,226,230),anchor="mm")
        ic=icon(b,420); img.paste(ic,(int(W/2-210),540),ic)
        d.text((W/2,1080),f"{T.ANIMALS[b]}띠",font=EB(150),fill="white",anchor="mm")
        for k in range(5):   # 흰 별 = 1점, 왼쪽 반만 흰 별 = 0.5점
            cx=W/2-200+k*100
            pts=[(cx+(40 if j%2==0 else 18)*math.cos(-math.pi/2+j*math.pi/5),1250+(40 if j%2==0 else 18)*math.sin(-math.pi/2+j*math.pi/5)) for j in range(10)]
            d.polygon(pts,fill=(255,255,255) if k+1<=f["total"] else (235,150,170))
            if k+0.5==f["total"]:
                lay=Image.new("L",img.size,0); ImageDraw.Draw(lay).polygon(pts,fill=255); ImageDraw.Draw(lay).rectangle([cx,0,W,H],fill=0); img.paste((255,255,255),(0,0),lay)
        d.text((W/2,1370),f"{f['total']:.1f}점",font=EB(64),fill=(255,226,230),anchor="mm")
        BW.fit_para(d,140,1460,f["short"]+". "+f["love_t"],W-280,260,"white",sizes=(52,48,44))
    elif kind=="care":
        d.text((W/2,420),"오늘 조심할 띠",font=EB(110),fill=(255,226,230),anchor="mm")
        ic=icon(b,380); img.paste(ic,(int(W/2-190),560),ic)
        d.text((W/2,1060),f"{T.ANIMALS[b]}띠",font=EB(140),fill="white",anchor="mm")
        BW.fit_para(d,140,1180,F[b]["text"],W-280,380,"white",sizes=(50,46,42))
    else:   # cta
        d.text((W/2,600),"내 띠는 몇 점?",font=EB(120),fill="white",anchor="mm")
        d.text((W/2,780),"12띠 전체 · 년생별 운세",font=BD(60),fill=(255,226,230),anchor="mm")
        d.rounded_rectangle([120,900,W-120,1040],radius=70,fill="white")
        d.text((W/2,970),"프로필 링크에서 무료로",font=EB(64),fill=(194,24,91),anchor="mm")
        d.text((W/2,1160),"팔로우하면 매일 아침 받아 봐요",font=BD(54),fill="white",anchor="mm")
        d.text((W/2,1700),"내팔내본 · @naepalnaebon_official",font=BD(44),fill=(255,214,220),anchor="mm")
    return img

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
    F=[T.fortune(d0,b) for b in range(12)]
    cnt={}
    for b,f in enumerate(F):   # build_today와 같은 규칙으로 한 줄 문장 배정
        k=cnt.get(f["rel"],0); cnt[f["rel"]]=k+1; r0=T.seed(d0,f["rel"])
        L=T.T["short"][f["rel"]]; R=T.T["rel"][f["rel"]]
        f["short"]=L[(r0+k)%len(L)]; f["text"]=R[(r0+k)%len(R)]+" "+T.pick(T.T["el"][f["er"]],d0,b,"e")
    order=sorted(range(12),key=lambda b:(-F[b]["total"],-F[b]["love"],b))
    top=order[:3]; care=min(range(12),key=lambda b:(F[b]["total"],F[b]["rel"]!="chung",b))
    scenes=[("cover",None,None,2.6),("rank",3,top[2],2.4),("rank",2,top[1],2.4),("rank",1,top[0],3.0),("care",None,care,2.6),("cta",None,None,2.8)]
    tmp=tempfile.mkdtemp(); paths=[]
    for i,(k,rk,b,dur) in enumerate(scenes):
        p=os.path.join(tmp,f"s{i}.png"); frame(k,d0,F,rk,b).save(p); paths.append((p,dur))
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
    lines="\n".join(f"{i+1}위 {T.ICON[b]} {T.ANIMALS[b]}띠 {T.star_text(F[b]['total'])}" for i,b in enumerate(top))
    caption=f"""🍀 {d0.month}월 {d0.day}일 오늘 운 좋은 띠 TOP 3
{lines}
⚠️ 조심할 띠: {T.ANIMALS[care]}띠

📩 {T.ANIMALS[top[0]]}띠 친구에게 보내 주세요!
👉 12띠 전체·년생별 운세와 내 사주 풀이는 프로필 링크에서

#오늘의운세 #띠별운세 #운세릴스 #사주 #운세 #내팔내본"""
    if os.environ.get("DRY")=="1":   # 시험 실행: 확인용 장면 사진
        for k,tt in enumerate([1,3.5,6,8.5,11,13]):
            subprocess.run(["ffmpeg","-y","-ss",str(tt),"-i",out,"-frames:v","1","-vf","scale=270:-1",out[:-4]+f"_t{k}.jpg"],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
    io.open(out[:-4]+".json","w",encoding="utf-8",newline="\n").write(json.dumps({"video":out,"caption":caption},ensure_ascii=False))
    print(out)
    return out,caption

if __name__=="__main__":
    d0=date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else (datetime.utcnow()+timedelta(hours=9)).date()
    build(d0)
