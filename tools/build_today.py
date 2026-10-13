# -*- coding: utf-8 -*-
"""
오늘의 띠별 운세 생성기 (매일 GitHub Actions가 한국 시간 00시 직후 실행 → 커밋 → Vercel 자동 배포)
  python tools/build_today.py            # 오늘(한국 시간)
  python tools/build_today.py 2026-10-09 # 특정 날짜
만드는 것
  today/index.html            오늘의 운세 (검색용 고정 주소)
  today/YYYY-MM-DD.html       날짜별 보관 페이지
  today/insta.jpg             인스타 게시물용 1080×1350
  today/insta-story.jpg       인스타 스토리용 1080×1920
  sitemap.xml                 today 주소 추가·날짜 갱신
  rss.xml                     최근 30일 오늘의 운세 + 대표 페이지 (tools/build_rss.py)
문장 원본: tools/data/today_texts.json
점수 규칙: 띠(년지)와 오늘 일진 지지의 관계(육합·삼합·충·원진·형) + 오늘 천간 오행과 띠 오행의 관계
"""
import io, os, sys, json, re, hashlib, html
from datetime import datetime, timedelta, date
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_pages as B
ROOT=B.ROOT; os.chdir(ROOT)
T=json.load(io.open(os.path.join(B.DATA,"today_texts.json"),encoding="utf-8"))
esc=B.esc
STEMS,BR,STEM_KR,BR_KR,STEM_EL,BR_EL,ANIMALS,SLUG,ICON,ELS=B.STEMS,B.BR,B.STEM_KR,B.BR_KR,B.STEM_EL,B.BR_EL,B.ANIMALS,B.SLUG,B.ICON,B.ELS
WEEK="월화수목금토일"
EL_HANJA={"목":"木","화":"火","토":"土","금":"金","수":"水"}
EL_DESC={"목":"새싹처럼 뻗어 나가는 나무","화":"밝고 뜨거운 불","토":"모든 것을 받쳐 주는 흙","금":"단단하고 맺고 끊는 쇠","수":"유연하게 스며드는 물"}

# ---------- 날짜 → 일진 ----------
def day_pillar(d):
    # 2000-01-01은 戊午일(60갑자 54번째). 엔진(js/engine.js)과 같은 결과인지 tests 기준일로 확인함
    i=(54+(d-date(2000,1,1)).days)%60
    return i%10, i%12
def seed(*k):
    return int(hashlib.md5("|".join(map(str,k)).encode()).hexdigest(),16)
def pick(lst,*k): return lst[seed(*k)%len(lst)]

WONJIN=[{0,7},{1,6},{2,9},{3,8},{4,11},{5,10}]
HYUNG=[{2,5},{5,8},{2,8},{1,10},{10,7},{1,7},{0,3}]
def relation(b,t):
    if B.chung(b,t): return "chung"
    if B.hap(b,t): return "yukhap"
    if B.samhap(b,t): return "samhap"
    if {b,t} in WONJIN: return "wonjin"
    if {b,t} in HYUNG: return "hyung"
    if b==t: return "same"
    return "plain"
def el_rel(me,other):
    d=(ELS.index(other)-ELS.index(me))%5
    return ["same","i_gen","i_ctrl","ctrl_me","gen_me"][d]
def ten_god(me,o):
    d=(ELS.index(STEM_EL[o])-ELS.index(STEM_EL[me]))%5; same=(me%2)==(o%2)
    return [("비견","겁재"),("식신","상관"),("편재","정재"),("편관","정관"),("편인","정인")][d][0 if same else 1]
clamp=lambda v:max(1,min(5,int(round(v))))
half=lambda v:max(1.0,min(5.0,round(v*2)/2))   # 0.5점 단위 (1, 1.5 … 5)
def star_text(n):   # 캡션용: ★ 한 개, ☆ 반 개(빈 칸은 안 씀) + 점수 숫자 항상 표기. 예: 4.5 → ★★★★☆ 4.5
    return "★"*int(n)+("☆" if n%1 else "")+f" {n:.1f}"
REL_SC={"yukhap":1.5,"samhap":1,"same":0.3,"plain":0,"hyung":-0.5,"wonjin":-0.8,"chung":-1.3}

def fortune(d,b):
    ts,tb=day_pillar(d)
    rel=relation(b,tb); er=el_rel(BR_EL[b],STEM_EL[ts])
    base=3+REL_SC[rel]+{"gen_me":0.5,"same":0.2,"i_gen":0.2,"i_ctrl":0.4,"ctrl_me":-0.4}[er]
    jit=lambda k:((seed(d,b,k)%3)-1)*0.5      # 날마다 조금씩 흔들기 (-0.5, 0, +0.5)
    love=half(base+(0.6 if er=="i_gen" or rel=="yukhap" else 0)+(-0.5 if rel=="wonjin" else 0)+jit("l"))
    money=half(base+(0.8 if er=="i_ctrl" else 0)+(-0.4 if er=="same" else 0)+jit("m"))
    health=half(base+(-0.6 if rel in("chung","hyung") or er=="ctrl_me" else 0.2)+jit("h"))
    # 총운은 기본 흐름과 세 항목의 평균 — 세 항목 중 가장 낮은 값과 가장 높은 값 사이로 맞춤(어긋나 보이지 않게)
    subs=(love,money,health)
    total=max(min(subs),min(max(subs),half((base+sum(subs))/4)))
    lv=lambda v:"hi" if v>=4 else "lo" if v<=2 else "mid"
    lucky_el=pick([B.GEN[BR_EL[b]],BR_EL[b],ELS[(ELS.index(BR_EL[b])+1)%5]],d,b,"luck")
    color,num,direc=B.LUCK[lucky_el]
    years=[y for y in range(1948,2011) if (y-4)%12==b]
    ylines=[(y,pick(T["year"][ten_god((y-4)%10,ts)],d,y)) for y in years]
    return dict(rel=rel,er=er,total=total,love=love,money=money,health=health,
        text=pick(T["rel"][rel],d,b,"r")+" "+pick(T["el"][er],d,b,"e"),
        short=pick(T["short"][rel],d,b,"s"),
        love_t=pick(T["love"][lv(love)],d,b,"lt"),money_t=pick(T["money"][lv(money)],d,b,"mt"),health_t=pick(T["health"][lv(health)],d,b,"ht"),
        color=color.split("·")[0],num=num.split(",")[seed(d,b,"n")%2].strip(),dir=direc,years=ylines)

# ---------- 웹 페이지 ----------
def stars(n): return f'<span class="dots{" hi" if n>=4 else ""}" aria-label="{n:g}점">'+"".join(f'<i class="{"on" if i<=n else "half" if i-0.5==n else ""}"></i>' for i in range(1,6))+"</span>"
def kdate(d): return f"{d.year}년 {d.month}월 {d.day}일 {WEEK[d.weekday()]}요일"
def build_page(d,F,path,recent):
    ts,tb=day_pillar(d)
    gz=f"{STEM_KR[ts]}{BR_KR[tb]}"; gzh=f"{STEMS[ts]}{BR[tb]}"
    best=[ANIMALS[b] for b in range(12) if F[b]["total"]==max(f["total"] for f in F)]
    care=[ANIMALS[b] for b in range(12) if F[b]["rel"]=="chung"]
    cards="".join(f'''<section class="seo-sec today-card" id="{SLUG[b]}">
  <h2>{ICON[b]} {ANIMALS[b]}띠 <span class="small">총운</span> {stars(f["total"])}</h2>
  <p>{esc(f["text"])}</p>
  <dl class="kv"><dt>연애 {stars(f["love"])}</dt><dd>{esc(f["love_t"])}</dd><dt>금전 {stars(f["money"])}</dt><dd>{esc(f["money_t"])}</dd><dt>건강 {stars(f["health"])}</dt><dd>{esc(f["health_t"])}</dd>
  <dt>행운</dt><dd>색 {f["color"]} · 숫자 {f["num"]} · 방향 {f["dir"]}</dd></dl>
  <ul class="today-years">{"".join(f"<li><b>{str(y)[2:]}년생</b> {esc(t)}</li>" for y,t in f["years"])}</ul>
  <p class="small"><a href="../{B.DDI_Y}/{SLUG[b]}.html">{B.DDI_Y}년 {ANIMALS[b]}띠 신년운세 보기 →</a></p>
</section>''' for b,f in enumerate(F))
    jump="".join(f'<a href="#{SLUG[b]}">{ICON[b]} {ANIMALS[b]}띠</a>' for b in range(12))
    rec="".join(f'<a href="{x.isoformat()}.html">{x.month}월 {x.day}일</a>' for x in recent)
    title=f"오늘의 운세 {d.month}월 {d.day}일 {WEEK[d.weekday()]}요일 띠별 무료 운세 | 내팔내본"
    desc=f"{kdate(d)} {gz}일 오늘의 운세. 쥐띠부터 돼지띠까지 12띠와 년생별 총운·연애·금전·건강, 행운의 색과 숫자를 무료로 확인하세요."
    body=f'''<p class="crumb"><a href="../">홈</a> › 오늘의 운세</p>
<p class="seo-kicker">매일 새로 쓰는 무료 운세</p>
<h1>오늘의 운세<br><span class="acc">{d.month}월 {d.day}일 {WEEK[d.weekday()]}요일</span></h1>
<p class="seo-lead">오늘은 <b>{gz}({gzh})일</b>이에요. {EL_DESC[STEM_EL[ts]]}({EL_HANJA[STEM_EL[ts]]}) 기운 위에 {ANIMALS[tb]}의 기운이 깔린 날이에요.
오늘 가장 운이 좋은 띠는 <b>{", ".join(best)}띠</b>{f", 조심할 띠는 <b>{', '.join(care)}띠</b>예요" if care else "예요"}.</p>
<div class="seo-links">{jump}</div>
{cards}
{B.luck_html([(STEM_EL[ts],"오늘의 행운템")],kicker=f"오늘은 {B.LUCK_SHOP[STEM_EL[ts]][0]} 기운의 날",seed=d.isoformat())}
<div class="seo-cta">
  <p><b>띠별 운세는 태어난 해 하나로만 본 운세예요.</b> 생년월일시를 넣으면 내 사주 여덟 글자와 오늘 일진을 맞춘 <b>'오늘의 내 운세'</b>와 월별 운세까지 무료로 볼 수 있어요. 결과 화면을 즐겨찾기해 두면 매일 그날의 내 운세로 바뀌어요.</p>
  <a class="seo-btn" href="../?utm_source=today">오늘의 내 운세 보기 →</a><a class="seo-btn line" href="../gunghap.html?utm_source=today">무료 궁합 보기</a>
</div>
<section class="seo-sec"><h2>지난 운세</h2><div class="seo-links">{rec}</div>
<p class="small">띠와 그날의 일진(日辰)이 만나는 관계(합·충 등)와 오행의 흐름으로 매일 계산해요. 재미로 참고해 주세요.</p></section>'''
    B.write(path,B.page(path,title,desc,body))

# ---------- 인스타 이미지 ----------
def build_images(d,F):
    from PIL import Image, ImageDraw, ImageFont
    FD=os.path.join(ROOT,"tools","fonts")
    EB=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-ExtraBold.ttf"),s)
    BD=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Bold.ttf"),s)
    RG=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Regular.ttf"),s)
    ICD=os.path.join(ROOT,"tools","data","icons")
    ts,tb=day_pillar(d)
    ACC=(214,48,75); INK=(28,36,56); SUB=(110,100,108)
    def star(dr,cx,cy,r,fill,img=None,halfv=False):
        import math
        pts=[]
        for k in range(10):
            a=-math.pi/2+k*math.pi/5; rr=r if k%2==0 else r*0.45
            pts.append((cx+rr*math.cos(a),cy+rr*math.sin(a)))
        if not halfv: dr.polygon(pts,fill=fill); return
        dr.polygon(pts,fill=(232,214,218))   # 반 별: 회색 별 위에 왼쪽 반만 색칠
        lay=Image.new("L",img.size,0); ImageDraw.Draw(lay).polygon(pts,fill=255)
        ImageDraw.Draw(lay).rectangle([cx,0,img.size[0],img.size[1]],fill=0)
        img.paste(ACC,(0,0),lay)
    def make(W,H,top,headH,rowH,fs):
        img=Image.new("RGB",(W,H),(255,248,247)); dr=ImageDraw.Draw(img)
        for y in range(headH):      # 빨간 그라데이션 머리
            t=y/headH; dr.line([(0,y),(W,y)],fill=(int(229*(1-t)+194*t),int(72*(1-t)+24*t),int(77*(1-t)+91*t)))
        dr.text((W/2,top+40),f"내팔내본 · {d.month}월 {d.day}일 {WEEK[d.weekday()]}요일 · {STEM_KR[ts]}{BR_KR[tb]}일",font=BD(38),fill=(255,226,230),anchor="mm")
        dr.text((W/2,top+125),"오늘의 띠별 운세",font=EB(96),fill="white",anchor="mm")
        y0=headH+(H-headH-110-rowH*12)//2
        for b,f in enumerate(F):
            y=y0+b*rowH; cy=y+rowH//2
            if b%2==0: dr.rounded_rectangle([40,y+4,W-40,y+rowH-4],radius=22,fill=(253,236,238))
            ic=Image.open(os.path.join(ICD,SLUG[b]+".png")).convert("RGBA").resize((int(rowH*0.66),)*2)
            img.paste(ic,(66,cy-ic.height//2),ic)
            dr.text((66+ic.width+18,cy),f"{ANIMALS[b]}띠",font=EB(fs),fill=INK,anchor="lm")
            sx=66+ic.width+18+int(fs*4.25)   # '원숭이띠'까지 들어가는 고정 칸
            for k in range(5): star(dr,sx+k*int(fs*0.95),cy,fs*0.42,ACC if k+1<=f["total"] else (232,214,218),img,k+0.5==f["total"])
            dr.text((sx+int(fs*4.85),cy),f["short"],font=RG(int(fs*0.86)),fill=(60,64,78),anchor="lm")
        dr.rectangle([0,H-110,W,H],fill=ACC)
        dr.text((W/2,H-55),"띠·년생별 운세는 내팔내본 → naepalnaebon.vercel.app/today",font=BD(34),fill="white",anchor="mm")
        return img
    os.makedirs("today",exist_ok=True)
    make(1080,1350,10,230,82,40).save("today/insta.jpg",quality=88,optimize=True)
    st=make(1080,1920,150,400,104,44)
    st.save("today/insta-story.jpg",quality=88,optimize=True)
    # 넘겨 보기 2~5장: 년생별 한 줄 운세 (한 장에 띠 3개)
    for k in range(4):
        W2,H2=1080,1350; img=Image.new("RGB",(W2,H2),(255,248,247)); dr=ImageDraw.Draw(img)
        dr.rectangle([0,0,W2,136],fill=(253,232,235))
        dr.text((60,68),f"{d.month}월 {d.day}일 년생별 운세",font=EB(52),fill=INK,anchor="lm")
        dr.text((W2-60,68),f"{k+2} / 5",font=BD(32),fill=ACC,anchor="rm")
        y=164   # 위 머리·상자 사이·아래 빨간 띠 여백을 모두 같게(약 28)
        for b in range(k*3,k*3+3):
            f=F[b]; ic=Image.open(os.path.join(ICD,SLUG[b]+".png")).convert("RGBA").resize((70,70))
            dr.rounded_rectangle([40,y,W2-40,y+336],radius=28,fill="white",outline=(242,222,226),width=3)
            img.paste(ic,(70,y+18),ic)
            dr.text((160,y+53),f"{ANIMALS[b]}띠",font=EB(46),fill=INK,anchor="lm")
            nx=160+dr.textlength(f"{ANIMALS[b]}띠",font=EB(46))+24
            for s_ in range(5): star(dr,nx+s_*40,y+53,17,ACC if s_+1<=f["total"] else (232,214,218),img,s_+0.5==f["total"])
            yy=y+98
            for yr,t in f["years"][:6]:
                dr.text((70,yy),f"{str(yr)[2:]}년생",font=EB(29),fill=ACC)
                txt=t; fnt=RG(29)
                while dr.textlength(txt,font=fnt)>W2-260 and len(txt)>5: txt=txt[:-2]+"…"
                dr.text((195,yy),txt,font=fnt,fill=(55,60,75)); yy+=36
            y+=363
        dr.rectangle([0,H2-96,W2,H2],fill=ACC)
        dr.text((W2/2,H2-48),"내 사주로 보는 오늘의 내 운세 → naepalnaebon.vercel.app",font=BD(32),fill="white",anchor="mm")
        img.save(f"today/insta_{k+2}.jpg",quality=88,optimize=True)

# ---------- 사이트맵 ----------
KEEP_DAYS=30   # 날짜별 보관 페이지는 최근 30일만 검색에 노출 (비슷한 페이지가 쌓여 '얇은 콘텐츠'로 보이지 않게)
def update_sitemap(d):
    p="sitemap.xml"; s=io.open(p,encoding="utf-8").read()
    s=re.sub(r"<url><loc>[^<]*/today/</loc>.*?</url>","",s)
    def old(m):
        try: return "" if (d-date.fromisoformat(m.group(1))).days>KEEP_DAYS else m.group(0)
        except ValueError: return m.group(0)
    s=re.sub(r"<url><loc>[^<]*/today/(\d{4}-\d{2}-\d{2})\.html</loc>.*?</url>",old,s)
    add=f"<url><loc>{B.SITE}/today/</loc><lastmod>{d.isoformat()}</lastmod><priority>0.9</priority></url>"
    arch=f"{B.SITE}/today/{d.isoformat()}.html"
    if arch not in s: add+=f"<url><loc>{arch}</loc><lastmod>{d.isoformat()}</lastmod><priority>0.4</priority></url>"
    s=s.replace("</urlset>",add+"</urlset>")
    io.open(p,"w",encoding="utf-8",newline="\n").write(s)
    B.tidy_sitemap(p)

if __name__=="__main__":
    d=date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else (datetime.utcnow()+timedelta(hours=9)).date()
    F=[fortune(d,b) for b in range(12)]
    # 같은 날 같은 관계의 띠끼리 문장이 겹치지 않게 차례로 나눠 줌
    cnt={}
    for b,f in enumerate(F):
        k=cnt.get(f["rel"],0); cnt[f["rel"]]=k+1
        r0=seed(d,f["rel"]); L=T["short"][f["rel"]]; R=T["rel"][f["rel"]]
        f["short"]=L[(r0+k)%len(L)]
        f["text"]=R[(r0+k)%len(R)]+" "+pick(T["el"][f["er"]],d,b,"e")
    recent=[d-timedelta(days=k) for k in range(0,8) if os.path.exists(f"today/{(d-timedelta(days=k)).isoformat()}.html") or k==0]
    build_page(d,F,f"today/{d.isoformat()}.html",recent)
    build_page(d,F,"today/",recent)
    build_images(d,F)
    update_sitemap(d)
    # 30일 지난 보관 페이지는 검색에서 빼기(링크는 그대로 열림)
    for f in os.listdir("today"):
        m=re.match(r"(\d{4}-\d{2}-\d{2})\.html$",f)
        if m and (d-date.fromisoformat(m.group(1))).days>KEEP_DAYS:
            fp=os.path.join("today",f); t=io.open(fp,encoding="utf-8").read()
            if 'name="robots"' not in t:
                t=t.replace("<head>",'<head>\n<meta name="robots" content="noindex, follow">',1)
                io.open(fp,"w",encoding="utf-8",newline="\n").write(t)
    import emph_pages; emph_pages.run()   # 문단 강조(요점 굵게·할 일 형광펜)
    import build_rss; build_rss.run(d)    # rss.xml 갱신(네이버·구글에 새 글 알림)
    print("오늘의 운세", d.isoformat(), "".join(f"{ANIMALS[b]}{F[b]['total']} " for b in range(12)))
