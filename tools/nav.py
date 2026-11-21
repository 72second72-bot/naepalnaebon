# -*- coding: utf-8 -*-
"""
상단 메뉴 (2026-11-08 운영자 B안: 큰 메뉴 5개 + 아래 줄 작은 탭)
  python tools/nav.py   → 손으로 쓴 HTML(index·gunghap·tarot 등)의 메뉴를 다시 씀
build_pages.page()도 같은 nav_html()을 써서 정적 페이지 메뉴가 똑같이 나온다. 메뉴를 바꾸려면 여기 MENU만 고친다.
"""
import io, os, re, json
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def year():
    try: return json.load(io.open(os.path.join(ROOT,"tools","data","site.json"),encoding="utf-8"))["ddi_current"]
    except Exception: return 2027

# (키, 아이콘, 큰 메뉴 이름, 큰 메뉴 주소, [(작은 탭 키, 이름, 주소, 새 기능?)])  주소의 {Y}는 신년운세 연도
MENU=[("saju","🔮","사주","",[("home","사주 보기","",0),("newyear","나의 신년운세","newyear.html",0),("char","사주 캐릭터","character.html",1),("mbti","MBTI × 사주","mbti.html",1),("ilju","60일주 풀이","ilju/",0),("terms","용어 사전","terms/",0)]),
      ("gh","💞","궁합","gunghap.html",[("gh","궁합 보기","gunghap.html",0),("group","우리 모임 궁합","group.html",1),("ddi","띠 궁합표","gunghap-ddi/",0)]),
      ("un","☀️","운세","today/",[("today","오늘의 운세","today/",0),("ddi","{Y} 띠별 운세","{Y}/",0),("rank","대박 나는 띠","{Y}/rank.html",0),("samjae","삼재띠","{Y}/samjae.html",0),("tojeong","토정비결","{Y}/tojeong.html",0)]),
      ("tarot","🃏","타로","tarot.html",[]),
      ("read","📚","읽을거리","blog/",[("blog","읽을거리","blog/",0),("guide","이용 안내","guide.html",0)])]

# 새 기능 'N' 표시를 이 날(한국 시간)부터 빼고 만듦 — 2026-11-16 민수님 작업판 답변 '12월 1일에 끄기'. js/sitebar.js NEW_UNTIL과 같은 날짜(그 전에 만든 페이지는 sitebar.js가 화면에서 숨김)
NEW_UNTIL="2026-12-01"
def show_new():
    from datetime import datetime, timedelta
    return (datetime.utcnow()+timedelta(hours=9)).strftime("%Y-%m-%d")<NEW_UNTIL

def where(path):
    """페이지 주소 → (큰 메뉴 키, 작은 탭 키)"""
    p=(path or "").lstrip("./")
    if p in ("","index.html"): return "saju","home"
    first=p.split("/")[0]
    simple={"newyear.html":("saju","newyear"),"character.html":("saju","char"),"mbti.html":("saju","mbti"),"ilju":("saju","ilju"),"terms":("saju","terms"),
            "gunghap.html":("gh","gh"),"group.html":("gh","group"),"gunghap-ddi":("gh","ddi"),"today":("un","today"),
            "tarot.html":("tarot",""),"blog":("read","blog"),"guide.html":("read","guide")}
    if first in simple: return simple[first]
    if first.isdigit():
        rest=p[len(first)+1:]
        return "un",{"rank.html":"rank","samjae.html":"samjae","tojeong.html":"tojeong"}.get(rest,"ddi")
    return "",""

# 블로그·인스타 동그라미 버튼 (2026-11-21 민수님 '탭 전환 때 블로그·인스타 버튼이 잠깐 사라졌다 나타남'):
# 예전엔 js/sitebar.js addInsta가 페이지를 그린 뒤 붙여서 첫 화면에 없었음 → 메뉴와 함께 HTML에 바로 넣음(sitebar.js는 이미 있으면 다시 안 붙임). 모양은 sitebar.js tsLink·igLink와 똑같이
TS_SVG='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.3 7.6h3.3a2.2 2.2 0 0 1 0 4.4H9.3zM9.3 12h3.8a2.3 2.3 0 0 1 0 4.6H9.3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
IG_SVG='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg>'
ICONS=('<a class="ts-ic" href="https://naepalnaebon.tistory.com" target="_blank" rel="noopener" title="티스토리 블로그 · 사주 이야기" aria-label="티스토리 블로그">'+TS_SVG+'</a>'
       '<a class="ig-ic" href="https://www.instagram.com/naepalnaebon_official/" target="_blank" rel="noopener" title="인스타그램 @naepalnaebon_official" aria-label="인스타그램 @naepalnaebon_official">'+IG_SVG+'</a>')

def nav_html(path,up="",Y=None):
    Y=Y or year(); top,sub=where(path); home=up or "./"
    u=lambda h:(up+h.replace("{Y}",str(Y))) if h else home
    CUR=' aria-current="page"'   # f-string 안에 역슬래시를 못 쓰는 파이썬 3.11(GitHub 자동 작업)용으로 밖에 둠 (2026-11-13)
    big="".join(f'<a href="{u(h)}"{CUR if k==top else ""}><span class="nav-ic" aria-hidden="true">{ic}</span>{t}</a>' for k,ic,t,h,_ in MENU)
    out=ICONS+f'<nav class="nav" aria-label="메뉴">{big}</nav>'
    subs=next((s for k,_,_,_,s in MENU if k==top),[])
    if subs:
        ON=' class="on" aria-current="page"'; NEW='<i class="new">N</i>' if show_new() else ''
        out+='<nav class="subnav" aria-label="세부 메뉴">'+"".join(f'<a href="{u(h)}"{ON if k==sub else ""}>{t.replace("{Y}",str(Y))}{NEW if n else ""}</a>' for k,t,h,n in subs)+'</nav>'
    return out

NAV_RE=re.compile(r'(?:<a class="ts-ic"[^>]*>.*?</a>)?(?:<a class="ig-ic"[^>]*>.*?</a>)?<nav class="nav" aria-label="메뉴">.*?</nav>(?:<nav class="subnav"[^>]*>.*?</nav>)?',re.S)
PAGES=["index.html","gunghap.html","tarot.html","newyear.html","group.html","mbti.html","guide.html","privacy.html"]

def run():
    Y=year(); n=0
    for f in PAGES:
        p=os.path.join(ROOT,f)
        if not os.path.exists(p): continue
        s=io.open(p,encoding="utf-8").read()
        t=NAV_RE.sub(lambda m:nav_html(f,"",Y),s,count=1)
        if t!=s: io.open(p,"w",encoding="utf-8",newline="\n").write(t); n+=1
    return n

if __name__=="__main__":
    print("메뉴 다시 씀:",run(),"쪽")
