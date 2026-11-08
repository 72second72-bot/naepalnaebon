# -*- coding: utf-8 -*-
"""
검색용 정적 페이지 생성기 (빌드 도구 없이 python으로 한 번 돌려서 HTML을 만든다)
  python tools/build_pages.py
만드는 것: {연도}/ 띠별 신년운세(연도마다 13쪽, tools/build_year.py), ilju/ 60일주(61쪽), gunghap-ddi/ 띠 궁합(79쪽), sitemap.xml
문장 원본: tools/data/*.json (사람이 고칠 수 있게 따로 둠)
"""
import io, os, json, re, html, hashlib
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
# 검색엔진용 구조화 데이터: 글(Article) + 위치(BreadcrumbList)
CRUMB={"terms":"사주 용어 사전","ilju":"60일주 풀이","gunghap-ddi":"띠 궁합","today":"오늘의 운세"}
def jsonld(path,title,desc):
    from datetime import date
    seg=path.strip("/").split("/")
    items=[{"@type":"ListItem","position":1,"name":"내팔내본","item":SITE+"/"}]
    if seg and seg[0]:
        items.append({"@type":"ListItem","position":2,"name":CRUMB.get(seg[0],seg[0] if not seg[0].isdigit() else seg[0]+" 띠별 운세"),"item":f"{SITE}/{seg[0]}/"})
        if len(seg)>1 and seg[1] and seg[1]!="index.html":
            items.append({"@type":"ListItem","position":3,"name":title.split(" | ")[0].split(" - ")[0],"item":f"{SITE}/{path}"})
    data=[{"@context":"https://schema.org","@type":"Article","headline":title.split(" | ")[0][:110],"description":desc,"inLanguage":"ko",
           "mainEntityOfPage":f"{SITE}/{path}","dateModified":date.today().isoformat(),
           "author":{"@type":"Organization","name":"내팔내본","url":SITE+"/"},"publisher":{"@type":"Organization","name":"내팔내본","logo":{"@type":"ImageObject","url":SITE+"/icon-512.png"}}},
          {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":items}]
    return '<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False)+'</script>'
# 쿠팡 파트너스 행운템 버튼 (js/luck_items.js를 그대로 읽음, 2026-10-13). 오행마다 물건 여러 개를 페이지마다 다르게
def _luck_items():
    t=io.open(os.path.join(ROOT,"js","luck_items.js"),encoding="utf-8").read()
    a=t.index("LUCK_ITEMS="); a=t.index("{",a); b=t.index("};",a)
    return json.loads(t[a:b+1])
LUCK_ITEMS=_luck_items()
EL_NAME={"목":"나무","화":"불","토":"흙","금":"쇠","수":"물"}
LUCK_SHOP={e:(EL_NAME[e],) for e in EL_NAME}   # 예전 코드 호환: LUCK_SHOP[e][0] = 오행 이름
HAN={"목":"木","화":"火","토":"土","금":"金","수":"水"}
def pick_item(e,seed=""):
    L=[x for x in LUCK_ITEMS.get(e,[]) if x.get("url")]
    if not L: return None
    return L[int(hashlib.md5((seed+e).encode()).hexdigest(),16)%len(L)]
def luck_html(items,head="",kicker="",seed=""):
    """items: [(오행, 버튼 제목 또는 None)]. 오행 색 버튼 줄 + 수수료 고지 (js/coupang.js lsBtn과 같은 모양). seed: 페이지마다 다른 물건이 나오게"""
    def btn(e,t):
        x=pick_item(e,seed)
        if not x: return ""
        return (f'<a class="ls-btn e-{e}" href="{x["url"]}" target="_blank" rel="sponsored noopener"><span class="ls-badge hanja">{HAN[e]}</span>'
            f'<span class="ls-tx">{f"<em>{esc(kicker)}</em>" if kicker else ""}<b>{esc(t or EL_NAME[e]+" 기운 행운템")}</b><small>{x["icon"]} {esc(x["item"])}</small></span><span class="ls-go">보러 가기</span></a>')
    row="".join(btn(e,t) for e,t in items)
    if not row: return ""
    return (f'<div class="luckshop seo no-print">{f"<div class=ls-h>{esc(head)}</div>" if head else ""}<div class="ls-row">{row}</div>'
            '<p class="ls-note">이 링크로 구매하시면 쿠팡 파트너스 활동에 따라 일정액의 수수료를 받을 수 있어요.</p></div>')
def short(desc,n=80):
    """검색 설명(meta description)은 80자 이내 (네이버 서치어드바이저 권장, 2026-10-13). 미리보기·구조화 데이터는 원문 그대로"""
    if len(desc)<=n: return desc
    cut=desc[:n-1]; sp=cut.rfind(" ")
    return (cut[:sp] if sp>n*0.6 else cut).rstrip(" ,.·:")+"…"
# 신년 운세·오늘의 운세 머리 부분(머리말·제목·설명)을 분홍 소개 상자로 묶기 (2026-10-21)
# 오른쪽 빈자리 장식: 띠 그림 + 간지 두 글자(오행 색). 오늘=그날 일진, 신년=그해(띠 페이지는 그 띠 그림), 년생=태어난 해 간지
HERO_RE=re.compile(r'(<p class="seo-kicker">.*?<p class="seo-lead">.*?</p>)',re.S)
def hero_deco(path,body):
    gz=cap=None; ani=None
    if path.startswith("today/"):
        m=re.search(r"<b>[가-힣]{2}\((.)(.)\)일</b>",body)
        if m: gz=(m.group(1),m.group(2)); cap="오늘의 일진"
    else:
        m=re.match(r"(\d{4})/(?:(\d{4})\.html|([a-z]+)\.html)?$",path)
        if m:
            Y=int(m.group(1)); by=int(m.group(2)) if m.group(2) else None
            if by: gz=(STEMS[(by-4)%10],BR[(by-4)%12]); cap=f"{STEM_KR[(by-4)%10]}{BR_KR[(by-4)%12]}생"
            else:
                gz=(STEMS[(Y-4)%10],BR[(Y-4)%12]); cap=f"{Y} {STEM_KR[(Y-4)%10]}{BR_KR[(Y-4)%12]}년"
                if m.group(3) in SLUG: ani=SLUG.index(m.group(3)); cap=f"{ANIMALS[ani]}띠 · {cap}"
    if not gz or gz[0] not in STEMS or gz[1] not in BR: return ""
    si,bi=STEMS.index(gz[0]),BR.index(gz[1]); ani=bi if ani is None else ani
    return (f'<div class="hero-deco pdeco" aria-hidden="true"><div class="pd-st hanja"><span>{gz[0]}</span><span>{gz[1]}</span></div>'
            f'<span class="pd-ani"><img src="../img/ddi/{SLUG[ani]}.png" alt="" width="60" height="60"></span><em>{cap}</em></div>')
def hero_wrap(path,body):
    if not (path.startswith("today/") or re.match(r"\d{4}/",path)) or 'class="hero' in body: return body
    deco=hero_deco(path,body)
    ym=re.match(r"(\d{4})/",path)   # 신년 운세 페이지엔 '내 사주로 보는 신년운세'(newyear.html) 버튼
    go=f'\n<a class="seo-btn ny-go" href="../newyear.html">🎍 띠 말고 내 사주로 {ym.group(1)} 신년운세 보기 →</a>' if ym else ""
    return HERO_RE.sub(lambda m:f'<div class="hero hero-seo">{deco}<div class="hero-tx">\n'+m.group(1)+go+'\n</div></div>',body,count=1)
def page(path,title,desc,body,og="og.png",depth=1):
    body=hero_wrap(path,body)
    up="../"*depth
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(short(desc))}">
<link rel="canonical" href="{SITE}/{path}">
<link rel="icon" href="{up}favicon.ico?v=3" sizes="48x48"><link rel="icon" href="{up}favicon.svg?v=3" type="image/svg+xml"><link rel="icon" href="{up}icon-192.png?v=3" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{up}apple-touch-icon.png?v=3"><link rel="alternate" type="application/rss+xml" title="내팔내본" href="{up}rss.xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="내팔내본">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}/{path}">
<meta property="og:image" content="{SITE}/{og}?v=4">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#D6304B">
{jsonld(path,title,desc)}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;900&display=swap">
<link rel="stylesheet" href="{up}css/style.css">
<script src="{up}js/outlink.js" defer></script>
<script>(function(){{var t;try{{t=localStorage.getItem("theme");}}catch(e){{}}if(t==="system")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");}})();</script>
</head>
<body>
<div class="wrap" style="padding-top:20px"><div class="topbar"><a class="brand" href="{up}">내팔<b>내본</b></a><nav class="nav" aria-label="메뉴"><a href="{up}"><span class="nav-ic" aria-hidden="true">🔮</span>사주 보기</a><a href="{up}gunghap.html"><span class="nav-ic" aria-hidden="true">💞</span>궁합 보기</a><a href="{up}{DDI_Y}/"{' aria-current="page"' if path[:4].isdigit() else ""}><span class="nav-ic" aria-hidden="true">{DDI_IC}</span>신년 운세</a><a href="{up}today/"{' aria-current="page"' if path.startswith("today") else ""}><span class="nav-ic" aria-hidden="true">☀️</span>오늘의 운세</a><a href="{up}tarot.html"><span class="nav-ic" aria-hidden="true">🃏</span>타로</a></nav></div></div>
<main class="seo"><div class="wrap">
{body}
<p class="foot-links"><a href="{up}">사주 보기</a> · <a href="{up}gunghap.html">궁합 보기</a> · <a href="{up}{DDI_Y}/">{DDI_Y} 띠별 운세</a> · <a href="{up}ilju/">60일주 풀이</a> · <a href="{up}gunghap-ddi/">띠 궁합</a> · <a href="{up}group.html">단톡방 궁합</a> · <a href="{up}character.html">사주 캐릭터</a> · <a href="{up}blog/">읽을거리</a> · <a href="{up}terms/">사주 용어 사전</a> · <a href="{up}guide.html">이용 안내</a> · <a href="{up}privacy.html">개인정보처리방침</a></p>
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

URLS=[("",1.0),("newyear.html",0.9),("group.html",0.9),("character.html",0.8),("gunghap.html",0.9),("tarot.html",0.8),("guide.html",0.3),("privacy.html",0.2)]

# ---------- 띠별 신년운세: tools/build_year.py (연도별, 매년 10월 자동 생성) ----------
def ddi_site():
    p=os.path.join(DATA,"site.json")
    return json.load(io.open(p,encoding="utf-8")) if os.path.exists(p) else {"ddi_years":[2027],"ddi_current":2027}
DDI=ddi_site(); DDI_Y=DDI["ddi_current"]; DDI_IC=ICON[(DDI_Y-4)%12]

# ---------- 사이트맵 ----------
def build_sitemap():
    from datetime import date
    today=date.today().isoformat()
    items="".join(f"<url><loc>{SITE}/{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>" for u,p in URLS)
    # 오늘의 운세(today/) 주소는 build_today.py가 매일 넣으므로 그대로 남김
    if os.path.exists("sitemap.xml"):
        items+="".join(re.findall(r"<url><loc>[^<]*/(?:today|blog)/[^<]*</loc>.*?</url>",io.open("sitemap.xml",encoding="utf-8").read()))   # 읽을거리(blog/)는 build_blog.py가 넣음
    io.open("sitemap.xml","w",encoding="utf-8",newline="\n").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{items}</urlset>\n')
    tidy_sitemap()
    print("sitemap 주소", len(URLS))
def tidy_sitemap(p="sitemap.xml"):
    """주소 하나에 한 줄씩 정리 (한 줄로 길게 붙어 있으면 네이버가 '형식이 올바르지 않음'으로 볼 때가 있음)"""
    s=io.open(p,encoding="utf-8").read()
    urls=re.findall(r"<url>.*?</url>",s,flags=re.S)
    io.open(p,"w",encoding="utf-8",newline="\n").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"\n".join(urls)+"\n</urlset>\n")

if __name__=="__main__":
    import sys
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
    import build_year
    for y in DDI["ddi_years"]: build_year.build_year(y,URLS)
    import build_more   # 60일주·띠 궁합 (build_more가 이 파일을 모듈로 다시 불러오므로 주소 목록은 합쳐 줌)
    build_more.build_ilju(); build_more.build_ddi_gunghap()
    import build_terms; build_terms.build_terms(URLS)
    URLS.extend(u for u in build_more.URLS if u not in URLS)
    build_sitemap()
    import emph_pages; emph_pages.run()   # 띠별 운세 문단 강조
