# -*- coding: utf-8 -*-
"""
티스토리 홍보 글 준비 (2026-11-12 운영자 요청 '티스토리 블로그로 지속적으로 홍보', 주 3회 월·수·금)
  python tools/build_tistory.py      (build_blog.py가 끝에 자동으로 부름)
티스토리는 글쓰기 공식 API가 끊겨서, 여기서는 '올릴 글'만 만든다.
올리기는 운영자 크롬(로그인된 티스토리)에서 Claude가 tistory/latest.json을 읽어 붙여 넣고 발행한다.

- 재료: 읽을거리(blog)와 같은 share/weekly/*.json 카드뉴스 (build_blog.posts)
- 올리는 날(월·수·금)마다 아직 안 쓴 글 하나를 골라 tistory/plan.json에 기록(한 번 정하면 그대로)
  고르는 법: 그날 전까지 나온 글 중 가장 새 글, 바로 앞 글과 종류가 다르게, 순위표(rank)는 다른 글이 없을 때만
- 결과: tistory/posts/{날짜}.json(제목·본문 HTML·태그·카테고리) + tistory/latest.json(가장 최근 올릴 글)
        + tistory/index.html(사람이 복사해 붙여 넣는 화면, 검색 제외)
- 사이트와 똑같은 글이 두 곳에 있으면 검색에서 손해라서, 티스토리 글은 머리말·정리·사이트 안내를 붙여 다르게 쓴다
"""
import io, os, re, json, sys, html
from datetime import date, datetime, timedelta, timezone
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_blog as BL

ROOT=BL.ROOT; SITE=BL.SITE
OUT=os.path.join(ROOT,"tistory")
START=date(2026,11,13)          # 첫 글 (금)
DAYS={0,2,4}                     # 월·수·금
TIME="19:30"                     # 예약 발행 시각 (한국)
BATCH_N=12                       # 한 번에 예약 거는 글 수 (월·수·금 4주치)
CATEGORY={"tip":"사주 깨알정보","why":"그럴 만한 이유","real":"생활 사주 꿀팁","rank":"띠별·일간별 순위","week":"이번 주 띠별 운세","ilju":"60일주 이야기"}
INTRO={
 "tip":"사주 공부를 처음 하면 낯선 말이 많아요. 오늘은 알아 두면 운세 볼 때 훨씬 재밌어지는 이야기 하나를 쉽게 풀어 볼게요.",
 "why":"주변에 꼭 이런 사람 한 명씩 있지 않나요? 왜 그런지 생활 속 모습으로 먼저 보고, 마지막에 사주로는 어떻게 보는지 짧게 덧붙일게요.",
 "real":"사주는 거창한 예언보다 생활에서 써먹을 때 더 쓸모 있어요. 오늘은 바로 따라 해 볼 수 있는 생활 꿀팁을 모았어요.",
 "rank":"재미로 보는 오늘의 순위표예요. 내 띠(또는 내 일간)가 몇 위인지 찾아보고, 가볍게 하루 계획에 참고해 보세요.",
 "week":"이번 주 열두 띠의 흐름을 한눈에 정리했어요. 내 띠와 가족·친구 띠를 같이 찾아보세요.",
 "ilju":"사주에서 '나'를 가장 잘 보여 주는 건 태어난 날의 기둥, 일주예요. 60가지 일주를 하나씩 소개하고 있어요.",
}
BASE_TAGS=["사주","무료사주","운세","내팔내본"]

def kst_today():
    return (datetime.now(timezone.utc)+timedelta(hours=9)).date()

def load(path,default):
    try: return json.load(io.open(path,encoding="utf-8"))
    except Exception: return default

def plan_days(today):
    d=START; out=[]
    while d<=today:
        if d.weekday() in DAYS: out.append(d)
        d+=timedelta(days=1)
    return out

SKIP_KINDS={"week"}   # 이번 주 운세는 날짜가 지나면 의미가 없어서 블로그 예약 글로는 안 씀

def sub_kind(p):
    # 깨알정보는 용어(tip·term)와 띠 궁합(tip·ddi)을 다른 종류로 봐서 골고루 섞음
    if p["kind"]=="tip": return "tip_ddi" if "궁합" in p["cap"].split(chr(10))[0] else "tip_term"
    return p["kind"]

def pick(cands,used,recent):
    """recent: 최근에 고른 종류(sub_kind) 목록. 가장 덜 쓴 종류에서 가장 새 글을 고름. 순위표는 다른 글이 없을 때만"""
    if isinstance(recent,str) or recent is None: recent=[recent] if recent else []
    pool=[p for p in cands if p["slug"] not in used and p["kind"] not in SKIP_KINDS]
    main=[p for p in pool if p["kind"]!="rank"] or pool
    if not main: return None
    win=recent[-5:]
    def key(p):
        k=sub_kind(p)
        last=max([i for i,x in enumerate(win) if x==k],default=-1)
        return (win.count(k), last, -p["date"].toordinal())
    return min(main,key=key)

def absolutize(h):
    # 읽을거리 본문의 상대 주소(../xxx)를 사이트 전체 주소로
    return re.sub(r'href="\.\.(/[^"]*)"',lambda m:f'href="{SITE}{m.group(1)}" target="_blank"',h)


# ---------- 본문 만들기 (2026-11-13 검토 반영: 쿠팡 고지·사이트 홍보 문단 빼기, 인스타 문구 든 카드 그림 빼기, FAQ 질문 살리기, 중복 문장 빼기, 종류별 머리말·맺음말·링크·태그) ----------
def strip(h): return html.unescape(re.sub(r"<[^>]+>","",h)).strip()
def norm(t): return re.sub(r"[\s\W_]+","",t or "")
esc=html.escape
SKIP_H2=re.compile(r"다른|같은|함께 보면|목록|더 보기|행운|쿠팡")
SKIP_P=re.compile(r"쿠팡|파트너스|수수료|생년월일\S*\s*(모두\s*)?넣으면|무료로 확인|무료로 볼 수|무료로 보기|프로필 링크|태그해|저장해|댓글")
EMOJI=re.compile("[\U0001F000-\U0001FAFF☀-➿️⃣]")

def core_title(title):
    t=EMOJI.sub("",title)
    t=re.sub(r"^(사주|궁합) 깨알정보 #\d+\s*|^60일주 시리즈 #\d+\s*","",t).strip()
    return re.sub(r"\s+"," ",t)

def page_sections(rel,dup="",limit=2200):
    """사이트 풀이 페이지(main 안)에서 h2 묶음마다 문단을 가져옴. FAQ의 h3 질문도 살림."""
    f=os.path.join(ROOT,rel.lstrip("/"))
    if f.endswith("/"): return ""
    try: t=io.open(f,encoding="utf-8").read()
    except Exception: return ""
    m=re.search(r"<main[^>]*>(.*)</main>",t,re.S); t=m.group(1) if m else t
    out=[]; n=0; dupn=norm(dup)
    for part in re.split(r"<h2[^>]*>",t)[1:]:
        h,_,rest=part.partition("</h2>"); h=strip(EMOJI.sub("",h)).strip()
        if not h or SKIP_H2.search(h): continue
        rest=re.split(r'<(?:div|p|section|aside)[^>]*class="[^"]*(?:seo-cta|luck|ls-|cp-)',rest)[0]   # 사이트 안내·행운템 상자 앞까지만
        items=[]; cnt=0
        for tag,x in re.findall(r"<(h3|p|li)[^>]*>(.*?)</\1>",rest,re.S):
            x=strip(x)
            if not x or SKIP_P.search(x): continue
            if tag=="h3":
                items.append(f"<p><b>{esc(x)}</b></p>"); continue
            if x.startswith(h): x=x[len(h):].lstrip(" ,:")          # '쉽게 말하면' 소제목 + '쉽게 말하면 …' 문단
            if dupn and norm(x).startswith(dupn[:24]):               # 위 '한눈에 정리'와 같은 첫 문장은 빼기
                parts=re.split(r"(?<=[.요])\s+",x,maxsplit=1)
                x=parts[1] if len(parts)>1 else ""
            if len(x)<=12: continue
            items.append(f"<p>{esc(x)}</p>"); cnt+=1; n+=len(x)
            if cnt>=4: break
        while items and items[-1].startswith("<p><b>"): items.pop()   # 답 없는 질문 꼬리 없애기
        if cnt: out.append(f"<h3>{esc(h)}</h3>"+"".join(items))
        if n>limit: break
    return "\n".join(out)

DDI_FILES=None
def ddi_names(title):
    core=core_title(title)
    names=re.findall(r"(\S+?)띠",core.split("궁합")[0])
    if "끼리" in core and len(names)==1: names=names*2
    return names

def ddi_page(title):
    global DDI_FILES
    if DDI_FILES is None:
        DDI_FILES={}
        d=os.path.join(ROOT,"gunghap-ddi")
        for fn in os.listdir(d) if os.path.isdir(d) else []:
            if not fn.endswith(".html") or fn=="index.html": continue
            t=re.search(r"<title>([^<]*)",io.open(os.path.join(d,fn),encoding="utf-8").read())
            if t: DDI_FILES[fn]=re.findall(r"(\S+?)띠",t.group(1).split("궁합")[0])
    names=ddi_names(title)
    for fn,ns in DDI_FILES.items():
        if set(ns)==set(names) and ns: return "/gunghap-ddi/"+fn
    return ""

def data_items(name):
    d=load(os.path.join(ROOT,"tools","data",name),{})
    return d.get("items",[]) if isinstance(d,dict) else []

def blog_title(p,title):
    t=core_title(title); k=sub_kind(p)
    if k=="tip_term": return f"{t}, 사주에서 무슨 의미일까? 쉽게 정리"
    if k=="tip_ddi": return f"{t}, 잘 맞을까? 띠 궁합 쉽게 보기"
    if k=="ilju": return f"{t} 성격·연애·재물운 정리 (60일주 이야기)"
    if k=="why": return f"{t} | 심리로 보는 사주"
    if k=="real": return f"{t} | 생활 사주 꿀팁"
    if k=="rank": return re.sub(r"^\d+월 \d+일 오늘의 순위표\s*·\s*","",t)+" (재미로 보는 순위)"
    return t

def find_item(name,title,cap):
    for x in data_items(name):
        hk=norm(x.get("hook",""))
        if hk and (hk==norm(title) or hk in norm(cap)): return x
    return None

INTRO2={
 "tip_term":"사주 풀이를 보다 보면 낯선 말이 자주 나와요. 오늘은 그중 하나를 쉬운 말로 풀어 볼게요.",
 "tip_ddi":"태어난 해의 띠만으로도 두 사람이 어떤 사이인지 대략 볼 수 있어요. 오늘은 이 두 띠가 만나면 어떤지 쉽게 정리해 볼게요.",
 "why":"주변에 꼭 이런 사람 한 명씩 있지 않나요? 왜 그런지 생활 속 모습으로 먼저 보고, 마지막에 사주로는 어떻게 보는지 짧게 덧붙일게요.",
 "real":"사주는 거창한 예언보다 생활에서 써먹을 때 더 쓸모 있어요. 오늘은 바로 따라 해 볼 수 있는 생활 꿀팁을 모았어요.",
 "ilju":"사주에서 '나'를 가장 잘 보여 주는 건 태어난 날의 기둥, 일주예요. 60가지 일주를 하나씩 소개하고 있어요.",
 "rank":"재미로 보는 순위표예요. 내 띠(또는 내 일간)가 몇 위인지 찾아보세요.",
}
OUTRO={
 "tip_term":"이 기운이 내 사주에도 있는지, 있다면 어느 자리에 있는지는 사람마다 달라요. 생년월일만 넣으면 가입 없이 무료로 내 사주 여덟 글자와 풀이를 볼 수 있어요.",
 "tip_ddi":"띠 궁합은 태어난 해 하나만 본 큰 그림이에요. 실제 궁합은 태어난 날(일주)끼리의 관계가 더 중요해서, 두 사람 생년월일을 넣으면 훨씬 자세하게 볼 수 있어요.",
 "why":"같은 상황에서도 반응이 다른 건 타고난 기운의 비율이 달라서예요. 내 사주에 어떤 기운이 많은지 생년월일만 넣으면 가입 없이 무료로 볼 수 있어요.",
 "real":"사람마다 잘 맞는 방법은 타고난 기운에 따라 달라요. 내 사주에 어떤 기운이 많은지 생년월일만 넣으면 가입 없이 무료로 볼 수 있어요.",
 "ilju":"내 일주가 무엇인지 모르겠다면 생년월일만 넣어 보세요. 가입 없이 무료로 내 일주와 사주 여덟 글자, 올해·내년 흐름까지 볼 수 있어요.",
 "rank":"순위는 띠나 일간처럼 큰 묶음으로 본 재미예요. 같은 띠라도 태어난 달·날·시에 따라 꽤 달라요. 생년월일만 넣으면 무료로 내 사주를 볼 수 있어요.",
}
CTA2={
 "tip_term":[("terms/","📖 사주 용어 사전 전체 보기"),("","🔮 내 사주 무료로 보기")],
 "tip_ddi":[("gunghap.html","💞 두 사람 생년월일로 궁합 보기"),("gunghap-ddi/","🐾 12띠 궁합표 전체 보기"),("","🔮 내 사주 무료로 보기")],
 "why":[("","🔮 내 타고난 기운 무료로 보기"),("gunghap.html","💞 그 사람과 궁합 보기")],
 "real":[("","🔮 내 사주 무료로 보기"),("newyear.html","🎍 나만의 신년운세")],
 "ilju":[("ilju/","🔮 60일주 풀이 전체 보기"),("","🔮 내 일주 무료로 찾기")],
 "rank":[("today/","☀️ 오늘의 띠별 운세"),("","🔮 띠보다 정확한 내 사주")],
}
TOPIC=[("연애","연애심리"),("썸","썸"),("고백","고백"),("헤어","이별"),("돈","돈관리"),("월급","월급관리"),("퇴사","퇴사"),("회사","직장생활"),
       ("답장","연락"),("거절","인간관계"),("부탁","인간관계"),("화나","감정표현"),("혼자","혼자만의시간"),("사주 볼 때","사주보는법")]
DROP_TAGS={"공감","그럴만한이유","생활사주꿀팁","현실조언","생활꿀팁","깨알정보","사주깨알정보","궁합깨알정보","60일주시리즈"}

def topic_tags(p,title):
    k=sub_kind(p); c=core_title(title); t=[]
    if k=="tip_ddi":
        ns=ddi_names(title)
        if len(ns)==2 and ns[0]==ns[1]: t+=[f"{ns[0]}띠궁합","같은띠궁합"]
        elif len(ns)==2: t+=[f"{ns[0]}띠{ns[1]}띠궁합",f"{ns[0]}띠궁합",f"{ns[1]}띠궁합"]
        t.append("띠궁합")
    elif k=="tip_term":
        w=c.replace(" 뜻","").strip(); t+=[w,f"{w}뜻"]
    elif k=="ilju":
        w=c.strip(); t+=[w,f"{w}성격","일주"]
    else:
        t+=[tg for kw,tg in TOPIC if kw in c]
        if k=="why": t.append("심리")
    return t

def clean_body(body):
    body=absolutize(body).replace(' class="bl-list"','')
    body=re.sub(r"<p>(?:(?!</p>).)*naepalnaebon\.vercel\.app(?:(?!</p>).)*</p>","",body,flags=re.S)   # '📖 12띠 궁합표: 주소' 같은 인스타용 주소 줄
    body=re.sub(r"<p>(?:(?!</p>).)*매주 (?:(?!</p>).)*</p>","",body,flags=re.S)
    body=re.sub("<li>\\s*\\d️?⃣\\s*","<li>",body)                                            # 1️⃣ 같은 숫자 이모지(목록 점과 겹침)
    return body.strip()

# 사이트 실행 화면 (2026-11-13 운영자 '실행 화면도 같이 보여 줘야 흥미가 생기지'): img/blog/*.jpg = 휴대폰 화면 캡처(예시 '하늘·바다'), 글 주제에 맞게 1~2장
SHOT={
 "home":("사주 보기 첫 화면","이름과 생년월일만 넣으면 돼요. 가입도 앱 설치도 없어요.",""),
 "saju_top":("사주 결과 첫 화면","사주 여덟 글자, 나의 사주 캐릭터, 이번 달 연애·일·건강 운이 한 장에 나와요.",""),
 "saju_sinsal":("나의 신살 카드","내 사주에 있는 도화살·역마살·화개살 같은 특별한 기운이 어느 기둥에 있는지 카드로 보여 줘요.",""),
 "saju_daeun":("인생 운 흐름 그래프","10년마다 바뀌는 큰 흐름(대운)을 그래프로 볼 수 있어요.",""),
 "saju_month":("한눈에 보는 월별 운","이번 달부터 내년 12월까지 연애·일재물·건강 운을 달마다 색으로 보여 줘요.",""),
 "gh_top":("궁합 결과 첫 화면","두 사람 생년월일로 궁합 점수, 커플 유형, 영역별 궁합이 나와요.","gunghap.html"),
 "gh_chem":("두 사람 케미 그래프","성격·생활·대화·돈·감정·띠 여섯 가지 케미를 그래프로 보여 줘요.","gunghap.html"),
 "gh_life":("생활 궁합 카드","대화 방식·돈 관리·감정 표현을 두 사람 유형으로 나눠 보여 줘요.","gunghap.html"),
 "gh_date":("데이트하기 좋은 날","앞으로 한 달 반 중 두 사람에게 좋은 날을 골라 줘요.","gunghap.html"),
 "group_top":("우리 모임 궁합","친구 3~8명을 넣으면 모임 점수와 찰떡·티격태격 콤비가 나와요.","group.html"),
}
SINSAL_WORDS=("살","귀인","백호","괴강","양인","현침","공망","고신","과숙")
def pick_shots(p,title):
    k=sub_kind(p); c=core_title(title)
    if k=="tip_ddi": return ["gh_top","gh_chem"]
    if k=="tip_term":
        if any(w in c for w in SINSAL_WORDS): return ["saju_top","saju_sinsal"]
        if "대운" in c or "세운" in c: return ["saju_top","saju_daeun"]
        return ["saju_top","saju_month"]
    if k=="ilju": return ["saju_top","saju_sinsal"]
    if k=="why":
        if any(w in c for w in ("연애","썸","고백","답장","연락")): return ["saju_top","gh_top"]
        return ["saju_top","saju_sinsal"]
    if k=="real":
        if any(w in c for w in ("썸","연애","결혼","연락","고백")): return ["gh_top","gh_date"]
        if any(w in c for w in ("돈","월급","퇴사","이사","계약","번아웃")): return ["saju_top","saju_month"]
        return ["saju_top","saju_daeun"]
    if k=="rank": return ["saju_top"]
    return ["saju_top"]
def shots_html(p,title):
    out=[]
    for n in pick_shots(p,title):
        if not os.path.exists(os.path.join(ROOT,"img","blog",n+".jpg")): continue
        t,d,u=SHOT[n]
        out.append(f'<h3>{esc(t)}</h3><p>{esc(d)}</p><p style="text-align:center"><a href="{SITE}/{u}" target="_blank"><img src="{SITE}/img/blog/{n}.jpg" alt="내팔내본 {esc(t)} 화면" style="width:100%;max-width:420px;border-radius:18px"></a></p>')
    if out: out.append('<p style="color:#888;font-size:13px">화면 속 이름(하늘·바다)과 생년월일은 예시예요.</p>')
    return "\n".join(out)

# 카드뉴스 넘겨 보기 (2026-11-14 운영자 '인스타용 카드는 옆으로 슬라이드해서 넘길 수 있게'):
# 인라인 스타일만으로도 휴대폰에서 손가락으로 밀어 넘기는 줄(scroll-snap) + 스킨 CSS·JS(tools/data/tistory_skin.css·tistory_skin.js)가 있으면 PC 화살표·'1 / N' 표시
SLIDE_BOX='display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:4px 2px 12px;margin:0 0 6px'
SLIDE_ONE='flex:0 0 86%;max-width:440px;scroll-snap-align:center;margin:0'
# 카드 번호 가리기 (2026-11-14): 인스타 안내 마지막 장을 빼서 '8/9'로 끝나던 것 → 번호가 찍힌 띠만 잘라 보여 줌(그림 파일은 그대로)
# 1080×1350 기준 잘라 낼 높이: 꿀팁(real)은 위 130(로고·번호), 그럴 만한 이유(why)는 아래 140(로고·번호), 깨알정보·일주·주간(build_weekly foot)은 아래 96(빨간 띠)
CROP={"real":("t",130),"why":("b",140),"tip":("b",96),"ilju":("b",96),"week":("b",96)}
def card_img(x,alt,kind):
    c=CROP.get(kind)
    if not c:
        return f'<img src="{SITE}/{x}" alt="{alt}" style="width:100%;display:block;border-radius:14px">'
    side,h=c; top=f"margin-top:-{h/1080*100:.3f}%;" if side=="t" else ""
    return (f'<div style="overflow:hidden;border-radius:14px;aspect-ratio:1080/{1350-h}">'
            f'<img src="{SITE}/{x}" alt="{alt}" style="width:100%;display:block;{top}"></div>')
def slide_html(cards,ct,kind=""):
    if len(cards)<=1:
        return "\n".join(f'<p style="text-align:center"><img src="{SITE}/{x}" alt="{esc(ct)} {i+1}" style="width:100%;max-width:540px;border-radius:14px"></p>' for i,x in enumerate(cards))
    items="".join(f'<div class="np-sl" style="{SLIDE_ONE}">{card_img(x,esc(ct)+" "+str(i+1)+"/"+str(len(cards)),kind)}</div>' for i,x in enumerate(cards))
    hint=f'<p class="np-slide-hint" style="text-align:center;color:#C2185B;font-weight:700;font-size:14px;margin:0 0 8px">👉 옆으로 넘겨 보세요</p>'
    return hint+f'<div class="np-slide" style="{SLIDE_BOX}">{items}</div>'

def make(p,day):
    title,desc,body,tags=BL.parse(p)
    k=sub_kind(p); ct=core_title(title)
    url=f"{SITE}/blog/{p['slug']}.html"
    # 카드뉴스 그림 (2026-11-13 운영자 '표지에 넘겨 보라는데 한 장뿐'): 모든 장을 차례로, 마지막 장('프로필 링크·태그' 인스타 안내)만 뺌
    cards=p["imgs"][:-1] if p["kind"]!="rank" and len(p["imgs"])>2 else p["imgs"]
    cover=slide_html(cards,ct,p["kind"])
    body=clean_body(body)
    summary=body; detail=""; lead=""
    if k=="why":
        it=find_item("why_texts.json",title,p["cap"])
        if it:
            lead=f'<p><b>{esc(it.get("sub",""))}</b></p>' if it.get("sub") else ""
            summary="<ol>"+"".join(f'<li><b>{esc(t["name"])}</b></li>' for t in it.get("types",[]))+"</ol>"
            detail='<p>아래는 카드뉴스에 담았던 말을 그대로 옮겼어요. 친구에게 말하듯 편하게 읽어 주세요.</p>'
            for i,t in enumerate(it.get("types",[])):
                detail+=f'<h3>{i+1}. {esc(t["name"])}</h3><blockquote><p>{esc(t["desc"])}</p><p>“{esc(t["say"])}”</p></blockquote>'
            if it.get("saju"):
                detail+="<h3>사주로 보면</h3><ul>"+"".join(f"<li><b>{esc(a)}</b> — {esc(b)}: {esc(c)}</li>" for a,b,c in it["saju"])+"</ul>"
    elif k=="real":
        it=find_item("real_texts.json",title,p["cap"])
        if it:
            sl=[(list(x)+["",[]])[:3] for x in it.get("slides",[])]
            summary="<ol>"+"".join(f"<li><b>{esc(t)}</b></li>" for t,_,_ in sl)+"</ol>"
            detail='<p>아래는 카드뉴스에 담았던 말을 그대로 옮겼어요. 친구에게 말하듯 편하게 읽어 주세요.</p>'
            for t,sub,items in sl:
                detail+=f"<h3>{esc(t)}</h3>"+(f"<p>{esc(sub)}</p>" if sub else "")+"<ul>"+"".join(f"<li>{esc(x)}</li>" for x in items)+"</ul>"
    elif k in("tip_term","tip_ddi","ilju"):
        urls=[u for u in BL.URL.findall(p["cap"]) if u and u.endswith(".html")]
        rel=urls[0] if urls else (ddi_page(title) if k=="tip_ddi" else "")
        first=strip(re.sub(r"<br>"," ",summary)).split("\n")[0]
        sec=page_sections(rel,dup=first) if rel else ""
        if sec: detail=sec+f'<p>👉 <a href="{SITE}{rel}" target="_blank">사이트에서 전체 풀이 보기</a></p>'
        if k=="tip_ddi":
            m=re.search(r"(\d+)점",ct)
            if m:
                pair=re.sub(r"\s*\d+점.*$","",ct)   # 파이썬 3.11은 f-string 안에 역슬래시를 못 씀
                summary=f'<p><b>{esc(pair)}</b>은 100점 만점에 <b>{m.group(1)}점</b>이에요.</p>'+summary
    cta="".join(f'<li><a href="{SITE}/{u}" target="_blank">{esc(t)}</a></li>' for u,t in CTA2.get(k,BL.CTA.get(p["kind"],[])))
    tg=[t for t in tags if t!="내팔내본" and t not in DROP_TAGS]
    alltags=list(dict.fromkeys(topic_tags(p,title)+tg+BASE_TAGS))[:10]
    parts=[f'<p>{INTRO2.get(k,INTRO.get(p["kind"],""))}</p>',cover,lead,"<h2>한눈에 정리</h2>",summary]
    if detail: parts+=["<h2>조금 더 자세히</h2>",detail]
    sh=shots_html(p,title)
    if sh: parts+=["<h2>내팔내본에서 직접 보면 이렇게 나와요</h2>",sh]
    parts+=["<h2>내 사주로 더 알아보기</h2>",f"<p>{OUTRO.get(k,OUTRO['rank'])}</p>",f"<ul>{cta}</ul>",
            f'<p style="color:#888;font-size:13px">이 글은 내팔내본 <a href="{url}" target="_blank">읽을거리</a>를 블로그용으로 다시 정리한 글이에요. 사주는 재미와 참고로만 봐 주세요.</p>']
    h="\n".join(x for x in parts if x)
    return {"day":day.isoformat(),"slug":p["slug"],"kind":p["kind"],"title":blog_title(p,title),"category":CATEGORY[p["kind"]],
            "tags":alltags,"html":h,"source":url,
            # 대표 이미지(목록 썸네일, 2026-11-13): 바깥 주소 그림은 티스토리가 썸네일로 못 잡아서 발행 창 '대표이미지'에 표지 카드를 올림
            "thumb":f"{SITE}/{cards[0]}" if cards else f"{SITE}/img/blog/home.jpg"}

PAGE='''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>티스토리 올릴 글 | 내팔내본</title>
<style>body{{font-family:Pretendard,system-ui,sans-serif;margin:0;background:#FBF8F8;color:#1C2438}}main{{max-width:860px;margin:0 auto;padding:20px 16px 60px}}
h1{{font-size:22px}}.card{{background:#fff;border-radius:16px;box-shadow:0 4px 16px rgba(28,36,56,.07);padding:16px;margin:14px 0}}
.k{{color:#D6304B;font-weight:800;font-size:13px}}.row{{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}}
button{{border:0;border-radius:99px;padding:7px 14px;font-weight:800;background:linear-gradient(135deg,#E5484D,#C2185B);color:#fff;cursor:pointer}}
textarea{{width:100%;height:110px;font-size:12px;border:1px solid #eee;border-radius:10px}}.pv{{border-top:1px dashed #eee;margin-top:10px;padding-top:6px;max-height:420px;overflow:auto}}
.pv img{{max-width:240px!important}}details summary{{cursor:pointer;font-weight:700}}small{{color:#888}}</style></head><body><main>
<h1>📝 티스토리 올릴 글</h1><p><small>월·수·금 저녁 {time}에 한 편씩, 여러 편을 묶어 티스토리 ‘예약 발행’으로 걸어 둬요(묶음: tistory/batch.json). 맨 위가 가장 늦은 날짜예요. 티스토리 글쓰기에서 오른쪽 위 ‘기본모드’를 <b>HTML</b>로 바꾼 뒤 본문을 붙여 넣으세요. 이 페이지는 검색에 나오지 않아요.</small></p>
{cards}
</main><script>
document.querySelectorAll("button[data-c]").forEach(b=>b.onclick=async()=>{{const t=document.getElementById(b.dataset.c).value;try{{await navigator.clipboard.writeText(t);b.textContent="복사했어요 ✓";}}catch(e){{prompt("복사하세요",t);}}}});
</script></body></html>'''

def card(x,i,open_):
    e=html.escape
    return f'''<div class="card"><p class="k">{x["day"]} · {e(x["category"])}{f" · 예약 {TIME}" if x["day"]>kst_today().isoformat() else ""}</p>
<div class="row"><b>{e(x["title"])}</b></div>
<textarea id="t{i}" hidden>{e(x["title"])}</textarea><textarea id="g{i}" hidden>{e(",".join(x["tags"]))}</textarea>
<div class="row"><button data-c="t{i}">제목 복사</button><button data-c="h{i}">본문 HTML 복사</button><button data-c="g{i}">태그 복사</button><small>카테고리: {e(x["category"])}</small></div>
<details{" open" if open_ else ""}><summary>본문 보기</summary><textarea id="h{i}" readonly>{e(x["html"])}</textarea><div class="pv">{x["html"]}</div></details></div>'''

def run():
    os.makedirs(os.path.join(OUT,"posts"),exist_ok=True)
    allp=BL.posts()
    plan=load(os.path.join(OUT,"plan.json"),[])
    done={x["day"] for x in plan}; used={x["slug"] for x in plan}
    by0={q["slug"]:q for q in allp}
    prev=[sub_kind(by0[x["slug"]]) for x in sorted(plan,key=lambda x:x["day"]) if x["slug"] in by0]
    for d in plan_days(kst_today()+timedelta(days=3)):   # 다가오는 올릴 날 글도 미리 준비(사흘 앞까지)
        if d.isoformat() in done: continue
        p=pick([q for q in allp if q["date"]<d],used,prev)
        if not p: continue
        plan.append({"day":d.isoformat(),"slug":p["slug"],"kind":p["kind"]}); used.add(p["slug"]); prev.append(sub_kind(p))
    plan.sort(key=lambda x:x["day"])
    json.dump(plan,io.open(os.path.join(OUT,"plan.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    by={q["slug"]:q for q in allp}; made=[]
    for x in plan:
        p=by.get(x["slug"])
        if not p: continue
        m=make(p,date.fromisoformat(x["day"])); made.append(m)
        json.dump(m,io.open(os.path.join(OUT,"posts",x["day"]+".json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    made.sort(key=lambda m:m["day"],reverse=True)
    today=kst_today().isoformat()
    cur=[m for m in made if m["day"]<=today] or made[-1:]
    if cur: json.dump(cur[0],io.open(os.path.join(OUT,"latest.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    cards="".join(card(m,i,False) for i,m in enumerate(made[:40])) or "<p>아직 준비된 글이 없어요.</p>"
    io.open(os.path.join(OUT,"index.html"),"w",encoding="utf-8",newline="\n").write(PAGE.format(cards=cards,time=TIME))
    return len(made)

def next_days(start,n):
    d=start; out=[]
    while len(out)<n:
        if d.weekday() in DAYS: out.append(d)
        d+=timedelta(days=1)
    return out

def batch(n=BATCH_N):
    """예약 발행 묶음 (2026-11-12 운영자: '여러 개 만들어서 예약 발행으로 걸어 두기, 다 올라갈 때쯤 다시 물어봐')
    지난 묶음 다음 날(또는 내일)부터 올리는 날 n개에 글을 정해 tistory/batch.json으로 낸다.
    이미 정해진 날(plan.json)은 그대로 두고, 빈 날은 지금까지 나온 글 중 안 쓴 글을 고른다."""
    today=kst_today()
    hist=load(os.path.join(OUT,"batches.json"),[])
    now=datetime.now(timezone.utc)+timedelta(hours=9)
    start=today if now.hour<17 else today+timedelta(days=1)   # 오후 5시 전이면 오늘 저녁 글도 예약
    if hist: start=max(start,date.fromisoformat(hist[-1]["last"])+timedelta(days=1))
    days=next_days(start,n)
    allp=BL.posts(); by={q["slug"]:q for q in allp}
    plan=load(os.path.join(OUT,"plan.json"),[])
    pd={x["day"]:x for x in plan}; used={x["slug"] for x in plan}
    prev=[sub_kind(by[x["slug"]]) for x in sorted(plan,key=lambda x:x["day"]) if x["day"]<days[0].isoformat() and x["slug"] in by]
    for d in days:
        k=d.isoformat()
        if k in pd:
            if pd[k]["slug"] in by: prev.append(sub_kind(by[pd[k]["slug"]]))
            continue
        p=pick([q for q in allp if q["date"]<=today],used,prev)
        if not p: break
        pd[k]={"day":k,"slug":p["slug"],"kind":p["kind"]}; used.add(p["slug"]); prev.append(sub_kind(p))
    plan=sorted(pd.values(),key=lambda x:x["day"])
    json.dump(plan,io.open(os.path.join(OUT,"plan.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    posts=[]
    for d in days:
        x=pd.get(d.isoformat())
        if not x or x["slug"] not in by: continue
        m=make(by[x["slug"]],d); m["publish_at"]=f'{m["day"]} {TIME}'; posts.append(m)
    if not posts: print("예약할 글이 없어요"); return 0
    out={"made":today.isoformat(),"first":posts[0]["day"],"last":posts[-1]["day"],"time":TIME,"count":len(posts),"posts":posts}
    json.dump(out,io.open(os.path.join(OUT,"batch.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    hist.append({k:out[k] for k in ("made","first","last","count")})
    json.dump(hist,io.open(os.path.join(OUT,"batches.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    run()
    print(f"예약 묶음 {len(posts)}편: {out['first']} ~ {out['last']} {TIME}")
    for m in posts: print(" ",m["publish_at"],m["category"],"|",m["title"])
    return len(posts)

def batch_rebuild():
    """마지막 묶음(batches.json 끝)의 날짜·글은 그대로 두고 batch.json 본문만 지금 규칙으로 다시 만듦 (예약 글 고쳐 넣을 때)"""
    hist=load(os.path.join(OUT,"batches.json"),[])
    if not hist: print("묶음 기록 없음"); return 0
    first,last=hist[-1]["first"],hist[-1]["last"]
    plan=load(os.path.join(OUT,"plan.json"),[]); by={q["slug"]:q for q in BL.posts()}
    posts=[]
    for x in plan:
        if first<=x["day"]<=last and x["slug"] in by:
            m=make(by[x["slug"]],date.fromisoformat(x["day"])); m["publish_at"]=f'{m["day"]} {TIME}'; posts.append(m)
    old=load(os.path.join(OUT,"batch.json"),{})
    out={"made":old.get("made",first),"rebuilt":kst_today().isoformat(),"first":first,"last":last,"time":TIME,"count":len(posts),"posts":posts}
    json.dump(out,io.open(os.path.join(OUT,"batch.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    run(); print("묶음 다시 만듦",len(posts),"편",first,"~",last); return len(posts)

def auto(days_before=3):
    """GitHub 자동 작업(tistory_batch.yml)이 매일 부름 (2026-11-13: send_later 알림이 '접근 거부'로 실패한 적이 있어 예비 장치로).
    마지막 묶음이 티스토리에 예약까지 걸렸고(scheduled) 마지막 글까지 사흘 이하로 남았으면 다음 12편을 만들고
    tistory/new_batch.md(이슈 본문)를 남김 → 워크플로가 커밋하고 GitHub 이슈로 운영자에게 알림."""
    hist=load(os.path.join(OUT,"batches.json"),[])
    if not hist: print("묶음 기록 없음"); return 0
    last=hist[-1]
    if not last.get("scheduled"):
        print("마지막 묶음이 아직 예약 안 됨 → 새 묶음 안 만듦:",last["first"],"~",last["last"]); return 0
    if kst_today() < date.fromisoformat(last["last"])-timedelta(days=days_before):
        print("아직 여유 있음:",last["last"]); return 0
    n=batch(BATCH_N)
    if not n: return 0
    b=load(os.path.join(OUT,"batch.json"),{})
    lines=[f"- {m['publish_at']} · {m['category']} · {m['title']}" for m in b.get("posts",[])]
    body=f"""티스토리 예약 글이 곧 다 올라가요(마지막 {last['last']}). 다음 {n}편({b['first']} ~ {b['last']}, 월·수·금 {TIME})을 만들어 두었어요.

{chr(10).join(lines)}

**예약을 걸려면** Claude(내팔내본 세션)에게 \"티스토리 새 묶음 예약 걸어줘\"라고 말해 주세요. 운영자 PC 크롬에 티스토리 로그인이 되어 있어야 해요.
미리 보기: https://naepalnaebon.vercel.app/tistory/
"""
    io.open(os.path.join(OUT,"new_batch.md"),"w",encoding="utf-8").write(body)
    print("새 묶음",n,"편 → tistory/new_batch.md"); return n

def mark_scheduled():
    hist=load(os.path.join(OUT,"batches.json"),[])
    if hist: hist[-1]["scheduled"]=True; json.dump(hist,io.open(os.path.join(OUT,"batches.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1); print("예약 완료 표시:",hist[-1]["first"],"~",hist[-1]["last"])

if __name__=="__main__":
    if len(sys.argv)>1 and sys.argv[1]=="auto":
        auto()
    elif len(sys.argv)>1 and sys.argv[1]=="mark-scheduled":
        mark_scheduled()
    elif len(sys.argv)>1 and sys.argv[1]=="batch-rebuild":
        batch_rebuild()
    elif len(sys.argv)>1 and sys.argv[1]=="batch":
        batch(int(sys.argv[2]) if len(sys.argv)>2 else BATCH_N)
    else:
        print("티스토리 글",run(),"편")
