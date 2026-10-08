# -*- coding: utf-8 -*-
"""
사주 용어 사전 페이지: terms/index.html + terms/{주소}.html
문장 원본: tools/data/terms_A~D.json (A 기본·기둥·대운, B 십신, C 합충·신살, D 사주 구조 패턴)
build_pages.py가 함께 부른다.
"""
import io, os, json, glob, re
import build_pages as B
esc=B.esc
GROUPS=[("A","기본 개념","사주를 읽는 데 필요한 기본 용어"),("B","십신(十神)","나(일간)와 다른 글자의 관계 열 가지"),
        ("C","합·충과 신살","글자끼리의 관계와 특별한 별"),("D","사주 구조 패턴","십신이 이어지는 대표적인 짜임새")]

def load_terms():
    out=[]
    for g,_,_ in GROUPS:
        p=os.path.join(B.DATA,f"terms_{g}.json")
        if os.path.exists(p):
            for t in json.load(io.open(p,encoding="utf-8"))["terms"]: t["group"]=g; out.append(t)
    return out

def build_terms(URLS):
    terms=load_terms()
    if not terms: print("용어 데이터 없음, 건너뜀"); return
    by_name={t["term"]:t for t in terms}
    def link(name):
        t=by_name.get(name)
        return f'<a href="{t["slug"]}.html">{esc(name)}</a>' if t else ""
    for t in terms:
        t["easy"]=re.sub(r"^\s*쉽게 말하면\s*[:：]\s*","",t.get("easy",""))
        sec=lambda h,body: f'<section class="seo-sec"><h2>{h}</h2><p>{esc(body)}</p></section>' if body else ""
        faq="".join(f'<div class="faq"><h3>Q. {esc(f["q"])}</h3><p>{esc(f["a"])}</p></div>' for f in t.get("faq",[]))
        rel=" ".join(x for x in (link(r) for r in t.get("related",[])) if x)
        same=[x for x in terms if x["group"]==t["group"] and x is not t]
        faq_ld=json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":f["q"],"acceptedAnswer":{"@type":"Answer","text":f["a"]}} for f in t.get("faq",[])]},ensure_ascii=False)
        body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">사주 용어 사전</a> › {esc(t["term"])}</nav>
<p class="seo-kicker">사주 용어 사전 · {dict((g,n) for g,n,_ in GROUPS)[t["group"]]}</p>
<h1>{esc(t["term"])}<span class="hanja" style="font-size:.6em;margin-left:10px;color:var(--sub)">{esc(t.get("hanja",""))}</span> 뜻</h1>
<p class="seo-lead"><b>{esc(t["one"])}</b></p>
{sec("쉽게 말하면",t.get("easy"))}
{sec("자세히 알아보기",t.get("detail"))}
{sec("내 사주에서 볼 때",t.get("traits"))}
<div class="seo-grid">{sec("연애·인간관계",t.get("love"))}{sec("일·재물",t.get("work"))}</div>
{sec("알아 둘 점",t.get("caution"))}
{f'<section class="seo-sec"><h2>자주 묻는 질문</h2>{faq}</section>' if faq else ""}
<div class="seo-cta"><p><b>내 사주에는 {esc(t["term"])}{B_josa(t["term"])} 어떻게 들어 있을까요?</b> 생년월일시만 넣으면 내 사주 여덟 글자와 풀이를 무료로 볼 수 있어요. 결과 속 어려운 말은 눌러서 바로 뜻을 볼 수 있어요.</p>
<a class="seo-btn" href="../?utm_source=terms-{t["slug"]}">내 사주 무료로 보기 →</a><a class="seo-btn line" href="./">용어 사전 전체</a></div>
{f'<section class="seo-sec"><h2>함께 보면 좋은 용어</h2><p class="seo-links">{rel}</p></section>' if rel else ""}
<section class="seo-sec"><h2>같은 묶음 용어</h2><p class="seo-links">{" ".join(f'<a href="{x["slug"]}.html">{esc(x["term"])}</a>' for x in same)}</p></section>
<script type="application/ld+json">{faq_ld}</script>'''
        title=f'{t["term"]} 뜻 · 사주 용어 풀이 | 내팔내본'
        B.write(f'terms/{t["slug"]}.html',B.page(f'terms/{t["slug"]}.html',title,t["one"],body))
        URLS.append((f'terms/{t["slug"]}.html',0.6))
    blocks="".join(f'''<section class="seo-sec"><h2>{n}</h2><p class="small">{d}</p><div class="seo-cards">{"".join(f'<a class="seo-card" href="{t["slug"]}.html"><b>{esc(t["term"])} <span class="small">{esc(t.get("hanja",""))}</span></b><span>{esc(t["one"])}</span></a>' for t in terms if t["group"]==g)}</div></section>''' for g,n,d in GROUPS if any(t["group"]==g for t in terms))
    body=f'''<nav class="crumb"><a href="../">홈</a> › 사주 용어 사전</nav>
<p class="seo-kicker">처음 보는 사주 용어, 쉬운 말로</p>
<h1>사주 용어 사전</h1>
<p class="seo-lead">일간, 대운, 십신, 도화살, 삼재… 사주 풀이에 나오는 어려운 말 {len(terms)}개를 쉬운 말로 풀었어요. 궁금한 용어를 눌러 보세요.</p>
{blocks}
{B.cta("terms-index")}'''
    B.write("terms/",B.page("terms/","사주 용어 사전 - 일간·대운·십신·도화살 뜻 쉽게 | 내팔내본",f"사주 풀이에 나오는 용어 {len(terms)}개를 쉬운 말로 정리했어요. 일간, 대운, 십신, 신살, 합충, 사주 구조까지 뜻과 예시를 무료로 확인하세요.",body))
    URLS.append(("terms/",0.8))
    print(f"용어 사전 {len(terms)+1}쪽")

def B_josa(word):   # 가/이
    c=ord(word[-1])-0xAC00
    return "이" if 0<=c<=11171 and c%28 else "가"
