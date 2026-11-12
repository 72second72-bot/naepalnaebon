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


# ---------- 본문 보강: 카드뉴스 글이 짧아서 원래 문장 데이터·사이트 풀이 페이지에서 가져와 채움 ----------
def strip(h): return html.unescape(re.sub(r"<[^>]+>","",h)).strip()
def norm(t): return re.sub(r"[\s\W_]+","",t or "")
SKIP_H2=re.compile(r"다른|같은|함께 보면|목록|더 보기")

def page_sections(rel,limit=1600):
    f=os.path.join(ROOT,rel.lstrip("/"))
    if f.endswith("/"): return ""
    try: t=io.open(f,encoding="utf-8").read()
    except Exception: return ""
    m=re.search(r"<main[^>]*>(.*)</main>",t,re.S); t=m.group(1) if m else t
    out=[]; n=0
    for part in re.split(r"<h2[^>]*>",t)[1:]:
        h,_,rest=part.partition("</h2>"); h=strip(h)
        if not h or SKIP_H2.search(h): continue
        ps=[strip(x) for x in re.findall(r"<(?:p|li)[^>]*>(.*?)</(?:p|li)>",rest,re.S)]
        ps=[x for x in ps if len(x)>12][:3]
        if not ps: continue
        blk=f"<h3>{html.escape(h)}</h3>"+"".join(f"<p>{html.escape(x)}</p>" for x in ps)
        out.append(blk); n+=sum(len(x) for x in ps)
        if n>limit: break
    return "\n".join(out)

DDI_FILES=None
def ddi_page(title):
    global DDI_FILES
    if DDI_FILES is None:
        DDI_FILES={}
        d=os.path.join(ROOT,"gunghap-ddi")
        for fn in os.listdir(d) if os.path.isdir(d) else []:
            if not fn.endswith(".html") or fn=="index.html": continue
            t=re.search(r"<title>([^<]*)",io.open(os.path.join(d,fn),encoding="utf-8").read())
            if t: DDI_FILES[fn]=re.findall(r"(\S+?)띠",t.group(1).split("궁합")[0])
    core=re.sub(r"^.*#\d+\s*","",title)
    names=re.findall(r"(\S+?)띠",core.split("궁합")[0])
    if "끼리" in title and len(names)==1: names=names*2
    for fn,ns in DDI_FILES.items():
        if set(ns)==set(names) and ns: return "/gunghap-ddi/"+fn
    return ""

def data_items(name):
    d=load(os.path.join(ROOT,"tools","data",name),{})
    return d.get("items",[]) if isinstance(d,dict) else []

EMOJI=re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]")
def blog_title(p,title):
    t=EMOJI.sub("",title)
    t=re.sub(r"^(사주|궁합) 깨알정보 #\d+\s*|^60일주 시리즈 #\d+\s*","",t).strip()
    t=re.sub(r"\s+"," ",t)
    k=p["kind"]
    if k=="tip" and t.endswith("뜻"): return f"{t}, 사주에서 무슨 의미일까? 쉽게 정리"
    if k=="tip" and "궁합" in t: return f"{t}, 잘 맞을까? 띠 궁합 쉽게 보기"
    if k=="ilju": return f"{t} 성격·연애·재물운 정리 (60일주 이야기)"
    if k=="why": return f"{t} | 심리로 보는 사주"
    if k=="real": return f"{t} | 생활 사주 꿀팁"
    if k=="rank": return re.sub(r"^\d+월 \d+일 오늘의 순위표\s*·\s*","",t)+" (재미로 보는 순위)"
    return t

def extra(p,title):
    k=p["kind"]
    if k=="why":
        it=next((x for x in data_items("why_texts.json") if norm(x.get("hook"))==norm(title) or norm(x.get("hook")) in norm(p["cap"])),None)
        if not it: return ""
        h=[f'<p><b>{html.escape(it.get("sub",""))}</b></p>'] if it.get("sub") else []
        for i,t in enumerate(it.get("types",[])):
            h.append(f'<h3>{i+1}. {html.escape(t["name"])}</h3><p>{html.escape(t["desc"])}</p><p style="color:#C2185B">“{html.escape(t["say"])}”</p>')
        if it.get("saju"):
            h.append("<h3>사주로 보면</h3><ul>"+"".join(f"<li><b>{html.escape(a)}</b> — {html.escape(b)}: {html.escape(c)}</li>" for a,b,c in it["saju"])+"</ul>")
        return "\n".join(h)
    if k=="real":
        it=next((x for x in data_items("real_texts.json") if norm(x.get("hook"))==norm(title) or norm(x.get("hook","").split(chr(10))[0]) in norm(p["cap"])),None)
        if not it: return ""
        h=[]
        for sl in it.get("slides",[]):
            t,sub,items=(sl+["",[]])[:3]
            h.append(f"<h3>{html.escape(t)}</h3>"+(f"<p>{html.escape(sub)}</p>" if sub else "")+"<ol>"+"".join(f"<li>{html.escape(x)}</li>" for x in items)+"</ol>")
        return "\n".join(h)
    if k in("tip","ilju"):
        urls=[u for u in BL.URL.findall(p["cap"]) if u and u.endswith(".html")]
        rel=urls[0] if urls else (ddi_page(title) if "궁합" in title else "")
        if not rel: return ""
        sec=page_sections(rel)
        return (sec+f'<p>👉 <a href="{SITE}{rel}" target="_blank">전체 풀이 보러 가기</a></p>') if sec else ""
    return ""

def make(p,day):
    title,desc,body,tags=BL.parse(p)
    nm,ic=BL.KIND[p["kind"]]
    url=f"{SITE}/blog/{p['slug']}.html"
    imgs="".join(f'<p style="text-align:center"><img src="{SITE}/{x}" alt="{html.escape(title)} {k+1}" style="width:100%;max-width:540px;border-radius:14px"></p>' for k,x in enumerate(p["imgs"]))
    body=absolutize(body).replace(' class="bl-list"','')
    links=list(dict.fromkeys([(u,t) for u,t in BL.CTA[p["kind"]] if u]+[("","🔮 내팔내본에서 무료 사주 보기")]))
    cta="".join(f'<li><a href="{SITE}/{u}" target="_blank">{html.escape(t)}</a></li>' for u,t in links)
    more=extra(p,title)
    tg=[t for t in tags if t!="내팔내본"]
    alltags=list(dict.fromkeys(tg+BASE_TAGS))[:10]
    t_title=blog_title(p,title)
    h=f'''<p>{INTRO[p["kind"]]}</p>
<h2>{ic} {html.escape(title)}</h2>
{imgs}
<h3>한눈에 정리</h3>
{body}
{f'<h2>조금 더 자세히</h2>{chr(10)}{more}' if more else ""}
<h3>내 사주로 더 알아보기</h3>
<p>위 내용은 띠나 일간처럼 큰 묶음으로 본 이야기예요. 같은 띠라도 태어난 달·날·시에 따라 사람마다 꽤 달라요. 생년월일만 넣으면 가입 없이 무료로 내 사주 여덟 글자와 올해·내년 흐름을 볼 수 있어요.</p>
<ul>{cta}</ul>
<p style="color:#888;font-size:13px">이 글은 내팔내본 <a href="{url}" target="_blank">읽을거리</a>를 블로그용으로 다시 정리한 글이에요. 사주는 재미와 참고로만 봐 주세요.</p>'''
    return {"day":day.isoformat(),"slug":p["slug"],"kind":p["kind"],"title":t_title,"category":CATEGORY[p["kind"]],
            "tags":alltags,"html":h,"source":url}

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
    start=today+timedelta(days=1)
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

if __name__=="__main__":
    if len(sys.argv)>1 and sys.argv[1]=="batch":
        batch(int(sys.argv[2]) if len(sys.argv)>2 else BATCH_N)
    else:
        print("티스토리 글",run(),"편")
