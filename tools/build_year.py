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
        years=[y for y in born_years(Y) if (y-4)%12==b]
        yrows="".join(f'<tr><th><a href="{y}.html">{y%100:02d}년생</a> <span class="small">({y})</span></th><td><span class="hanja">{STEMS[(y-4)%10]}{BR[b]}</span> {STEM_KR[(y-4)%10]}{BR_KR[b]}생</td><td>{T["by"][el_rel(STEM_EL[(y-4)%10],STEM_EL[ys])]}</td></tr>' for y in years)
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
<section class="seo-sec"><h2>년생별 {Y}년 운세</h2><p class="small">태어난 해를 누르면 그해 천간까지 반영한 풀이를 볼 수 있어요.</p><p class="seo-links">{" ".join(f'<a href="{y}.html">{y}년생</a>' for y in born_years(Y))}</p></section>
<section class="seo-sec"><h2>{Y}년 함께 보면 좋은 글</h2><p class="seo-links"><a href="samjae.html">🧿 {Y} 삼재띠 총정리</a> <a href="rank.html">🏆 {Y} 대박 나는 띠 순위</a> <a href="tojeong.html">📜 {Y} 토정비결</a> <a href="../newyear.html">🎍 내 사주로 보는 {Y} 신년운세</a></p></section>
{B.cta(f"{Y}-index")}
{other_html}'''
    B.write(f"{Y}/",B.page(f"{Y}/",f"{Y}년 띠별 신년운세 - {I['kr']} {I['nick']} | 내팔내본",f"{Y}년 {I['kr']} 쥐띠부터 돼지띠까지 12띠 신년운세. 총운, 연애, 재물, 건강, 좋은 달을 무료로 확인하세요.",body,og=og))
    URLS.append((f"{Y}/",0.9))
    build_born(Y,URLS,d)
    build_extra(Y,URLS,d)
    print(f"{Y} 띠별 운세 13쪽 ({'직접 쓴 글' if B.load(f'ddi{Y}.json') else '자동 조합'})")

# ---------- 시즌 검색 페이지 (2026-11-06): 삼재띠 총정리 · 대박 나는 띠 순위 · 토정비결 ----------
SJ_NAME=["들삼재","눌삼재","날삼재"]
def samjae_years(b,Y):
    """띠 b의 Y년 기준 삼재 상태와 지금/다음 삼재 연도"""
    for grp,yrs in SAMJAE:
        if b in grp:
            yb=(Y-4)%12
            if yb in yrs: k=yrs.index(yb); return SJ_NAME[k],Y-k
            y=Y+1
            while (y-4)%12!=yrs[0]: y+=1
            return None,y
REL_SCORE={"yukhap":5,"samhap":4.6,"plain":3.6,"same":3.4,"hyung":3.0,"wonjin":2.9,"chung":2.7}
EL_SCORE={"gen_me":0.5,"i_ctrl":0.35,"same":0.25,"i_gen":0.1,"ctrl_me":-0.2}
def build_extra(Y,URLS,d):
    I=year_info(Y); ys,yb=I["ys"],I["yb"]; T=I["T"]
    # 1) 삼재띠 총정리
    rows=[]; now=[]
    for b in range(12):
        st,y0=samjae_years(b,Y)
        if st: now.append((b,st))
        rows.append(f'<tr><th>{ICON[b]} {ANIMALS[b]}띠</th><td>{"<b class=acc>"+st+"</b>" if st else "아니에요"}</td><td>{y0}~{y0+2}년</td></tr>')
    groups=", ".join(f"{ANIMALS[b]}띠" for b,_ in now)
    sj_name=now[0][1] if now else ""
    body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">{Y} 띠별 운세</a> › 삼재띠</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · 삼재 총정리</p>
<h1>{Y}년 삼재띠는?<br>{groups}</h1>
<p class="seo-lead">{Y}년 삼재에 드는 띠는 <b>{groups}</b>예요{f"(<b>{sj_name}</b>)" if now else ""}. 아래 표에서 내 띠가 언제 삼재인지, 삼재를 어떻게 보내면 좋은지 확인해 보세요.</p>
<section class="seo-sec"><h2>띠별 삼재 연도 한눈에 보기</h2><table class="seo-table"><tr><th>띠</th><th>{Y}년</th><th>{"이번" if now else "다음"} 삼재 기간</th></tr>{"".join(rows)}</table>
<p class="small">삼재는 12년마다 3년씩 돌아와요. 같은 삼합 묶음(신자진·인오술·사유축·해묘미)의 세 띠가 함께 들어요. 첫해는 들삼재, 가운데 해는 눌삼재, 마지막 해는 날삼재라고 불러요.</p></section>
<section class="seo-sec"><h2>들삼재·눌삼재·날삼재, 어떻게 보내면 좋을까</h2>
<p><b>들삼재(첫해)</b>는 새로 크게 벌이는 일을 한 번 더 살피는 해예요. 계약·이사·큰 지출은 서두르지 말고 충분히 비교해 보세요.</p>
<p><b>눌삼재(가운데 해)</b>는 무리하게 넓히기보다 지금 가진 것을 지키는 쪽이 안전해요. 건강검진처럼 미뤄 둔 점검을 챙기기 좋은 해예요.</p>
<p><b>날삼재(마지막 해)</b>는 삼재가 나가는 해예요. 마무리를 잘하면 다음 해부터 한결 가벼워진다고 봐요.</p>
<p>무엇보다 삼재는 <b>띠 한 글자로만 보는 참고 사항</b>이에요. 같은 띠라도 사주 전체 흐름(대운·세운)에 따라 삼재 해가 오히려 좋은 사람도 많아요. 걱정되면 내 사주로 직접 확인해 보세요.</p></section>
<div class="seo-cta"><p><b>삼재보다 정확한 건 내 사주 흐름이에요.</b> 생년월일만 넣으면 {Y}년 달별 흐름과 삼재 여부까지 무료로 볼 수 있어요.</p><a class="seo-btn" href="../newyear.html?utm_source={Y}-samjae">🎍 내 사주로 {Y} 신년운세 보기</a><a class="seo-btn line" href="rank.html">🏆 {Y} 대박 띠 순위</a></div>'''
    B.write(f"{Y}/samjae.html",B.page(f"{Y}/samjae.html",f"{Y}년 삼재띠 총정리 - {groups} | 내팔내본",f"{Y}년 {I['kr']} 삼재띠는 {groups}. 띠별 삼재 연도표, 들삼재·눌삼재·날삼재 뜻과 보내는 법을 정리했어요.",body))
    URLS.append((f"{Y}/samjae.html",0.8))
    # 2) 대박 나는 띠 순위 (그해 띠와의 관계 + 그해 천간 오행이 주는 기운 + 삼재)
    sc=[]
    for b in range(12):
        r=relation(b,yb); e=el_rel(BR_EL[b],STEM_EL[ys]); st,_=samjae_years(b,Y)
        sc.append((REL_SCORE[r]+EL_SCORE[e]-(0.2 if st else 0)+((b*7+Y)%5)*0.001,b,r))
    sc.sort(reverse=True)
    lis="".join(f'<li><span class="rk">{i+1}</span><a href="{SLUG[b]}.html"><b>{ICON[b]} {ANIMALS[b]}띠</b></a> <span class="small">{esc(T["rel"][r]["tag"])}</span><br>{esc(d[ANIMALS[b]]["one"])}</li>' for i,(s,b,r) in enumerate(sc))
    top=", ".join(f"{ANIMALS[b]}띠" for _,b,_ in sc[:3])
    body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">{Y} 띠별 운세</a> › 띠 순위</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · {I["nick"]}</p>
<h1>{Y}년 대박 나는 띠 순위<br>1위부터 12위까지</h1>
<p class="seo-lead">{Y}년 운이 가장 활짝 열리는 띠는 <b>{top}</b>예요. 그해 띠({ANIMALS[yb]})와의 관계, 그해 천간 기운, 삼재까지 함께 따져 순위를 매겼어요.</p>
<ol class="seo-rank">{lis}</ol>
<p class="small">순위는 띠 한 글자로 본 재미용이에요. 아래쪽 띠도 '차근차근 쌓는 해'일 뿐, 사주 전체 흐름에 따라 얼마든지 좋은 해가 될 수 있어요.</p>
<div class="seo-cta"><p><b>띠 순위보다 정확한 내 {Y}년이 궁금하다면</b> 생년월일로 달별 흐름까지 확인해 보세요.</p><a class="seo-btn" href="../newyear.html?utm_source={Y}-rank">🎍 내 사주로 {Y} 신년운세 보기</a><a class="seo-btn line" href="samjae.html">🧿 {Y} 삼재띠</a></div>'''
    B.write(f"{Y}/rank.html",B.page(f"{Y}/rank.html",f"{Y}년 대박 나는 띠 순위 1~12위 - {top} | 내팔내본",f"{Y}년 {I['kr']} 운 좋은 띠 순위. 1위부터 12위까지 띠별 한 줄 운세와 그해 띠와의 관계를 정리했어요.",body))
    URLS.append((f"{Y}/rank.html",0.8))
    # 3) 토정비결 안내 (괘 풀이 대신: 토정비결이 무엇인지 + 내 사주 신년운세로 연결)
    body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">{Y} 띠별 운세</a> › 토정비결</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · 토정비결</p>
<h1>{Y} 토정비결 무료로 보기 전에<br>꼭 알아 둘 것</h1>
<p class="seo-lead">토정비결은 새해마다 한 해 운을 점쳐 보던 우리 전통 풀이예요. {Y}년 신수가 궁금하다면 토정비결과 사주 신년운세의 차이를 알고 보면 더 정확해요.</p>
<section class="seo-sec"><h2>토정비결이란?</h2><p>조선 시대 토정 이지함이 지었다고 전해지는 한 해 운세 풀이예요. 태어난 해·달·날(음력)과 그해 나이로 세 개의 숫자(상괘·중괘·하괘)를 만들어, 144가지 괘 가운데 하나로 한 해와 열두 달의 흐름을 짧은 시구로 풀어요.</p>
<p>정초에 가족끼리 둘러앉아 보던 풍습이라, 지금도 연말연시에 '토정비결 무료'를 많이 찾아요.</p></section>
<section class="seo-sec"><h2>토정비결 vs 사주 신년운세</h2><table class="seo-table"><tr><th></th><th>토정비결</th><th>사주 신년운세</th></tr>
<tr><th>쓰는 정보</th><td>음력 생년월일·나이</td><td>생년월일시(사주 여덟 글자)</td></tr>
<tr><th>보는 방식</th><td>144괘 중 하나</td><td>그해 글자와 내 사주의 관계 + 대운</td></tr>
<tr><th>결과</th><td>한 해 시구 + 달별 한 줄</td><td>종합·연애·일재물·건강 + 달별 흐름</td></tr></table>
<p>토정비결은 같은 괘가 나오면 같은 풀이를 받지만, 사주 신년운세는 태어난 시간까지 반영해 사람마다 더 다르게 나와요. 둘 다 재미와 마음가짐을 위한 참고용으로 보면 좋아요.</p></section>
<div class="seo-cta"><p><b>{Y}년 내 운을 달별로 보고 싶다면</b> 생년월일만 넣고 무료로 확인해 보세요. 삼재 여부와 대운 위치도 함께 알려 드려요.</p><a class="seo-btn" href="../newyear.html?utm_source={Y}-tojeong">🎍 내 사주로 {Y} 신년운세 보기</a><a class="seo-btn line" href="./">🐾 {Y} 띠별 운세</a></div>'''
    B.write(f"{Y}/tojeong.html",B.page(f"{Y}/tojeong.html",f"{Y} 토정비결 무료 - 토정비결과 사주 신년운세 차이 | 내팔내본",f"{Y}년 {I['kr']} 토정비결이란? 토정비결 보는 법과 사주 신년운세와의 차이, 내 사주로 {Y}년 달별 운세를 무료로 보는 방법.",body))
    URLS.append((f"{Y}/tojeong.html",0.8))

# ---------- 년생별 신년운세 ({Y}/{출생년도}.html) ----------
SAMJAE=[({8,0,4},(2,3,4)),({2,6,10},(8,9,10)),({5,9,1},(11,0,1)),({11,3,7},(5,6,7))]  # 띠 묶음 → 삼재 드는 해의 지지(들·눌·날)
TG_PAIR={"same":("비견","겁재"),"i_gen":("식신","상관"),"i_ctrl":("편재","정재"),"ctrl_me":("편관","정관"),"gen_me":("편인","정인")}
TG_GROUP={"same":"비겁","i_gen":"식상","i_ctrl":"재성","ctrl_me":"관성","gen_me":"인성"}
TG_HJ={"비견":"比肩","겁재":"劫財","식신":"食神","상관":"傷官","편재":"偏財","정재":"正財","편관":"偏官","정관":"正官","편인":"偏印","정인":"正印"}
def samjae(b,yb):
    for grp,yrs in SAMJAE:
        if b in grp and yb in yrs: return ["들삼재","눌삼재","날삼재"][yrs.index(yb)]
    return None
def stage_of(age):
    return "10대" if age<20 else "70대 이상" if age>=70 else f"{age//10*10}대"
def born_years(Y): return list(range(Y-77,Y-16))
def build_born(Y,URLS,d):
    I=year_info(Y); ys,yb=I["ys"],I["yb"]
    BT=json.load(io.open(os.path.join(B.DATA,"born_texts.json"),encoding="utf-8"))
    og=f"og-{Y}.png" if os.path.exists(os.path.join(ROOT,f"og-{Y}.png")) else "og.png"
    MONTHS=[(2+i if 2+i<=12 else 1,(2+i)%12) for i in range(12)]
    mname=lambda m: f"{Y+1}년 1월" if m==1 else f"{m}월"
    yrs=born_years(Y)
    for by in yrs:
        bs,bb=(by-4)%10,(by-4)%12; a=ANIMALS[bb]; slug=SLUG[bb]; age=Y-by
        er=el_rel(STEM_EL[bs],STEM_EL[ys]); tg=TG_PAIR[er][0 if bs%2==ys%2 else 1]; T=BT["tg"][tg]
        stage=BT["stage"][stage_of(age)][TG_GROUP[er]]
        ni=((by-4)%60)//2; nk,nh,nd=BT["napeum"][ni]
        sj=samjae(bb,yb); t=d[a]
        rel_tag=t.get("tag") or year_info(Y)["T"]["rel"][relation(bb,yb)]["tag"]
        good=[mname(m) for m,br in MONTHS if B.hap(br,bb) or B.samhap(br,bb)]
        bad=[mname(m) for m,br in MONTHS if B.chung(br,bb)]
        le=B.GEN[BR_EL[bb]]; col,num,dirn=B.LUCK[le]
        gz=f"{STEM_KR[bs]}{BR_KR[bb]}"; gzh=f"{STEMS[bs]}{BR[bb]}"
        yy=f"{by%100:02d}"   # 사람들은 '96년생'처럼 두 자리로 검색함
        sj_html=(f'<p><b class="acc">{sj}</b>에 해당해요. 삼재는 12년마다 3년씩 돌아오는 조심할 시기로, '
                 +{"들삼재":"들어오는 첫해라 새로 벌이는 일은 한 번 더 살피는 게 좋아요.","눌삼재":"한가운데 해라 무리한 확장보다 지키는 쪽이 안전해요.","날삼재":"마지막 해라 큰 고비는 지나가고 마무리를 잘하면 돼요."}[sj]
                 +' 다만 삼재는 띠 하나로만 보는 참고 사항이라, 실제 운은 사주 전체로 봐야 정확해요.</p>') if sj else f'<p>{Y}년에는 삼재에 해당하지 않아요.</p>'
        same=[y for y in yrs if (y-4)%12==bb and y!=by]
        near=[y for y in (by-1,by+1) if y in yrs]
        body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">{Y} 띠별 운세</a> › <a href="{slug}.html">{a}띠</a> › {by}년생</nav>
<p class="seo-kicker">{Y}년 {I["kr"]}({I["hj"]}) · {I["nick"]}</p>
<h1>{ICON[bb]} {yy}년생 {Y}년 운세 <span class="small">({by}년생)</span></h1>
<p class="seo-lead"><b>{gz}({gzh})생 {a}띠</b> · {Y}년 만 {age}세(생일 이후)<br><b>{esc(T["one"])}</b></p>
<p class="seo-badge">{tg}({TG_HJ[tg]}) · {T["key"]}</p>
<section class="seo-sec"><h2>총운</h2><p>{Y}년 하늘의 기운 {STEMS[ys]}({STEM_KR[ys]}){J(STEM_KR[ys],"은","는")} {by}년생의 타고난 천간 {STEMS[bs]}({STEM_KR[bs]})에게 <b>{tg}</b>{J(tg,"이","가")} 돼요. {esc(T["total"])}</p><p>{esc(stage)}</p></section>
<div class="seo-grid">
 <section class="seo-sec"><h2>연애·인간관계</h2><p>{esc(T["love"])}</p></section>
 <section class="seo-sec"><h2>일·재물</h2><p>{esc(T["money"])}</p></section>
</div>
<section class="seo-sec"><h2>{a}띠 전체의 {Y}년 흐름</h2><p><b>{esc(t["one"])}</b> <span class="small">({rel_tag})</span></p><p>{esc(t["total"].split(". ")[0].rstrip("."))}. <a href="{slug}.html">{Y}년 {a}띠 운세 전체 보기 →</a></p></section>
<section class="seo-sec"><h2>삼재</h2>{sj_html}</section>
<section class="seo-sec"><h2>타고난 기질 · 납음 {nk}({nh})</h2><p>{gz}생의 납음은 <b>{nk}({nh})</b>{J(nk,"이에요","예요")}. {nd}이에요. 올해는 이 기질을 살려 {T["key"].replace("기운","흐름")}을 잘 타 보세요.</p></section>
<section class="seo-sec"><h2>{Y}년 좋은 달 · 조심할 달</h2>
 <p><b class="acc">좋은 달</b> {", ".join(good) or "고르게 무난해요"} <span class="small">({a}띠와 합을 이루는 달)</span></p>
 <p><b>조심할 달</b> {", ".join(bad) or "없어요"}</p>
 <p class="small">사주의 한 달은 절기 기준이라 매달 4~8일경에 바뀌어요.</p></section>
<section class="seo-sec"><h2>행운의 색 · 숫자 · 방향</h2><p>{col} / {num} / {dirn}</p></section>
<section class="seo-sec"><h2>1~2월 초에 태어났다면</h2><p>사주에서 해가 바뀌는 기준은 1월 1일이 아니라 입춘(2월 4일경)이에요. {by}년 1월 1일부터 입춘 전에 태어났다면 사주로는 {by-1}년생({ANIMALS[(by-5)%12]}띠)으로 봐요.{f' <a href="{by-1}.html">{by-1}년생 운세 보기 →</a>' if by-1 in yrs else ""}</p></section>
{B.cta(f"{Y}-born-{by}")}
<section class="seo-sec"><h2>다른 년생 운세</h2><p class="seo-links">{" ".join(f'<a href="{y}.html">{y}년생</a>' for y in near+same)}</p></section>'''
        title=f"{yy}년생({by}년생) {Y}년 운세 - {gz}생 {a}띠 총운·연애·재물 | 내팔내본"
        desc=f"{yy}년생({by}년생, {gz}생 {a}띠) {Y}년 신년운세. {T['one']}. 총운, 연애, 재물, 삼재, 좋은 달까지 무료로 확인하세요."
        B.write(f"{Y}/{by}.html",B.page(f"{Y}/{by}.html",title,desc,body,og=og))
        URLS.append((f"{Y}/{by}.html",0.7))
    print(f"{Y} 년생별 운세 {len(yrs)}쪽")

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
    """고정 HTML의 연도를 Y년으로: 메뉴 '신년 운세'·바닥글 'Y 띠별 운세'·'이것도 해 보세요' 칸(대박 나는 띠·삼재띠·나의 신년운세)·newyear.html 머리
    (2026-11-14: 칸·바닥글·newyear.html은 손으로 쓴 2027이 그대로 남던 것 → 맨 위 html 전부를 바꿈. 첫 화면 배너는 2026-11-14에 없앰)"""
    I=year_info(Y); ic=ICON[I["yb"]]
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith(".html"): continue
        p=os.path.join(ROOT,f)
        s0=s=io.open(p,encoding="utf-8").read()
        s=re.sub(r'<a href="\d{4}/"><span class="nav-ic" aria-hidden="true">[^<]*</span>(?:띠별|신년) 운세</a>',f'<a href="{Y}/"><span class="nav-ic" aria-hidden="true">{ic}</span>신년 운세</a>',s)
        s=re.sub(r'<a href="(\./)?\d{4}/">\d{4} 띠별 운세</a>',lambda m:f'<a href="{m.group(1) or ""}{Y}/">{Y} 띠별 운세</a>',s)
        s=re.sub(r'href="(\./)?\d{4}/(rank|samjae|tojeong)\.html"',lambda m:f'href="{m.group(1) or ""}{Y}/{m.group(2)}.html"',s)
        s=re.sub(r'<small>\d{4} (내 사주로|12띠 순위)</small>',lambda m:f'<small>{Y} {m.group(1)}</small>',s)
        if f=="newyear.html":
            m=re.search(r'<h1>내 사주로 보는<br>(\d{4}) 신년운세</h1>',s)
            if m and int(m.group(1))!=Y:
                Y0=int(m.group(1)); I0=year_info(Y0)
                for a,b in [(I0["hj"],I["hj"]),(I0["kr"],I["kr"]),(I0["nick"],I["nick"]),
                            (f'<span>{I0["hj"][0]}</span><span>{I0["hj"][1]}</span>',f'<span>{I["hj"][0]}</span><span>{I["hj"][1]}</span>'),
                            (f'img/ddi/{B.SLUG[I0["yb"]]}.png',f'img/ddi/{B.SLUG[I["yb"]]}.png'),(str(Y0),str(Y))]:
                    s=s.replace(a,b)
        if s!=s0: io.open(p,"w",encoding="utf-8",newline="\n").write(s)
    import nav; nav.run()   # 상단 메뉴(운세 작은 탭의 연도 링크)도 새해로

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
