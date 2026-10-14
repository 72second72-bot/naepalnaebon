# -*- coding: utf-8 -*-
"""
매일 릴스: 요일별 주제 순위 세로 영상(1080×1920, 약 25초, 주제는 tools/data/reel_texts.json) → share/reels/{날짜}.mp4 (+ .json 캡션)
움직이는 영상: 글자·띠 그림·별이 차례로 튀어나오고(PIL로 프레임마다 그림), 1위는 색종이, 4~12위 전체 순위 장면, 효과음+리듬 배경음(파이썬 합성).
프레임은 ffmpeg에 바로 넘겨 mp4로 만듦. 영상은 저장소에 올리지 않고 인스타에 파일로 업로드(tools/ig.py publish_reel_file). reel.yml이 매일 18:30 실행
  python tools/build_reel.py [YYYY-MM-DD]      (DRY=1이면 장면마다 확인용 사진 _t0~_t6.jpg도)
"""
import os, sys, io, json, math, wave, struct, subprocess, random
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_today as T
import build_weekly as BW
import topic_pause as TP
ROOT=T.ROOT; W,H=1080,1920; FPS=30
EB,BD,RG=BW.EB,BW.BD,BW.RG
WHITE=(255,255,255); PK=(255,226,230); PK2=(255,206,214); DEEP=(194,24,91); INK=(28,36,56); TINT=(253,239,241); ACC=(214,48,75)
RT=json.load(io.open(os.path.join(ROOT,"tools","data","reel_texts.json"),encoding="utf-8"))
EPOCH=date(2026,10,12)   # 월요일. 금=주말 묶음, 일=다음 주 묶음, 나머지 5요일=일반 묶음을 차례로(겹치지 않게)
CX=(150+(W-170))/2       # 인스타 오른쪽 버튼에 가리지 않는 가운데

# ---------- 주제 고르기 ----------
SAY="오늘"   # 저녁에 내일 것을 미리 올릴 때 post_reel.py가 "내일"로 바꿈 → '오늘' 주제 글이 '내일 ~'로
def span_days(d0,span):
    mon=d0-timedelta(days=d0.weekday())
    if span=="today": return [d0]
    if span=="week": return [mon+timedelta(days=i) for i in range(7)]
    if span=="weekend": return [mon+timedelta(days=5),mon+timedelta(days=6)]
    return [mon+timedelta(days=7+i) for i in range(7)]   # next
def _theme(d0):
    wk=(d0-EPOCH).days//7; w=d0.weekday()
    if w==4: g=TP.keep(RT["weekend"],d0); return g[wk%len(g)]
    if w==6: g=TP.keep(RT["next"],d0); return g[wk%len(g)]
    g=TP.keep(RT["general"],d0); pos=[0,1,2,3,None,4][w]   # 쉬는 주제(이별·재회)는 빼고
    return g[(wk*5+pos)%len(g)]
def theme_of(d0):
    t=_theme(d0)
    if SAY!="오늘" and t.get("span")=="today": t=json.loads(json.dumps(t,ensure_ascii=False).replace("오늘",SAY))
    return t
def caption_head(d0):
    if SAY=="내일": return f"{d0.month}월 {d0.day}일({T.WEEK[d0.weekday()]}) 미리 보기 · {theme_of(d0)['caption']}"
    return f"{d0.month}월 {d0.day}일 · {theme_of(d0)['caption']}"

# ---------- 그림 조각(레이어) ----------
def txt(s,font,fill=WHITE):
    s=BW.nohan(s); d=ImageDraw.Draw(Image.new("L",(1,1)))
    l,t,r,b=d.textbbox((0,0),s,font=font)
    im=Image.new("RGBA",(r-l+8,b-t+8),(0,0,0,0)); ImageDraw.Draw(im).text((4-l,4-t),s,font=font,fill=fill)
    return im
def pill(s,font,bg=WHITE,fg=DEEP,px=44,py=22):
    t=txt(s,font,fg); w,h=t.width+px*2,t.height+py*2
    im=Image.new("RGBA",(w,h),(0,0,0,0)); ImageDraw.Draw(im).rounded_rectangle([0,0,w-1,h-1],radius=h//2,fill=bg)
    im.alpha_composite(t,(px,py)); return im
def star_img(r,v,k,on=WHITE,off=(235,150,170)):
    """k번째 별(0~4)을 점수 v에 맞게: 꽉 찬 별 / 왼쪽 반만 찬 별 / 빈 별"""
    sz=r*2+4; im=Image.new("RGBA",(sz,sz),(0,0,0,0)); d=ImageDraw.Draw(im); c=sz/2
    pts=[(c+(r if j%2==0 else r*.45)*math.cos(-math.pi/2+j*math.pi/5),c+(r if j%2==0 else r*.45)*math.sin(-math.pi/2+j*math.pi/5)) for j in range(10)]
    d.polygon(pts,fill=on if k+1<=v else off)
    if k+0.5==v:
        m=Image.new("L",im.size,0); ImageDraw.Draw(m).polygon(pts,fill=255); ImageDraw.Draw(m).rectangle([c,0,sz,sz],fill=0)
        im.paste(on+(255,),(0,0),m)
    return im
def icon(b,size): return Image.open(os.path.join(BW.ICD,T.SLUG[b]+".png")).convert("RGBA").resize((size,size),Image.LANCZOS)
def para(s,maxw,sizes=(54,50,46,42),maxlines=3,fill=WHITE):
    s=BW.nohan(s); d=ImageDraw.Draw(Image.new("L",(1,1)))
    for fs in sizes:
        lines=BW.wrap(d,s,BD(fs),maxw)
        if len(lines)<=maxlines: break
    return [txt(l,BD(fs),fill) for l in lines],int(fs*1.55)

# ---------- 움직임 ----------
def ease_out(t): return 1-(1-t)**3
def ease_back(t,s=1.9): t-=1; return t*t*((s+1)*t+s)+1
class El:
    """한 조각: 언제(t0) 어떻게(pop 튀어나오기 / up 아래에서 올라오기 / left 왼쪽에서 미끄러지기) 나타나는지"""
    def __init__(s,img,cx,cy,t0,kind="up",dur=0.42,anchor="mm"):
        s.img,s.cx,s.cy,s.t0,s.kind,s.dur,s.anchor=img,cx,cy,t0,kind,dur,anchor
def draw_el(fr,e,t,fade_out):
    if t<e.t0: return
    p=min(1,(t-e.t0)/e.dur); a=ease_out(p)*fade_out
    if a<=0.01: return
    im=e.img; dx=dy=0
    if e.kind=="pop" and p<1:
        sc=max(0.05,ease_back(p))
        im=im.resize((max(1,int(im.width*sc)),max(1,int(im.height*sc))),Image.BILINEAR)
    elif e.kind=="up": dy=int((1-ease_out(p))*70)
    elif e.kind=="left": dx=int((1-ease_out(p))*-120)
    if a<0.999:
        im=im.copy(); im.putalpha(im.getchannel("A").point(lambda v:int(v*a)))
    x=e.cx-im.width/2 if e.anchor[0]=="m" else e.cx; y=e.cy-im.height/2
    fr.alpha_composite(im,(int(x+dx),int(y+dy)))

# ---------- 배경: 빨강 그라데이션 + 반짝이 + 색종이 ----------
def make_bg():
    img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
    for y in range(H):
        t=y/H; d.line([(0,y),(W,y)],fill=(int(229*(1-t)+194*t),int(72*(1-t)+24*t),int(77*(1-t)+91*t)))
    return img.convert("RGBA")
_r=random.Random(7)
SPARKS=[((_r.uniform(40,170) if k%2 else _r.uniform(W-150,W-40)),_r.uniform(120,H-200),_r.uniform(8,20),_r.uniform(0,6.28),_r.uniform(-14,14)) for k in range(18)]   # 글자를 가리지 않게 양옆에만
def sparkle(d,t):
    for x,y,r,ph,vy in SPARKS:
        a=int(70+70*math.sin(t*2.2+ph)); yy=(y+vy*t)%H; rr=r*(0.8+0.25*math.sin(t*3+ph))
        pts=[(x+(rr if k%2==0 else rr*.3)*math.cos(k*math.pi/4-math.pi/2),yy+(rr if k%2==0 else rr*.3)*math.sin(k*math.pi/4-math.pi/2)) for k in range(8)]
        d.polygon(pts,fill=(255,255,255,a))
CONF_COL=[(255,255,255),(255,214,222),(255,205,80),(46,139,110),(47,74,138),(255,160,60)]
def confetti(d,t,seed=3):
    if t<0 or t>3: return
    r=random.Random(seed)
    for _ in range(70):
        x0=CX+r.uniform(-60,60); vx=r.uniform(-650,650); vy=r.uniform(-1300,-500); rot=r.uniform(0,6.28); c=CONF_COL[r.randrange(len(CONF_COL))]; s=r.uniform(10,18)
        x=x0+vx*t; y=520+vy*t+900*t*t; ang=rot+t*8
        if y>H: continue
        pts=[(x+s*math.cos(ang+k*math.pi/2),y+s*0.55*math.sin(ang+k*math.pi/2)) for k in range(4)]
        d.polygon(pts,fill=c+(int(255*max(0,1-t/3)),))

# ---------- 장면: (조각 목록, 효과음 목록) ----------
def scene_cover(d0,th):
    els=[El(pill(f"{d0.month}월 {d0.day}일 {T.WEEK[d0.weekday()]}요일",BD(44),WHITE,DEEP,36,16),CX,330,0.1,"pop"),
         El(txt(th["l1"],EB(92),PK),CX,500,0.35,"up")]
    for k,ln in enumerate([th["l2"],th["l3"]]):
        fs=128 if len(ln)<=6 else 106 if len(ln)<=8 else 88
        els.append(El(txt(ln,EB(fs)),CX,680+k*190,0.6+k*0.25,"pop"))
    for k,ln in enumerate(th.get("intro","").split("|")):
        els.append(El(txt(ln,BD(46),PK),CX,1070+k*70,1.25+k*0.15,"up"))
    els.append(El(pill(th["hook"],EB(50)),CX,1290,1.7,"pop"))
    return els,[("whoosh",0.05),("pop",0.6),("pop",0.85),("ding",1.7)]
def scene_how(d0,th):
    ts,tb=T.day_pillar(d0); gz=f"{T.STEM_KR[ts]}{T.BR_KR[tb]}일"
    sp={"today":f"{SAY} 일진({gz})과","week":"이번 주 7일 일진과","weekend":"토·일 이틀 일진과","next":"다음 주 7일 일진과"}[th["span"]]
    lab=th["label"]; j="을" if (ord(lab[-1])-0xAC00)%28 else "를"
    els=[El(txt("어떻게 골랐을까?",EB(96)),CX,450,0.05,"pop")]
    for k,ln in enumerate([f"{sp} 12띠의 합·충,","오행이 서로 돕는지 부딪히는지로",f"{lab}{j} 계산했어요"]):
        els.append(El(txt(ln,BD(52),PK),CX,640+k*82,0.35+k*0.18,"up"))
    els.append(El(pill("3위부터 공개합니다!" if not th.get("reverse") else "점수 낮은 띠가 1위예요",EB(58)),CX,1060,1.25,"pop"))
    return els,[("whoosh",0.0),("ding",1.25)]
def scene_rank(th,rank,b,val,sv,tip):
    els=[El(txt(f"{rank}위",EB(170),PK),CX,320,0.05,"pop"),
         El(icon(b,380),CX,620,0.3,"pop",0.5),
         El(txt(f"{T.ANIMALS[b]}띠",EB(140)),CX,900,0.6,"up")]
    sfx=[("whoosh",0.0),("pop",0.3)]
    gap=96; x0=CX-2*gap
    for k in range(5):
        els.append(El(star_img(40,sv,k),x0+k*gap,1050,0.9+k*0.12,"pop",0.3))
        if k+0.5<=sv: sfx.append(("tick",0.9+k*0.12))
    els.append(El(txt(f"{th['label']} {val:.1f}",EB(54),PK),CX,1140,1.55,"up"))
    lines,lh=para(tip,W-150-170-30)
    for k,l in enumerate(lines): els.append(El(l,CX,1250+k*lh,1.85+k*0.2,"up"))
    if rank==1: sfx.append(("tada",0.3))
    return els,sfx
def scene_all(order,vals):
    els=[El(txt("내 띠는 몇 위?",EB(92)),CX,250,0.05,"pop")]
    cw,ch=800,1060; top=360
    cardim=Image.new("RGBA",(cw,ch),(0,0,0,0)); ImageDraw.Draw(cardim).rounded_rectangle([0,0,cw-1,ch-1],radius=36,fill=WHITE)
    els.append(El(cardim,CX,top+ch/2,0.15,"up",0.35))
    rh=(ch-40)/9; sfx=[("whoosh",0.0)]
    for i,b in enumerate(order[3:12]):
        row=Image.new("RGBA",(cw-40,int(rh)),(0,0,0,0)); d=ImageDraw.Draw(row)
        if i%2==0: d.rounded_rectangle([0,4,cw-41,int(rh)-4],radius=20,fill=TINT)
        d.text((60,rh/2),f"{i+4}위",font=EB(44),fill=ACC,anchor="mm")
        row.alpha_composite(icon(b,74),(118,int(rh/2-37)))
        d.text((210,rh/2),f"{T.ANIMALS[b]}띠",font=EB(44),fill=INK,anchor="lm")
        for k in range(5):
            st=star_img(21,vals[b],k,on=ACC,off=(240,205,212)); row.alpha_composite(st,(470+k*52,int(rh/2-st.height/2)))
        els.append(El(row,CX-cw/2+20,top+20+rh*i+rh/2,0.45+i*0.09,"left",0.35,anchor="lm"))
        sfx.append(("tick",0.45+i*0.09))
    return els,sfx
def scene_cta():
    els=[El(txt("내 사주로 보면",EB(80)),CX,420,0.05,"up"),El(txt("훨씬 정확해요",EB(100),PK),CX,540,0.25,"pop")]
    for k,ln in enumerate(["띠는 사주 여덟 글자 중 한 글자뿐!","생년월일시만 넣으면 사주 풀이·궁합·","오늘의 내 운세까지 가입 없이 무료"]):
        els.append(El(txt(ln,BD(46),PK if k==0 else WHITE),CX,700+k*66,0.55+k*0.15,"up"))
    els.append(El(pill("프로필 링크에서 무료로 보기",EB(58),px=60,py=30),CX,1010,1.15,"pop"))
    els.append(El(txt("팔로우하면 매일 새 순위가 와요",EB(48)),CX,1150,1.5,"up"))
    els.append(El(txt("띠 하나로 본 순위라 재미로 봐 주세요",BD(40),PK2),CX,1236,1.7,"up"))
    els.append(El(txt("내팔내본 · @naepalnaebon_official",BD(40),PK2),CX,1330,1.85,"up"))
    return els,[("whoosh",0.0),("ding",1.15)]

# ---------- 소리: 리듬 배경음 + 효과음 (저작권 걱정 없게 직접 합성) ----------
SR=22050
def synth(path,sec,events):
    n=int(sec*SR); buf=[0.0]*n; beat=60/112
    chords=[[261.63,329.63,392.0],[196.0,246.94,293.66],[220.0,261.63,329.63],[174.61,220.0,261.63]]
    rnd=random.Random(1)
    def add(t0,dur,fn):
        i0=int(t0*SR)
        for i in range(max(0,i0),min(n,i0+int(dur*SR))): buf[i]+=fn((i-i0)/SR)
    for i in range(n):   # 화음 깔개
        t=i/SR; c=chords[int(t/(beat*4))%4]; env=min(1,t/0.8)*min(1,(sec-t)/1.0)
        buf[i]+=env*sum(math.sin(2*math.pi*f*t)*0.035+math.sin(2*math.pi*f*2*t)*0.008 for f in c)
    t=0.0
    while t<sec-0.6:
        b=int(t/beat); c=chords[int(t/(beat*4))%4]
        add(t,0.28,lambda x:math.sin(2*math.pi*(55+70*math.exp(-x*30))*x)*math.exp(-x*9)*0.42)   # 킥
        add(t+beat/2,0.04,lambda x:(rnd.random()*2-1)*math.exp(-x*90)*0.10)                         # 하이햇
        for h in range(2):                                                                          # 아르페지오
            f=c[(b*2+h)%3]*2; add(t+h*beat/2,0.3,lambda x,f=f:math.sin(2*math.pi*f*x)*math.exp(-x*7)*0.05)
        t+=beat
    for kind,t0 in events:
        if kind=="ding": add(t0,0.6,lambda x:(math.sin(2*math.pi*1318*x)+0.6*math.sin(2*math.pi*1975*x))*math.exp(-x*6)*0.16)
        elif kind=="tick": add(t0,0.18,lambda x:math.sin(2*math.pi*(1760+400*x)*x)*math.exp(-x*22)*0.12)
        elif kind=="pop": add(t0,0.12,lambda x:math.sin(2*math.pi*(320+900*x)*x)*math.exp(-x*30)*0.22)
        elif kind=="whoosh":
            st=[0.0]
            def wf(x):
                st[0]=st[0]*0.85+(rnd.random()*2-1)*0.15; return st[0]*math.sin(math.pi*x/0.45)*0.5
            add(t0,0.45,wf)
        elif kind=="tada":
            for j,f in enumerate([523.25,659.25,783.99,1046.5]):
                add(t0+j*0.07,0.9,lambda x,f=f:(math.sin(2*math.pi*f*x)+0.3*math.sin(2*math.pi*2*f*x))*math.exp(-x*3)*0.09)
    peak=max(1e-6,max(abs(v) for v in buf)); g=0.85/peak if peak>0.85 else 1
    with wave.open(path,"wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h",int(max(-1,min(1,v*g))*30000)) for v in buf))

# ---------- 만들기 ----------
def build(d0):
    th=theme_of(d0); days=span_days(d0,th["span"])
    def val(b):   # 주제 점수 + 나머지 운을 조금 섞어 0.1 단위로(같은 점수끼리 순위가 엉뚱해 보이지 않게)
        fs=[T.fortune(x,b) for x in days]; ms=th["metric"].split("+")
        main=sum(sum(f[m] for m in ms)/len(ms) for f in fs)/len(fs)
        rest=sum((f["love"]+f["money"]+f["health"])/3 for f in fs)/len(fs)
        return round(min(5,max(1,min(4.88,main+0.2*(rest-3)))+((T.seed(d0,b,"r")%5)-2)*0.03+0.06),1)
    vals={b:val(b) for b in range(12)}
    order=sorted(range(12),key=lambda b:((vals[b] if th.get("reverse") else -vals[b]),T.seed(d0,b)%97))
    stars={b:T.half(vals[b]) for b in range(12)}
    top=order[:3]
    tips=[th["tips"][(T.seed(d0,th["key"])+k)%len(th["tips"])] for k in range(3)]
    plan=[(scene_cover(d0,th),3.4),(scene_how(d0,th),2.8),
          (scene_rank(th,3,top[2],vals[top[2]],stars[top[2]],tips[2]),3.9),(scene_rank(th,2,top[1],vals[top[1]],stars[top[1]],tips[1]),3.9),
          (scene_rank(th,1,top[0],vals[top[0]],stars[top[0]],tips[0]),4.6),(scene_all(order,stars),3.8),(scene_cta(),3.6)]
    total=sum(d for _,d in plan); events=[]; starts=[]; acc=0
    build.cover_ms=int((plan[0][1]-0.6)*1000)   # 릴스 표지: 첫 장면(제목)이 다 나타난 때
    for (els,sfx),dur in plan:
        starts.append(acc); events+=[(k,acc+t) for k,t in sfx]; acc+=dur
    os.makedirs(os.path.join(ROOT,"share","reels"),exist_ok=True)
    out=os.path.join(ROOT,"share","reels",f"{d0.isoformat()}.mp4")
    wav=out[:-4]+".wav"; synth(wav,total,events)
    bg=make_bg(); dry=os.environ.get("DRY")=="1"
    p=subprocess.Popen(["ffmpeg","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-i",wav,
        "-c:v","libx264","-preset","veryfast","-crf","22","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",out],
        stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    thumbs=[]; snap=[int((s+d-0.5)*FPS) for s,(_,d) in zip(starts,plan)]
    for fi in range(int(total*FPS)):
        t=fi/FPS
        si=max(i for i,s in enumerate(starts) if s<=t); (els,_),dur=plan[si]; lt=t-starts[si]
        fade=1 if lt<dur-0.28 else max(0,(dur-lt)/0.28)
        fr=bg.copy(); d=ImageDraw.Draw(fr); sparkle(d,t)
        for e in els: draw_el(fr,e,lt,fade)
        if si==4: confetti(d,lt-0.35)
        rgb=fr.convert("RGB"); p.stdin.write(rgb.tobytes())
        if dry and fi in snap: thumbs.append(rgb.resize((270,480)))
    p.stdin.close(); p.wait(); os.remove(wav)
    if p.returncode: raise SystemExit("ffmpeg 실패")
    for k,im in enumerate(thumbs): im.save(out[:-4]+f"_t{k}.jpg",quality=85)
    lines="\n".join(f"{i+1}위 {T.ICON[b]} {T.ANIMALS[b]}띠 — {tips[i]}" for i,b in enumerate(top))
    rest=" · ".join(f"{i+4}위 {T.ANIMALS[b]}" for i,b in enumerate(order[3:]))
    caption=f"""{caption_head(d0)}
{th.get("intro","").replace("|"," · ")}

{lines}

{rest}

📩 {T.ANIMALS[top[0]]}띠 친구에게 보내 주세요!
😊 띠 하나로 본 재미용 순위예요. 내 사주로 보는 운세는 프로필 링크에서

#운세릴스 #띠별운세 #연애운 #사주 #운세 #내팔내본"""
    io.open(out[:-4]+".json","w",encoding="utf-8",newline="\n").write(json.dumps({"video":out,"caption":caption},ensure_ascii=False))
    print(out,f"{total:.1f}초")
    return out,caption

if __name__=="__main__":
    d0=date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else (datetime.utcnow()+timedelta(hours=9)).date()
    build(d0)
