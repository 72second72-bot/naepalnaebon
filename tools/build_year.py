# -*- coding: utf-8 -*-
"""
띠별 신년운세 페이지 생성기 (연도별)
  python tools/build_year.py 2028   # 2028년 페이지를 만들고 사이트의 '띠별 운세'를 2028년으로 바꿈
  python tools/build_year.py        # 오늘(한국 시간)이 10월 이후면 내년, 아니면 올해
매년 10월 1일 GitHub Actions(.github/workflows/newyear.yml)가 다음 해 것을 자동으로 만든다.
문장: tools/data/ddi{연도}.json(직접 쓴 글)이 있으면 그것을, 없으면 tools/data/newyear_texts.json 규칙으로 조합
      (그해 띠와 내 띠의 관계 + 그해 천간 오행이 내 띠에 주는 기운 + 띠 성향)
만드는 것: {연도}/index.html + 12띠 페이지, og-{연도}.png(없을 때만), tools/data/site.json의 연도 목록·현재 연도,
           고정 HTML(index·gunghap·guide·privacy·manage)의 '띠별 운세' 링크와 첫 화면 배너
"""
import io, os, sys, json, re
from datetime import datetime, timedelta
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_pages as B
ROOT=B.ROOT
esc=B.esc
STEMS,BR,STEM_KR,BR_KR,STEM_EL,BR_EL,ANIMALS,SLUG,ICON,ELS=B.STEMS,B.BR,B.STEM_KR,B.BR_KR,B.STEM_EL,B.BR_EL,B.ANIMALS,B.SLUG,B.ICON,B.ELS
NAME_ANIMAL=["쥐","소","호랑이","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]
WONJIN=[{0,7},{1,6},{2,9},{3,8},{4,11},{5,10}]
HYUNG=[{2,5},{5,8},{2,8},{1,10},{10,7},{1,7},{0,3}]
SITE_JSON=os.path.join(B.DATA,"site.json")

def J(word,a,b):   # 받침 있으면 a, 없으면 b (괄호 앞 단어 기준)
    w=re.sub(r"\([^)]*\)$","",word).strip(); c=ord(w[-1])-0xAC00 if w else -1
    return a if 0<=c<=11171 and c%28 else b
def site():
    if os.path.exists(SITE_JSON): return json.load(io.open(SITE_JSON,encoding="utf-8"))
    return {"ddi_years":[2027],"ddi_current":2027}
def save_site(s): io.open(SITE_JSON,"w",encoding="utf-8",newline="\n").write(json.dumps(s,ensure_ascii=False,indent=1))

def relation(b,yb):
    if b==yb: return "same"
    if B.chung(b,yb): return "chung"
    if B.hap(b,yb): return "yukhap"
    if B.samhap(b,yb): return "samhap"
    if {b,yb} in WONJIN: return "wonjin"
    if {b,yb} in HYUNG: return "hyung"
    return "plain"
def el_rel(me,other):   # other 기운이 me에게 어떤 기운인지
    return ["same","i_gen","i_ctrl","ctrl_me","gen_me"][(ELS.index(other)-ELS.index(me))%5]
def year_info(Y):
    ys,yb=(Y-4)%10,(Y-4)%12
    T=json.load(io.open(os.path.join(B.DATA,"newyear_texts.json"),encoding="utf-8"))
    nick=f'{T["color"][STEM_EL[ys]]} {NAME_ANIMAL[yb]}의 해'
    return dict(ys=ys,yb=yb,kr=f"{STEM_KR[ys]}{BR_KR[yb]}년",hj=f"{STEMS[ys]}{BR[yb]}年",nick=nick,T=T,
                lead=f'{Y}년은 {T["stem_desc"][ys]}{J(T["stem_desc"][ys],"과","와")} {T["branch_desc"][yb]}{J(T["branch_desc"][yb],"이","가")} 만나는 <b>{nick}</b>예요.')

def auto_texts(Y):
    """규칙으로 12띠 문장 만들기 (직접 쓴 글이 없는 해)"""
    I=year_info(Y); T=I["T"]; traits=B.load("ddi_traits.json") or {}
    out={}
    for b,a in enumerate(ANIMALS):
        r=relation(b,I["yb"]); R=T["rel"][r]; E=T["el"][el_rel(BR_EL[b],STEM_EL[I["ys"]])]
        tr=(traits.get(a,{}).get("trait","").split(". ")[0].rstrip(".")+".") if traits.get(a) else ""
        out[a]=dict(one=R["one"][(b+Y)%2], tag=R["tag"],
            total=f'{R["total"]} {E["total"]}'+(f" 원래 {a}띠는 {tr} 올해는 이 장점을 살리면 운이 더 커져요." if tr else ""),
            love=f'{R["love"]} {E["love"]}', money=f'{R["money"]} {E["money"]}',
            health=f'{E["health"]} {R["health"]}', advice=R["advice"])
    return out

def build_year(Y,URLS):
    I=year_info(Y); T=I["T"]; ys,yb=I["ys"],I["yb"]
    d=B.load(f"ddi{Y}.json") or auto_texts(Y)
    og=f"og-{Y}.png" if os.path.exists(os.path.join(ROOT,f"og-{Y}.png")) else "og.png"
    tagdef={k:v["tag"] for k,v in T["rel"].items()}
    # 그해 월(절기 기준): 寅월=2월 … 子월=12월, 丑월=다음 해 1월
    MONTHS=[(2+i if 2+i<=12 else 1,(2+i)%12) for i in range(12)]
    mname=lambda m: f"{Y+1}년 1월" if m==1 else f"{m}월"
    cards=[]
    for b in range(12):
        a=ANIMALS[b]; t=d[a]; slug=SLUG[b]
        years=[y for y in range(Y-91,Y-3) if (y-4)%12==b]
        yrows="".join(f'<tr><th>{y%100:02d}년생 <span class="small">({y})</span></th><td><span class="hanja">{STEMS[(y-4)%10]}{BR[b]}</span> {STEM_KR[(y-4)%10]}{BR_KR[b]}생</td><td>{T["by"][el_rel(STEM_EL[(y-4)%10],STEM_EL[ys])]}</td></tr>' for y in years)
        good=[mname(m) for m,br in MONTHS if B.hap(br,b) or B.samhap(br,b)]
        bad=[mname(m) for m,br in MONTHS if B.chung(br,b)]
        le=B.GEN[BR_EL[b]]; col,num,dirn=B.LUCK[le]
        tag=t.get("tag") or tagdef[relation(b,yb)]
        body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">{Y} 띠별 운세</a> › {a}띠</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · {I["nick"]}</p>
<h1>{ICON[b]} {Y}년 {a}띠 운세</h1>
<p class="seo-lead"><b>{esc(t["one"])}</b></p>
<p class="seo-badge">{tag}</p>
<section class="seo-sec"><h2>총운</h2><p>{esc(t["total"])}</p></section>
<div class="seo-grid">
 <section class="seo-sec"><h2>연애·인간관계</h2><p>{esc(t["love"])}</p></section>
 <section class="seo-sec"><h2>일·재물</h2><p>{esc(t["money"])}</p></section>
 <section class="seo-sec"><h2>건강</h2><p>{esc(t["health"])}</p></section>
 <section class="seo-sec"><h2>한 해를 위한 조언</h2><p>{esc(t["advice"])}</p></section>
</div>
<section class="seo-sec"><h2>{Y}년 좋은 달 · 조심할 달</h2>
 <p><b class="acc">좋은 달</b> {", ".join(good) or "특별히 두드러지는 달은 없어요. 고르게 무난해요."} <span class="small">({a}띠와 합을 이루는 달)</span></p>
 <p><b>조심할 달</b> {", ".join(bad) or "없어요"} <span class="small">({a}띠와 부딪히는 달. 큰 결정은 한 번 더 살펴보세요)</span></p>
 <p class="small">사주의 한 달은 절기 기준이라 매달 4~8일경에 바뀌어요. {Y}년 운은 입춘(2월 4일경)부터 {Y+1}년 입춘 전까지예요.</p></section>
<section class="seo-sec"><h2>행운의 색 · 숫자 · 방향</h2>
 <p>{col} / {num} / {dirn} <span class="small">({a}띠의 기운을 살려 주는 {le}({"木火土金水"[ELS.index(le)]}) 기운 기준)</span></p></section>
<section class="seo-sec"><h2>태어난 해별 한 줄 운세</h2>
 <div class="seo-table"><table>{yrows}</table></div>
 <p class="small">같은 {a}띠라도 태어난 해의 천간에 따라 {Y}년 기운을 받는 방식이 달라요.</p></section>
{B.cta(f"{Y}-"+slug)}
<section class="seo-sec"><h2>다른 띠 운세</h2><p class="seo-links">{" ".join(f'<a href="{SLUG[i]}.html">{ICON[i]} {ANIMALS[i]}띠</a>' for i in range(12) if i!=b)}</p></section>'''
        title=f"{Y}년 {a}띠 운세 - {I['kr'][:2]}년 총운·연애·재물·건강 | 내팔내본"
        desc=f"{Y}년 {I['kr']} {a}띠 운세: {t['one']}. 총운, 연애, 재물, 건강, 좋은 달과 태어난 해별 운세까지 무료로 확인하세요."
        B.write(f"{Y}/{slug}.html",B.page(f"{Y}/{slug}.html",title,desc,body,og=og))
        URLS.append((f"{Y}/{slug}.html",0.8))
        cards.append(f'<a class="seo-card" href="{slug}.html"><span class="sc-ic">{ICON[b]}</span><b>{a}띠</b><span>{esc(t["one"])}</span></a>')
    others=[y for y in site()["ddi_years"] if y!=Y]
    other_links=" ".join(f'<a href="../{y}/">{y}년</a>' for y in sorted(others))
    other_html=f'<section class="seo-sec"><h2>다른 해 띠별 운세</h2><p class="seo-links">{other_links}</p></section>' if others else ""
    body=f'''<nav class="crumb"><a href="../">홈</a> › {Y} 띠별 운세</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · {I["nick"]}</p>
<h1>{Y}년 띠별 신년운세</h1>
<p class="seo-lead">{I["lead"]} 내 띠를 눌러 총운·연애·재물·건강과 좋은 달을 확인해 보세요.</p>
<div class="seo-cards">{"".join(cards)}</div>
{B.cta(f"{Y}-index")}
{other_html}'''
    B.write(f"{Y}/",B.page(f"{Y}/",f"{Y}년 띠별 신년운세 - {I['kr']} {I['nick']} | 내팔내본",f"{Y}년 {I['kr']} 쥐띠부터 돼지띠까지 12띠 신년운세. 총운, 연애, 재물, 건강, 좋은 달을 무료로 확인하세요.",body,og=og))
    URLS.append((f"{Y}/",0.9))
    print(f"{Y} 띠별 운세 13쪽 ({'직접 쓴 글' if B.load(f'ddi{Y}.json') else '자동 조합'})")

def make_og(Y):
    """연도 미리보기 이미지 (한자 글꼴 없이 Pretendard + 띠 아이콘만 써서 GitHub에서도 그려짐)"""
    from PIL import Image, ImageDraw, ImageFont
    I=year_info(Y); FD=os.path.join(ROOT,"tools","fonts")
    EB=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-ExtraBold.ttf"),s)
    BD=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Bold.ttf"),s)
    RG=lambda s:ImageFont.truetype(os.path.join(FD,"Pretendard-Regular.ttf"),s)
    W,H=1200,630; img=Image.new("RGB",(W,H)); d=ImageDraw.Draw(img)
    for i in range(H):
        t=i/H; d.line([(0,i),(W,i)],fill=(int(229*(1-t)+150*t),int(72*(1-t)+16*t),int(77*(1-t)+60*t)))
    deco=Image.new("RGBA",(W,H),(0,0,0,0)); dd=ImageDraw.Draw(deco)
    dd.ellipse([760,-120,1320,440],fill=(255,255,255,40)); dd.ellipse([840,-40,1240,360],fill=(255,255,255,40))
    img.paste(deco,(0,0),deco)
    ic=Image.open(os.path.join(ROOT,"tools","data","icons",SLUG[I["yb"]]+".png")).convert("RGBA").resize((280,280))
    img.paste(ic,(890,40),ic); d=ImageDraw.Draw(img)
    d.text((70,90),f"{I['kr']} · {I['nick']}",font=BD(34),fill=(255,214,220))
    d.text((70,160),f"{Y}년",font=EB(96),fill="white")
    d.text((70,270),"띠별 신년운세",font=EB(84),fill="white")
    d.text((72,390),"쥐띠부터 돼지띠까지 · 총운 · 연애 · 재물 · 건강",font=RG(30),fill=(255,226,230))
    x=70
    for a in ANIMALS:
        w=d.textlength(a,font=BD(24))+28
        d.rounded_rectangle([x,470,x+w,514],radius=22,fill=(255,255,255)); d.text((x+w/2,492),a,font=BD(24),fill=(194,24,91),anchor="mm"); x+=w+10
    d.text((W-40,H-28),"내팔내본 · naepalnaebon.vercel.app",font=BD(22),fill=(255,214,220),anchor="rs")
    img.save(os.path.join(ROOT,f"og-{Y}.png"),optimize=True)

def switch_links(Y):
    """고정 HTML의 '띠별 운세' 링크·아이콘·첫 화면 배너를 Y년으로"""
    I=year_info(Y); ic=ICON[I["yb"]]
    for f in ["index.html","gunghap.html","guide.html","privacy.html","manage.html"]:
        p=os.path.join(ROOT,f)
        if not os.path.exists(p): continue
        s=io.open(p,encoding="utf-8").read()
        s=re.sub(r'<a href="\d{4}/"><span class="nav-ic" aria-hidden="true">[^<]*</span>띠별 운세</a>',f'<a href="{Y}/"><span class="nav-ic" aria-hidden="true">{ic}</span>띠별 운세</a>',s)
        s=re.sub(r'<a class="promo" href="\d{4}/">.*?</a>',f'<a class="promo" href="{Y}/"><span aria-hidden="true">{ic}</span><span><b>{Y}년 띠별 신년운세</b> {I["kr"]}, 내 띠의 한 해 흐름 보기 →</span></a>',s)
        s=re.sub(r'<a href="\d{4}/">\d{4} 띠별 운세</a>',f'<a href="{Y}/">{Y} 띠별 운세</a>',s)
        io.open(p,"w",encoding="utf-8",newline="\n").write(s)

if __name__=="__main__":
    now=(datetime.utcnow()+timedelta(hours=9))
    Y=int(sys.argv[1]) if len(sys.argv)>1 else (now.year+1 if now.month>=10 else now.year)
    s=site()
    if Y not in s["ddi_years"]: s["ddi_years"].append(Y)
    s["ddi_years"].sort(); s["ddi_current"]=max(s["ddi_current"],Y) if Y>=s["ddi_current"] else s["ddi_current"]
    save_site(s)
    if not os.path.exists(os.path.join(ROOT,f"og-{Y}.png")): make_og(Y); print(f"og-{Y}.png 그림")
    switch_links(s["ddi_current"])
    # 전체 페이지(메뉴 링크 포함)와 사이트맵을 다시 만든다
    import subprocess; subprocess.run([sys.executable,os.path.join(ROOT,"tools","build_pages.py")],check=True)
