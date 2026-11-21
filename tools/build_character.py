# -*- coding: utf-8 -*-
"""
사주 캐릭터 30가지 소개 페이지 character.html 생성 (2026-11-06)
  python tools/build_character.py
문장은 js/character_data.js(사주 결과의 캐릭터 카드와 같은 데이터)를 그대로 읽는다. 문장을 고치면 다시 실행.
"""
import io, os, re, json, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_pages as B
ROOT=B.ROOT; esc=B.esc
STEM_KR=["갑","을","병","정","무","기","경","신","임","계"]; STEMS="甲乙丙丁戊己庚辛壬癸"
EL=["목","목","화","화","토","토","금","금","수","수"]
ST={"s":"신강 · 기운이 센","m":"중화 · 균형 잡힌","w":"신약 · 섬세한"}
HAP=[5,6,7,8,9,0,1,2,3,4]; PRESS=[6,7,8,9,0,1,2,3,4,5]

def load():
    t=io.open(os.path.join(ROOT,"js","character_data.js"),encoding="utf-8").read()
    return json.loads(re.search(r"export const CHARS\s*=\s*(\{.*?\n\});",t,re.S).group(1))

def run():
    C=load(); secs=[]
    for s in range(10):
        cards=[]
        for g in "smw":
            k=f"{s}{g}"; c=C[k]
            cards.append(f'''<article class="cc" id="c{k}"><span class="ch-tile el-{EL[s]}">{c["ic"]}</span><div>
<p class="cc-st">{ST[g]} {STEM_KR[s]}({STEMS[s]})</p><h3>{esc(c["name"])}</h3><p><b>{esc(c["one"])}</b></p>
<p class="cc-kw">{" ".join("#"+esc(x) for x in c["kw"])}</p><p>💞 {esc(c["love"])}</p><p>🔑 {esc(c["tip"])}</p>
<p class="small">찰떡: <a href="#c{HAP[s]}m">{esc(C[f"{HAP[s]}m"]["name"])}</a> · 자극을 주는 사이: <a href="#c{PRESS[s]}m">{esc(C[f"{PRESS[s]}m"]["name"])}</a></p></div></article>''')
        secs.append(f'<section class="seo-sec"><h2>{STEM_KR[s]}({STEMS[s]}) 일간 · {EL[s]} 기운</h2>{"".join(cards)}</section>')
    jump=" ".join(f'<a href="#c{s}m">{C[f"{s}m"]["ic"]} {STEM_KR[s]}</a>' for s in range(10))
    body=f'''<nav class="crumb"><a href="./">홈</a> › 사주 캐릭터</nav>
<p class="seo-kicker">10가지 일간 × 3가지 기운 세기</p>
<h1>나는 어떤 사주 캐릭터일까?<br>사주 캐릭터 30가지</h1>
<p class="seo-lead">태어난 날의 기운(일간)과 사주 속 기운의 세기로 정해지는 30가지 캐릭터예요. 생년월일만 넣으면 내 캐릭터와 찰떡 캐릭터를 바로 알려 드려요.</p>
<p class="seo-links">{jump}</p>
<div class="seo-cta"><p><b>내 캐릭터가 궁금하다면</b> 생년월일만 넣고 무료로 확인해 보세요.</p><a class="seo-btn" href="./?utm_source=character">🎭 내 사주 캐릭터 찾기</a><a class="seo-btn line" href="group.html">👥 우리 모임 궁합</a></div>
{"".join(secs)}
<div class="seo-cta"><p><b>친구는 어떤 캐릭터일까?</b> 우리 모임 궁합으로 모임 사람들의 역할과 케미를 한 번에 볼 수 있어요.</p><a class="seo-btn" href="./?utm_source=character-end">🎭 내 캐릭터 찾기</a><a class="seo-btn line" href="group.html">👥 우리 모임 궁합 보기</a></div>'''
    B.write("character.html",B.page("character.html","사주 캐릭터 30가지 - 나는 어떤 유형? 일간별 성격·연애·찰떡 캐릭터 | 내팔내본","갑목부터 계수까지 10가지 일간과 기운 세기로 나눈 사주 캐릭터 30가지. 성격 키워드, 연애 스타일, 찰떡 캐릭터를 확인하고 내 캐릭터도 무료로 찾아보세요.",body,og="og-character.png",depth=0))
    return len(C)

if __name__=="__main__":
    print("사주 캐릭터",run(),"가지")
