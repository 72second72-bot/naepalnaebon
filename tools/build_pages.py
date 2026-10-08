# -*- coding: utf-8 -*-
"""
검색용 정적 페이지 생성기 (빌드 도구 없이 python으로 한 번 돌려서 HTML을 만든다)
  python tools/build_pages.py
만드는 것: 2027/ 띠별 신년운세(13쪽), ilju/ 60일주(61쪽), gunghap-ddi/ 띠 궁합(79쪽), sitemap.xml
문장 원본: tools/data/*.json (사람이 고칠 수 있게 따로 둠)
"""
import io, os, json, re, html
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SITE="https://naepalnaebon.vercel.app"
DATA=os.path.join(ROOT,"tools","data")
def load(name):
    p=os.path.join(DATA,name)
    return json.load(io.open(p,encoding="utf-8")) if os.path.exists(p) else None
def esc(s): return html.escape(str(s),quote=True)

STEMS="甲乙丙丁戊己庚辛壬癸"; BR="子丑寅卯辰巳午未申酉戌亥"
STEM_KR="갑을병정무기경신임계"; BR_KR="자축인묘진사오미신유술해"
STEM_EL=["목","목","화","화","토","토","금","금","수","수"]
BR_EL=["수","토","목","목","토","화","화","토","금","금","토","수"]
ANIMALS=["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]
SLUG=["rat","ox","tiger","rabbit","dragon","snake","horse","goat","monkey","rooster","dog","pig"]
ICON=["🐭","🐮","🐯","🐰","🐲","🐍","🐴","🐑","🐵","🐔","🐶","🐷"]
ELS=["목","화","토","금","수"]
GEN={"목":"수","화":"목","토":"화","금":"토","수":"금"}   # 나를 살려 주는 오행
LUCK={"목":("초록·청록","3, 8","동쪽"),"화":("빨강·주황","2, 7","남쪽"),"토":("노랑·베이지","5, 10","중앙"),"금":("흰색·은색","4, 9","서쪽"),"수":("검정·남색","1, 6","북쪽")}
YUKHAP=[{0,1},{2,11},{3,10},{4,9},{5,8},{6,7}]
SAMHAP=[{8,0,4},{2,6,10},{5,9,1},{11,3,7}]
def chung(a,b): return (a-b)%12==6
def hap(a,b): return {a,b} in YUKHAP
def samhap(a,b): return a!=b and any(a in g and b in g for g in SAMHAP)

# ---------- 공통 틀 ----------
def page(path,title,desc,body,og="og.png",depth=1):
    up="../"*depth
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}/{path}">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="내팔내본">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}/{path}">
<meta property="og:image" content="{SITE}/{og}?v=3">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#D6304B">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;900&display=swap">
<link rel="stylesheet" href="{up}css/style.css">
<script>(function(){{var t;try{{t=localStorage.getItem("theme");}}catch(e){{}}if(t==="system")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");}})();</script>
</head>
<body>
<div class="wrap" style="padding-top:20px"><div class="topbar"><a class="brand" href="{up}">내팔<b>내본</b></a><nav class="nav" aria-label="메뉴"><a href="{up}"><span class="nav-ic" aria-hidden="true">🔮</span>사주 보기</a><a href="{up}gunghap.html"><span class="nav-ic" aria-hidden="true">💞</span>궁합 보기</a><a href="{up}2027/"{' aria-current="page"' if path.startswith("2027") else ""}><span class="nav-ic" aria-hidden="true">🐑</span>띠별 운세</a><a href="{up}today/"{' aria-current="page"' if path.startswith("today") else ""}><span class="nav-ic" aria-hidden="true">☀️</span>오늘의 운세</a></nav></div></div>
<main class="seo"><div class="wrap">
{body}
<p class="foot-links"><a href="{up}">사주 보기</a> · <a href="{up}gunghap.html">궁합 보기</a> · <a href="{up}2027/">2027 띠별 운세</a> · <a href="{up}ilju/">60일주 풀이</a> · <a href="{up}gunghap-ddi/">띠 궁합</a> · <a href="{up}guide.html">이용 안내</a> · <a href="{up}privacy.html">개인정보처리방침</a></p>
</div></main>
<script type="module">import {{initTheme}} from "{up}js/theme.js"; import {{trackVisit}} from "{up}js/stats.js"; initTheme(); trackVisit("{esc(path.split('/')[0] or 'seo')}");</script>
</body>
</html>
'''
def write(path,content):
    full=os.path.join(ROOT,path.replace("/",os.sep))
    if full.endswith(os.sep) or path.endswith("/"): full=os.path.join(full,"index.html")
    os.makedirs(os.path.dirname(full),exist_ok=True)
    io.open(full,"w",encoding="utf-8",newline="\n").write(content)

def cta(src,up="../"):
    return f'''<div class="seo-cta">
  <p><b>띠는 사주 여덟 글자 중 한 글자일 뿐이에요.</b> 생년월일시를 넣으면 나만의 사주와 월별 운을 무료로 볼 수 있어요.</p>
  <a class="seo-btn" href="{up}?utm_source={src}">내 사주 무료로 보기 →</a>
  <a class="seo-btn line" href="{up}gunghap.html?utm_source={src}">궁합 보기</a>
</div>'''

URLS=[("",1.0),("gunghap.html",0.9),("guide.html",0.3),("privacy.html",0.2)]

# ---------- 2027 띠별 신년운세 ----------
def build_2027():
    d=load("ddi2027.json")
    if not d: print("2027 데이터 없음, 건너뜀"); return
    Y=2027; ys,yb=(Y-4)%10,(Y-4)%12   # 丁未
    REL_TAG=lambda b: "육합(六合) · 최고의 짝" if hap(b,yb) else "삼합(三合) · 귀인의 해" if samhap(b,yb) else "충(沖) · 변화의 해" if chung(b,yb) else "본띠의 해" if b==yb else "원진(怨嗔) · 섬세함이 필요한 해" if {b,yb} in [{0,7},{1,6},{2,9},{3,8},{4,11},{5,10}] else "형(刑) · 꼼꼼함이 무기" if b in (1,10) else "무난 · 스스로 만드는 해"
    BY_EL={"화":"같은 불 기운이 들어와 자신감과 경쟁심이 함께 커져요. 독립이나 새 출발에 힘이 실려요.",
           "목":"내 기운이 불로 피어나는 해라 재능과 표현력이 빛나요. 새로운 시도와 창작, 부업에 좋아요.",
           "토":"불이 흙을 살려 주듯 도움과 배움이 들어와요. 자격·시험·문서 계약에 운이 따라요.",
           "수":"재물 기회가 많아지는 해예요. 들어오는 만큼 나가기도 하니 관리가 중요해요.",
           "금":"책임과 인정이 함께 오는 해예요. 중요한 역할을 맡기 쉽지만 무리는 금물이에요."}
    # 2027년 월(절기 기준): 寅월=2월 … 子월=12월, 丑월=2028년 1월
    MONTHS=[(2+i if 2+i<=12 else 1, (2+i)%12) for i in range(12)]  # (양력 달, 지지)
    cards=[]
    for b in range(12):
        a=ANIMALS[b]; t=d[a]; slug=SLUG[b]
        years=[y for y in range(1936,2024) if (y-4)%12==b]
        yrows="".join(f'<tr><th>{y%100:02d}년생 <span class="small">({y})</span></th><td><span class="hanja">{STEMS[(y-4)%10]}{BR[b]}</span> {STEM_KR[(y-4)%10]}{BR_KR[b]}생</td><td>{BY_EL[STEM_EL[(y-4)%10]]}</td></tr>' for y in years)
        good=[("2028년 1월" if m==1 else f"{m}월") for m,br in MONTHS if hap(br,b) or samhap(br,b)]
        bad=[("2028년 1월" if m==1 else f"{m}월") for m,br in MONTHS if chung(br,b)]
        le=GEN[BR_EL[b]]; col,num,dirn=LUCK[le]
        body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">2027 띠별 운세</a> › {a}띠</nav>
<p class="seo-kicker">2027년 정미년(丁未年) · 붉은 양의 해</p>
<h1>{ICON[b]} 2027년 {a}띠 운세</h1>
<p class="seo-lead"><b>{esc(t["one"])}</b></p>
<p class="seo-badge">{REL_TAG(b)}</p>
<section class="seo-sec"><h2>총운</h2><p>{esc(t["total"])}</p></section>
<div class="seo-grid">
 <section class="seo-sec"><h2>연애·인간관계</h2><p>{esc(t["love"])}</p></section>
 <section class="seo-sec"><h2>일·재물</h2><p>{esc(t["money"])}</p></section>
 <section class="seo-sec"><h2>건강</h2><p>{esc(t["health"])}</p></section>
 <section class="seo-sec"><h2>한 해를 위한 조언</h2><p>{esc(t["advice"])}</p></section>
</div>
<section class="seo-sec"><h2>2027년 좋은 달 · 조심할 달</h2>
 <p><b class="acc">좋은 달</b> {", ".join(good) or "특별히 두드러지는 달은 없어요. 고르게 무난해요."} <span class="small">({a}띠와 합을 이루는 달)</span></p>
 <p><b>조심할 달</b> {", ".join(bad) or "없어요"} <span class="small">({a}띠와 부딪히는 달. 큰 결정은 한 번 더 살펴보세요)</span></p>
 <p class="small">사주의 한 달은 절기 기준이라 매달 4~8일경에 바뀌어요. 2027년 운은 입춘(2월 4일경)부터 2028년 입춘 전까지예요.</p></section>
<section class="seo-sec"><h2>행운의 색 · 숫자 · 방향</h2>
 <p>{col} / {num} / {dirn} <span class="small">({a}띠의 기운을 살려 주는 {le}({"木火土金水"[ELS.index(le)]}) 기운 기준)</span></p></section>
<section class="seo-sec"><h2>태어난 해별 한 줄 운세</h2>
 <div class="seo-table"><table>{yrows}</table></div>
 <p class="small">같은 {a}띠라도 태어난 해의 천간에 따라 2027년 기운을 받는 방식이 달라요.</p></section>
{cta("2027-"+slug)}
<section class="seo-sec"><h2>다른 띠 운세</h2><p class="seo-links">{" ".join(f'<a href="{SLUG[i]}.html">{ICON[i]} {ANIMALS[i]}띠</a>' for i in range(12) if i!=b)}</p></section>'''
        title=f"2027년 {a}띠 운세 - 정미년 총운·연애·재물·건강 | 내팔내본"
        desc=f"2027년 정미년 {a}띠 운세: {t['one']}. 총운, 연애, 재물, 건강, 좋은 달과 태어난 해별 운세까지 무료로 확인하세요."
        write(f"2027/{slug}.html",page(f"2027/{slug}.html",title,desc,body,og="og-2027.png"))
        URLS.append((f"2027/{slug}.html",0.8))
        cards.append(f'<a class="seo-card" href="{slug}.html"><span class="sc-ic">{ICON[b]}</span><b>{a}띠</b><span>{esc(t["one"])}</span></a>')
    body=f'''<nav class="crumb"><a href="../">홈</a> › 2027 띠별 운세</nav>
<p class="seo-kicker">2027년 정미년(丁未年) · 붉은 양의 해</p>
<h1>2027년 띠별 신년운세</h1>
<p class="seo-lead">2027년은 촛불처럼 따뜻한 불(丁)과 여름 끝의 흙(未)이 만나는 <b>붉은 양의 해</b>예요. 내 띠를 눌러 총운·연애·재물·건강과 좋은 달을 확인해 보세요.</p>
<div class="seo-cards">{"".join(cards)}</div>
{cta("2027-index")}'''
    write("2027/",page("2027/","2027년 띠별 신년운세 - 정미년 붉은 양의 해 | 내팔내본","2027년 정미년 쥐띠부터 돼지띠까지 12띠 신년운세. 총운, 연애, 재물, 건강, 좋은 달을 무료로 확인하세요.",body,og="og-2027.png"))
    URLS.append(("2027/",0.9))
    print("2027 페이지 13개")

# ---------- 사이트맵 ----------
def build_sitemap():
    from datetime import date
    today=date.today().isoformat()
    items="".join(f"<url><loc>{SITE}/{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>" for u,p in URLS)
    # 오늘의 운세(today/) 주소는 build_today.py가 매일 넣으므로 그대로 남김
    if os.path.exists("sitemap.xml"):
        items+="".join(re.findall(r"<url><loc>[^<]*/today/[^<]*</loc>.*?</url>",io.open("sitemap.xml",encoding="utf-8").read()))
    io.open("sitemap.xml","w",encoding="utf-8",newline="\n").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{items}</urlset>\n')
    print("sitemap 주소", len(URLS))

if __name__=="__main__":
    import sys
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
    build_2027()
    import build_more   # 60일주·띠 궁합 (build_more가 이 파일을 모듈로 다시 불러오므로 주소 목록은 합쳐 줌)
    build_more.build_ilju(); build_more.build_ddi_gunghap()
    URLS.extend(u for u in build_more.URLS if u not in URLS)
    build_sitemap()
