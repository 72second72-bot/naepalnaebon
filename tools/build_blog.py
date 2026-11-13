# -*- coding: utf-8 -*-
"""
읽을거리(블로그) blog/ 생성 (2026-11-06 운영자 요청: 카드뉴스·정보글을 사이트에도 계속 올려 검색에 걸리게)
  python tools/build_blog.py
인스타 카드뉴스를 만들 때 생기는 share/weekly/{날짜}_{종류}.json(이미지 목록 + 캡션)을 읽어
글 한 편씩 blog/{날짜}-{종류}.html 로 만들고, 목록 blog/index.html · sitemap.xml · rss.xml 을 갱신한다.
인스타 전용 말투(태그·프로필 링크·댓글·저장)는 빼고 사이트 안내로 바꾼다. 매번 전체를 다시 만든다(같은 결과).
'오늘의 한 줄'(line)은 짧아서 검색용 글로는 만들지 않는다.
"""
import io, os, re, json, glob, html, sys
from datetime import date
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_pages as B

ROOT=B.ROOT; SITE=B.SITE; esc=B.esc
KIND={"tip":("깨알정보","💡"),"why":("그럴 만한 이유","🤔"),"real":("생활 사주 꿀팁","📌"),
      "rank":("오늘의 순위표","🏆"),"week":("이번 주 띠별 운세","📅"),"ilju":("60일주 시리즈","🔮")}
DROP=re.compile(r"태그|프로필 링크|댓글|저장해|DM|팔로우|스토리")
URL=re.compile(r"(?:https?://)?naepalnaebon\.vercel\.app(/[\w\-./]*)?")
WEEK="월화수목금토일"

def posts():
    out=[]
    for f in sorted(glob.glob(os.path.join(ROOT,"share","weekly","*.json"))):
        m=re.match(r"(\d{4}-\d{2}-\d{2})_(\w+)\.json$",os.path.basename(f))
        if not m or m.group(2) not in KIND: continue
        try: d=json.load(io.open(f,encoding="utf-8"))
        except Exception: continue
        imgs=[p for p in d.get("images",[]) if os.path.exists(os.path.join(ROOT,p))]
        cap=d.get("caption","").strip()
        if not imgs or not cap: continue
        out.append({"date":date.fromisoformat(m.group(1)),"kind":m.group(2),"imgs":imgs,"cap":cap,
                    "slug":f"{m.group(1)}-{m.group(2)}"})
    # 같은 글을 다시 만든 날(재게시)은 처음 글만 남김 — 같은 내용이 두 주소로 검색되지 않게
    seen=set(); uniq=[]
    for p in sorted(out,key=lambda p:p["date"]):
        k=(p["kind"],p["cap"].split("\n")[0].strip())
        if k in seen: continue
        seen.add(k); uniq.append(p)
    uniq.sort(key=lambda p:(p["date"],p["kind"]),reverse=True)
    return uniq

def linkify(t):
    t=esc(t)
    return URL.sub(lambda m:f'<a href="..{m.group(1) or "/"}">{m.group(0)}</a>',t)

def parse(p):
    lines=[l.rstrip() for l in p["cap"].split("\n")]
    tags=[t[1:] for l in lines if l.startswith("#") for t in l.split() if t.startswith("#")]
    body=[l for l in lines if not l.startswith("#") and not DROP.search(l)]
    title=body[0].strip() if body else KIND[p["kind"]][0]
    rest=body[1:]
    # 빈 줄로 나뉜 덩어리 → 목록(번호·순위·띠 이모지로 시작) 또는 문단
    blocks=[]; cur=[]
    for l in rest+[""]:
        if l.strip(): cur.append(l.strip())
        elif cur: blocks.append(cur); cur=[]
    LIST=re.compile(r"^(\d+[.)]|\d+위|\d️⃣|[🐭🐮🐯🐰🐲🐍🐴🐑🐵🐔🐶🐷]|[①-⑳]|[-•·])")
    html_parts=[]
    for b in blocks:
        if len(b)>=3 and sum(bool(LIST.match(x)) for x in b)>=len(b)-1:
            head=[x for x in b if not LIST.match(x)]
            items=[x for x in b if LIST.match(x)]
            if head: html_parts.append(f"<p>{'<br>'.join(linkify(x) for x in head)}</p>")
            html_parts.append("<ul class=\"bl-list\">"+"".join(f"<li>{linkify(x)}</li>" for x in items)+"</ul>")
        else:
            html_parts.append(f"<p>{'<br>'.join(linkify(x) for x in b)}</p>")
    desc=" ".join(" ".join(b) for b in blocks)[:150] or title
    return title,desc,"\n".join(html_parts),tags

def kdate(d): return f"{d.year}년 {d.month}월 {d.day}일 {WEEK[d.weekday()]}요일"

CTA={"tip":[("gunghap-ddi/","🐾 12띠 궁합표 전체 보기"),("terms/","📖 사주 용어 사전")],
     "why":[("","🔮 내 타고난 기운 무료로 보기"),("gunghap.html","💞 그 사람과 궁합 보기")],
     "real":[("","🔮 내 사주 무료로 보기"),("newyear.html","🎍 나만의 신년운세")],
     "rank":[("today/","☀️ 오늘의 띠별 운세"),("","🔮 띠보다 정확한 내 사주")],
     "week":[("today/","☀️ 오늘의 띠별 운세"),("newyear.html","🎍 나만의 신년운세")],
     "ilju":[("ilju/","🔮 60일주 풀이 전체"),("","내 일주 무료로 찾기")]}

LAZY=' loading="lazy"'   # 파이썬 3.11은 f-string 안에 역슬래시를 못 씀 (2026-11-13)
def build_post(p,all_posts,i):
    title,desc,body,tags=parse(p)
    nm,ic=KIND[p["kind"]]
    figs="".join(f'<figure class="bl-fig"><img src="../{x}" alt="{esc(title)} {k+1}번째 카드" width="1080" height="{1080 if p["kind"]=="rank" and len(p["imgs"])==1 else 1350}"{LAZY if k else ""}></figure>' for k,x in enumerate(p["imgs"]))
    same=[q for q in all_posts if q["kind"]==p["kind"] and q is not p][:5]
    newer=all_posts[i-1] if i>0 else None; older=all_posts[i+1] if i+1<len(all_posts) else None
    cta="".join(f'<a class="seo-btn" href="../{u}">{esc(t)}</a>' for u,t in CTA[p["kind"]])
    html_body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">읽을거리</a> › {esc(nm)}</nav>
<article class="bl-post">
<p class="seo-kicker">{ic} {esc(nm)} · {kdate(p["date"])}</p>
<h1>{esc(title)}</h1>
<div class="bl-figs">{figs}</div>
<div class="bl-text">{body}</div>
{f'<p class="bl-tags">{" ".join("#"+esc(t) for t in tags if t!="내팔내본")}</p>' if tags else ""}
</article>
<div class="seo-cta"><p><b>재미로 본 다음엔, 내 사주로 확인해 보세요.</b> 생년월일만 넣으면 무료로 볼 수 있어요.</p>{cta}</div>
{f'<section class="seo-sec"><h2>{esc(nm)} 다른 글</h2><ul class="bl-more">'+"".join(f'<li><a href="{q["slug"]}.html">{esc(parse(q)[0])}</a> <span class="small">{q["date"].month}/{q["date"].day}</span></li>' for q in same)+"</ul></section>" if same else ""}
<p class="bl-nav">{f'<a href="{older["slug"]}.html">← 이전 글</a>' if older else ""}<a href="./">목록</a>{f'<a href="{newer["slug"]}.html">다음 글 →</a>' if newer else ""}</p>'''
    path=f"blog/{p['slug']}.html"
    B.write(path,B.page(path,f"{title} | 내팔내본 읽을거리",desc,html_body,og=p["imgs"][0]))
    return title

def build_index(all_posts,titles):
    kinds=[k for k in KIND if any(p["kind"]==k for p in all_posts)]
    chips='<button type="button" class="bl-chip on" data-k="">전체</button>'+"".join(f'<button type="button" class="bl-chip" data-k="{k}">{KIND[k][1]} {esc(KIND[k][0])}</button>' for k in kinds)
    cards="".join(f'''<a class="bl-card" data-k="{p["kind"]}" href="{p["slug"]}.html"><img src="../{p["imgs"][0]}" alt="" loading="lazy" width="1080" height="1350"><span class="bl-k">{KIND[p["kind"]][1]} {esc(KIND[p["kind"]][0])}</span><b>{esc(titles[p["slug"]])}</b><span class="small">{p["date"].month}월 {p["date"].day}일</span></a>''' for p in all_posts)
    body=f'''<nav class="crumb"><a href="../">홈</a> › 읽을거리</nav>
<p class="seo-kicker">사주·궁합·띠별 운세 카드뉴스</p>
<h1>내팔내본 읽을거리</h1>
<p class="seo-lead">띠별 순위, 궁합 깨알정보, 생활 사주 꿀팁, 60일주 이야기를 꾸준히 올려요. 재미로 읽고, 내 사주는 무료로 확인해 보세요.</p>
<div class="bl-chips">{chips}</div>
<div class="bl-grid">{cards}</div>
<script>document.querySelectorAll(".bl-chip").forEach(function(b){{b.onclick=function(){{document.querySelectorAll(".bl-chip").forEach(function(x){{x.classList.toggle("on",x===b);}});document.querySelectorAll(".bl-card").forEach(function(c){{c.hidden=!!b.dataset.k&&c.dataset.k!==b.dataset.k;}});}};}});</script>'''
    B.write("blog/",B.page("blog/","내팔내본 읽을거리 - 사주·궁합·띠별 운세 카드뉴스","띠별 순위, 궁합 깨알정보, 생활 사주 꿀팁, 60일주 이야기 등 사주·궁합·운세 카드뉴스를 꾸준히 올려요.",body,og=all_posts[0]["imgs"][0] if all_posts else "og.png"))

def update_sitemap(all_posts):
    p=os.path.join(ROOT,"sitemap.xml"); s=io.open(p,encoding="utf-8").read()
    s=re.sub(r"<url><loc>[^<]*/blog/[^<]*</loc>.*?</url>\s*","",s,flags=re.S)
    add="".join(f"<url><loc>{SITE}/blog/{q['slug']}.html</loc><lastmod>{q['date'].isoformat()}</lastmod><priority>0.6</priority></url>" for q in all_posts)
    if all_posts: add=f"<url><loc>{SITE}/blog/</loc><lastmod>{all_posts[0]['date'].isoformat()}</lastmod><priority>0.8</priority></url>"+add
    s=s.replace("</urlset>",add+"</urlset>")
    io.open(p,"w",encoding="utf-8",newline="\n").write(s)
    B.tidy_sitemap(p)

def run():
    ps=posts(); titles={}
    for i,p in enumerate(ps): titles[p["slug"]]=build_post(p,ps,i)
    build_index(ps,titles); update_sitemap(ps)
    try:
        import build_rss; build_rss.run()
    except Exception as e: print("rss 건너뜀:",e)
    try:
        import build_tistory; print("티스토리 글",build_tistory.run(),"편")
    except Exception as e: print("티스토리 건너뜀:",e)
    return len(ps)

if __name__=="__main__":
    print("읽을거리 글",run(),"편")
