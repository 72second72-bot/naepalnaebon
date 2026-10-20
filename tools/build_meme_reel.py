# -*- coding: utf-8 -*-
"""
공감 밈 릴스(새 사람 유입용, 매일 12:00): 단계 밈 / 오행별 반응 / 상상 vs 현실 / 대화 썰을 날마다 번갈아.
글은 tools/data/meme_reels.json, 이모지는 tools/data/emoji/*.png. 디자인은 사이트와 같게(흰 바탕·연분홍·빨강), 위에 내팔내본 로고 고정,
끝은 '내 팔자 내가 본다, 내팔내본' 장면으로 브랜드를 기억하게 함. 움직임·소리는 build_reel.py의 부품을 같이 씀.
  python tools/build_meme_reel.py [YYYY-MM-DD]     → share/reels/meme_{날짜}.mp4 (+ .json)   (DRY=1이면 장면 사진도)
"""
import os, sys, io, json, subprocess
from datetime import datetime, timedelta, date
from PIL import Image, ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_reel as R
import build_weekly as BW
import topic_pause as TP
from build_reel import El, txt, ease_out
ROOT=R.ROOT; W,H,FPS=R.W,R.H,R.FPS
EB,BD,RG=BW.EB,BW.BD,BW.RG
WHITE=(255,255,255); INK=(28,36,56); SUB=(90,100,120); ACC=(214,48,75); TINT=(253,239,241); LINE=(231,224,225); SURF=(246,243,243)
G1,G2=(229,72,77),(194,24,91)
EL=[("목","나무","wood",(46,139,110)),("화","불","fire",(210,69,59)),("토","흙","earth",(192,138,30)),("금","쇠","metal",(124,134,152)),("수","물","water",(47,74,138))]
M=json.load(io.open(os.path.join(ROOT,"tools","data","meme_reels.json"),encoding="utf-8"))
START=date(2026,10,11); CYCLE=["chat","ohaeng","chat","vs","chat","steps"]   # 생활 밀착 대화 썰을 이틀에 한 번
# 2026-10-15부터 「너라면?」 고르기(pick, 반말)를 넣은 7일 순서. 그 전 날짜는 예전 순서 그대로
START2=date(2026,10,15); CYCLE2=["pick","chat","ohaeng","pick","vs","chat","steps"]
CX=R.CX; X0,X1=120,960   # 인스타 버튼에 안 가리는 가로 범위

# 2026-10-21부터 주 3회(월·수·금)만 (운영자 요청: 릴스가 너무 잦음). 게시하는 날만 세어 순서를 이어 감
START3=date(2026,10,21); DAYS3=(0,2,4); CYCLE3=["pick","chat","ohaeng","vs","chat","steps"]
def pick(d0):
    if d0>=START3:
        used={}
        d=START
        while d<START3:   # 예전 순서에서 형식마다 몇 번 나왔는지
            ty,_=pick_daily(d); used[ty]=used.get(ty,0)+1; d+=timedelta(days=1)
        n=sum(1 for i in range((d0-START3).days) if (START3+timedelta(days=i)).weekday() in DAYS3)   # d0 전까지 게시한 날 수
        L=len(CYCLE3); ty=CYCLE3[n%L]
        k=used.get(ty,0)+(n//L)*CYCLE3.count(ty)+CYCLE3[:n%L].count(ty)
        L2=TP.keep(M[ty],d0); return ty,L2[k%len(L2)]
    return pick_daily(d0)
def pick_daily(d0):
    if d0>=START2:   # 새 순서: 예전 순서에서 이미 나온 만큼 이어서 고름
        old=(START2-START).days; L=len(CYCLE); done={t:(old//L)*CYCLE.count(t)+CYCLE[:old%L].count(t) for t in set(CYCLE)}
        n=(d0-START2).days; L=len(CYCLE2); ty=CYCLE2[n%L]
        k=done.get(ty,0)+(n//L)*CYCLE2.count(ty)+CYCLE2[:n%L].count(ty)
        L2=TP.keep(M[ty],d0)   # 쉬는 주제(이별·재회)는 빼고
        return ty,L2[k%len(L2)]
    n=(d0-START).days; L=len(CYCLE); ty=CYCLE[n%L]; lst=TP.keep(M[ty],d0)
    k=(n//L)*CYCLE.count(ty)+CYCLE[:n%L].count(ty)   # 이 형식이 몇 번째로 나오는지
    return ty,lst[k%len(lst)]
def emoji(name,size): return Image.open(os.path.join(ROOT,"tools","data","emoji",name+".png")).convert("RGBA").resize((size,size),Image.LANCZOS)
def grad(w,h):
    line=Image.new("RGB",(w,1))
    for x in range(w): line.putpixel((x,0),tuple(int(G1[i]+(G2[i]-G1[i])*x/max(1,w-1)) for i in range(3)))
    return line.resize((w,h)).convert("RGBA")
def box(w,h,fill=WHITE,r=30,outline=None,width=3,gradient=False):
    im=Image.new("RGBA",(w,h),(0,0,0,0))
    if gradient:
        m=Image.new("L",(w,h),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w-1,h-1],radius=r,fill=255); g=grad(w,h); im.paste(g,(0,0),m)
    else: ImageDraw.Draw(im).rounded_rectangle([0,0,w-1,h-1],radius=r,fill=fill,outline=outline,width=width if outline else 0)
    return im
def gpill(s,font,px=46,py=24):
    t=txt(s,font,WHITE); im=box(t.width+px*2,t.height+py*2,r=(t.height+py*2)//2,gradient=True); im.alpha_composite(t,(px,py)); return im
def logo(size):
    a,b=txt("내팔",EB(size),INK),txt("내본",EB(size),ACC)
    im=Image.new("RGBA",(a.width+b.width-8,max(a.height,b.height)),(0,0,0,0)); im.alpha_composite(a,(0,0)); im.alpha_composite(b,(a.width-8,0)); return im
def wrap_lines(s,font,maxw):
    d=ImageDraw.Draw(Image.new("L",(1,1))); return BW.wrap(d,BW.nohan(s),font,maxw)
def textblock(s,font,maxw,fill=INK,lh=1.4,align="m"):
    lines=wrap_lines(s,font,maxw); ims=[txt(l,font,fill) for l in lines]
    w=max(i.width for i in ims); h=int(font.size*lh)*len(ims)
    im=Image.new("RGBA",(w,h+8),(0,0,0,0))
    for k,t in enumerate(ims): im.alpha_composite(t,((w-t.width)//2 if align=="m" else 0,k*int(font.size*lh)))
    return im
def title_im(s,size=76,maxw=840):
    return textblock(s,EB(size),maxw,INK,1.25)

# 위에 늘 떠 있는 브랜드 줄
def brand_bar():
    lg=logo(44); tag=txt("공감 사주",BD(30),ACC)
    w=lg.width+tag.width+90; im=box(w,82,TINT,41); im.alpha_composite(lg,(30,(82-lg.height)//2)); im.alpha_composite(tag,(lg.width+60,(82-tag.height)//2))
    return im

# 상자 하나: [그림] [이름표 / 글] 을 한 덩어리로 세로·가로 가운데 정렬 (글이 아래로 쳐져 보이지 않게)
def row_panel(label,text,em,bg,lc,outline=None,font=None,w=X1-X0):
    es=140; pad=54; gap=40; font=font or EB(58)
    tb=textblock(text,font,w-2*pad-es-gap,INK,1.3,align="l")
    pl=txt(label,EB(34),WHITE); ph=62; pw=pl.width+52
    ch=ph+20+tb.height; h=max(300,max(es,ch)+2*pad)
    p=box(w,h,bg,40,outline,4); d=ImageDraw.Draw(p)
    x=pad   # 그림은 늘 같은 자리(왼쪽), 글은 그 옆에 왼쪽 맞춤
    p.alpha_composite(emoji(em,es),(x,(h-es)//2))
    tx=x+es+gap; ty=(h-ch)//2
    d.rounded_rectangle([tx,ty,tx+pw,ty+ph],radius=ph//2,fill=lc); p.alpha_composite(pl,(tx+26,ty+(ph-pl.height)//2))
    p.alpha_composite(tb,(tx,ty+ph+20))
    return p

# ---------- 형식별 장면 ----------
def sc_steps(it):
    els=[El(title_im(it["title"]),CX,330,0.0,"pop")]; sfx=[("pop",0.0)]
    for i,ln in enumerate(it["lines"]):
        y=480+i*184; row=box(X1-X0,168,WHITE if i<4 else TINT,30,ACC if i==4 else LINE,4 if i==4 else 3)
        d=ImageDraw.Draw(row); unit=it.get("unit","단계"); lab=f"{i+1}{unit}" if unit=="단계" else f"{unit} {i+1}"
        d.rounded_rectangle([24,48,170,120],radius=36,fill=ACC if i==4 else TINT); d.text((97,84),lab,font=EB(34),fill=WHITE if i==4 else ACC,anchor="mm")
        tb=textblock(ln,EB(40),470,INK,1.3,align="l"); row.alpha_composite(tb,(196,(168-tb.height)//2+4))
        es=78+i*12; e=emoji(f"lv{i+1}",es); row.alpha_composite(e,(X1-X0-40-es,(168-es)//2))
        t0=1.0+i*1.7; els.append(El(row,X0,y+84,t0,"left",0.4,anchor="lm")); sfx.append(("pop" if i<4 else "tada",t0))
    els.append(El(gpill(it["end"],EB(48)),CX,1450,1.0+5*1.7,"pop")); sfx.append(("ding",1.0+5*1.7))
    return [(els,sfx,1.0+5*1.7+2.2)]
def sc_ohaeng(it):
    scenes=[]
    intro=[El(title_im(it["title"],92),CX,640,0.05,"pop"),El(txt("내 오행은 뭘까? 끝까지 보기",BD(46),SUB),CX,860,0.6,"up")]
    for k,(_,_,ic,col) in enumerate(EL):
        sq=box(140,140,col,32); sq.alpha_composite(emoji(ic,96),(22,22)); intro.append(El(sq,CX-2*165+k*165,1080,0.9+k*0.12,"pop",0.32))
    scenes.append((intro,[("pop",0.05)]+[("tick",0.9+k*0.12) for k in range(5)],2.6))
    for k,(kr,nm,ic,col) in enumerate(EL):
        top=title_im(it["title"],54)
        sq=box(320,320,col,60); sq.alpha_composite(emoji(ic,220),(50,50))
        lab=txt(f"{kr} · {nm} 기운",EB(64),col)
        tb=textblock(it["r"][k],EB(52),700,INK,1.35)
        bub=box(max(560,tb.width+90),tb.height+90,WHITE,40,LINE,4); bub.alpha_composite(tb,((bub.width-tb.width)//2,48))
        els=[El(top,CX,300,-1,"up"),El(sq,CX,620,0.05,"pop",0.45),El(lab,CX,880,0.3,"up"),El(bub,CX,1100,0.6,"pop",0.4)]
        scenes.append((els,[("whoosh",0.0),("pop",0.6)],2.7))
    return scenes
def sc_vs(it):
    scenes=[]
    for k,(a,b) in enumerate(it["pairs"]):
        top=title_im(it["title"],62)
        pa,pb=row_panel("상상",a,"hope",TINT,ACC),row_panel("현실",b,"real",SURF,INK)
        ya=900-(pa.height+40+pb.height)//2+pa.height//2; yb=ya+pa.height//2+40+pb.height//2   # 두 상자를 화면 가운데 쪽에 모아서
        els=[El(top,CX,380,-1,"up"),El(pa,CX,ya,0.05,"up"),El(pb,CX,yb,1.25,"pop",0.4)]
        scenes.append((els,[("whoosh",0.0),("pop",1.25)],3.6))
    return scenes
def sc_chat(it):
    em,name=it["who"]["L"]
    els=[El(title_im(it["title"],64),CX,300,0.0,"pop")]; sfx=[("pop",0.0)]
    y=430; t0=0.8; gap=26; f=BD(46)
    plan=[]
    for side,msg in it["msgs"]:
        tb=textblock(msg,f,560,WHITE if side=="R" else INK,1.3,align="l")
        bw,bh=tb.width+64,tb.height+40; plan.append((side,tb,bw,bh))
    total=sum(p[3]+gap for p in plan)+60
    sc=min(1,(1420-430)/total)
    for side,tb,bw,bh in plan:
        if sc<1: tb=tb.resize((int(tb.width*sc),int(tb.height*sc))); bw,bh=int(bw*sc),int(bh*sc)
        if side=="R":
            b=box(bw,bh,r=min(36,bh//2),gradient=True); b.alpha_composite(tb,((bw-tb.width)//2,(bh-tb.height)//2+3))
            els.append(El(b,X1-bw/2,y+bh/2,t0,"pop",0.32))
        else:
            b=box(bw,bh,WHITE,min(36,bh//2),LINE,3); b.alpha_composite(tb,((bw-tb.width)//2,(bh-tb.height)//2+3))
            av=emoji(em,int(76*sc)); row=Image.new("RGBA",(av.width+16+bw,max(av.height,bh)),(0,0,0,0)); row.alpha_composite(av,(0,0)); row.alpha_composite(b,(av.width+16,0))
            els.append(El(row,X0,y+row.height/2,t0,"pop",0.32,anchor="lm")); bh=row.height
        sfx.append(("tick",t0)); y+=bh+int(gap*sc); t0+=1.3
    return [(els,sfx,t0+1.3)]
def sc_pick(it):
    """「너라면?」 둘 중 하나 고르기 → 1 고른 너 / 2 고른 너 (반말)"""
    ca=row_panel("1번",it["a"],it["ea"],TINT,ACC,ACC,EB(60)); cb=row_panel("2번",it["b"],it["eb"],SURF,INK,INK,EB(60))
    ya=880-(ca.height+40+cb.height)//2+ca.height//2; yb=ya+ca.height//2+40+cb.height//2
    q=[El(title_im(it["title"],80),CX,420,0.0,"pop"),
       El(ca,CX,ya,0.7,"left",0.4),
       El(cb,CX,yb,1.2,"left",0.4),
       El(gpill("골랐어? 3초 안에!",EB(46)),CX,yb+cb.height//2+110,2.0,"pop")]
    scenes=[(q,[("pop",0.0),("tick",0.7),("tick",1.2),("ding",2.0)],4.4)]
    for n,ans,em,lc,bg in [(1,it["ra"],it["ea"],ACC,TINT),(2,it["rb"],it["eb"],INK,SURF)]:
        lab=txt(f"{n}번 고른 너",EB(72),lc)
        tb=textblock(ans,EB(54),760,INK,1.4); bub=box(860,tb.height+110,bg,44); bub.alpha_composite(tb,((860-tb.width)//2,58))
        els=[El(title_im(it["title"],54),CX,300,-1,"up"),El(emoji(em,220),CX,620,0.05,"pop",0.45),El(lab,CX,840,0.3,"up"),El(bub,CX,1040+tb.height//2,0.6,"pop",0.4)]
        scenes.append((els,[("whoosh",0.0),("pop",0.6)],3.8))
    return scenes
def sc_outro(ty,it):
    line={"steps":it.get("end",""),"ohaeng":"내 오행이 뭔지 모르면?","vs":"공감되면 친구 태그!","chat":"이런 친구 꼭 있죠?","pick":"너는 1이야, 2야? 댓글로!"}[ty]
    cta={"ohaeng":"프로필 링크에서 1초 확인","pick":"내 기운은 프로필 링크에서"}.get(ty,"프로필 링크에서 무료로 내 사주 보기")
    els=[El(txt(line,EB(56),INK),CX,520,0.05,"up"),El(logo(150),CX,760,0.35,"pop",0.5),El(txt("내 팔자 내가 본다",BD(52),SUB),CX,920,0.7,"up"),
         El(gpill(cta,EB(50)),CX,1100,1.0,"pop"),El(txt("@naepalnaebon_official",EB(42),ACC),CX,1240,1.3,"up")]
    return (els,[("whoosh",0.0),("ding",0.35)],3.4)

def build(d0):
    ty,it=pick(d0)
    scenes={"steps":sc_steps,"ohaeng":sc_ohaeng,"vs":sc_vs,"chat":sc_chat,"pick":sc_pick}[ty](it)+[sc_outro(ty,it)]
    total=sum(s[2] for s in scenes); starts=[]; acc=0; events=[]
    build.cover_ms=int((scenes[0][2]-0.5)*1000)   # 릴스 표지: 첫 장면이 다 나타난 때
    for els,sfx,dur in scenes: starts.append(acc); events+=[(k,acc+t) for k,t in sfx]; acc+=dur
    os.makedirs(os.path.join(ROOT,"share","reels"),exist_ok=True)
    out=os.path.join(ROOT,"share","reels",f"meme_{d0.isoformat()}.mp4"); wav=out[:-4]+".wav"
    R.synth(wav,total,events)
    bgc=SURF if ty=="chat" else WHITE
    bg=Image.new("RGBA",(W,H),bgc+(255,)); bar=brand_bar(); bg.alpha_composite(bar,(int(CX-bar.width/2),150))
    dry=os.environ.get("DRY")=="1"
    p=subprocess.Popen(["ffmpeg","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-i",wav,
        "-c:v","libx264","-preset","veryfast","-crf","22","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",out],
        stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    snap=[int((s+d-0.5)*FPS) for s,(_,_,d) in zip(starts,scenes)]; thumbs=[]
    for fi in range(int(total*FPS)):
        t=fi/FPS; si=max(i for i,s in enumerate(starts) if s<=t); els,_,dur=scenes[si]; lt=t-starts[si]
        fade=1 if lt<dur-0.25 else max(0,(dur-lt)/0.25)
        fr=bg.copy()
        for e in els:
            keep=e.t0<0 and si+1<len(scenes) and any(x.t0<0 for x in scenes[si+1][0])
            R.draw_el(fr,e,lt,1 if keep else fade)
        rgb=fr.convert("RGB"); p.stdin.write(rgb.tobytes())
        if dry and fi in snap: thumbs.append(rgb.resize((270,480)))
    p.stdin.close(); p.wait(); os.remove(wav)
    if p.returncode: raise SystemExit("ffmpeg 실패")
    for k,im in enumerate(thumbs): im.save(out[:-4]+f"_t{k}.jpg",quality=85)
    ask={"steps":"💬 나는 몇 단계? 댓글로 알려 주세요" if not it.get("unit") else "💬 몇 개나 해당돼요? 댓글로 알려 주세요","ohaeng":"💬 내 오행은? 댓글로 알려 주세요 (모르면 프로필 링크에서 1초 확인)","vs":"💬 공감되면 친구 태그!","chat":"💬 이런 친구 태그하기","pick":"💬 너는 1이야, 2야? 댓글로 남겨 줘\n👇 같이 해 볼 친구 태그해 봐"}[ty]
    cta="🔮 내 타고난 기운이 궁금하면 프로필 링크에서 무료로" if ty=="pick" else "🔮 생년월일만 넣으면 내 사주·궁합·오늘의 운세가 무료! 프로필 링크에서"
    tags="#밸런스게임 #너라면 #심리테스트 #공감 #사주 #내팔내본" if ty=="pick" else "#사주 #사주밈 #운세 #오행 #공감 #내팔내본"
    caption=f"""{caption_head(d0)}

{ask}
{cta}

내 팔자 내가 본다, 내팔내본
{tags}"""
    io.open(out[:-4]+".json","w",encoding="utf-8",newline="\n").write(json.dumps({"video":out,"caption":caption},ensure_ascii=False))
    print(out,ty,f"{total:.1f}초")
    return out,caption
def caption_head(d0):
    ty,it=pick(d0); ic={"steps":"👀" if it.get("unit") else "🧠","ohaeng":"🌳🔥⛰️💎💧","vs":"😂","chat":"💬","pick":"🤔"}[ty]
    return f"{it['title']} {ic}"

if __name__=="__main__":
    d0=date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else (datetime.utcnow()+timedelta(hours=9)).date()
    build(d0)
