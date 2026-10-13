# -*- coding: utf-8 -*-
# build_pages.py 에서 불러 쓰는 60일주·띠 궁합 페이지 생성 함수
import io, os, json, re
from build_pages import *   # 공통 틀과 상수

def load_js(path):
    s=io.open(os.path.join(ROOT,path),encoding="utf-8").read()
    s=re.sub(r"^\s*//.*$","",s,flags=re.M)
    s=re.sub(r"^\s*export default\s*","",s.strip()).rstrip(";")
    return json.loads(s)

ROM_S=["gap","eul","byeong","jeong","mu","gi","gyeong","sin","im","gye"]
ROM_B=["ja","chuk","in","myo","jin","sa","o","mi","sin","yu","sul","hae"]
IMG=["큰 나무","꽃·덩굴","태양","촛불","큰 산","논밭","바위","보석","큰 바다","빗물"]
GODS=["비견","겁재","식신","상관","편재","정재","편관","정관","편인","정인"]
MAIN=[9,5,0,1,4,2,3,5,6,7,4,8]
def tengod(d,o):
    r=(ELS.index(STEM_EL[o])-ELS.index(STEM_EL[d]))%5
    return GODS[r*2+(0 if d%2==o%2 else 1)]
GOE={"庚辰","庚戌","壬辰","壬戌","戊戌"}; BAEK={"甲辰","乙未","丙戌","丁丑","戊辰","壬戌","癸丑"}; YANG={"丙午","戊午","壬子"}
def ilju_slug(i): return f"{ROM_S[i%10]}{ROM_B[i%12]}"

def build_ilju():
    IL=load_js("js/ilju.js"); JOHU=load_js("js/johu.js")
    groups={}
    for i in range(60):
        s,b=i%10,i%12; gz=STEMS[s]+BR[b]; kr=STEM_KR[s]+BR_KR[b]; t=IL[gz]
        tags=[f"{IMG[s]}({STEM_KR[s]}{STEM_EL[s]})", f"배우자 자리: {tengod(s,MAIN[b])}"]
        if gz in GOE: tags.append("괴강")
        if gz in BAEK: tags.append("백호")
        if gz in YANG: tags.append("양인")
        if BR[b] in "辰戌丑未": tags.append("화개")
        if BR[b] in "子午卯酉": tags.append("도화")
        if BR[b] in "寅申巳亥": tags.append("역마")
        johu=JOHU[STEMS[s]]
        same=[j for j in range(60) if j%10==s and j!=i]
        body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">60일주 풀이</a> › {kr}일주</nav>
<p class="seo-kicker">태어난 날의 기둥 · 일주(日柱) 풀이</p>
<h1>{kr}일주 <span class="hanja">{gz}</span> 성격·연애·직업</h1>
<div class="chips">{"".join(f'<span class="chip">#{x}</span>' for x in tags)}</div>
<section class="seo-sec"><h2>{kr}일주의 성격과 강점</h2><p>{esc(t["n"])}</p></section>
<div class="seo-grid">
 <section class="seo-sec"><h2>남자 {kr}일주의 연애</h2><p>{esc(t["m"])}</p></section>
 <section class="seo-sec"><h2>여자 {kr}일주의 연애</h2><p>{esc(t["f"])}</p></section>
</div>
<section class="seo-sec"><h2>어울리는 일과 재물운</h2><p>{esc(t["j"])}</p></section>
{luck_html([(STEM_EL[s],f"{LUCK_SHOP[STEM_EL[s]][0]} 기운 행운템")],kicker=f"{kr}일주를 위한",seed=gz)}
<section class="seo-sec"><h2>태어난 계절에 따라 달라지는 {STEM_KR[s]}{STEM_EL[s]}</h2>
 {"".join(f'<p><b>{k}에 태어났다면</b> {esc(v)}</p>' for k,v in johu.items())}</section>
{cta("ilju-"+ilju_slug(i))}
<section class="seo-sec"><h2>같은 {STEM_KR[s]}{STEM_EL[s]} 일주</h2><p class="seo-links">{" ".join(f'<a href="{ilju_slug(j)}.html">{STEM_KR[j%10]}{BR_KR[j%12]}일주</a>' for j in same)}</p></section>'''
        first=t["n"].split("요.")[0]+"요."
        title=f"{kr}일주({gz}) 성격·여자·남자 연애·직업 풀이 | 내팔내본"
        desc=f"{kr}일주 특징: {first} 남자·여자 {kr}일주의 연애와 어울리는 직업, 계절별 차이까지."
        write(f"ilju/{ilju_slug(i)}.html",page(f"ilju/{ilju_slug(i)}.html",title,desc,body))
        URLS.append((f"ilju/{ilju_slug(i)}.html",0.7))
        groups.setdefault(s,[]).append(f'<a href="{ilju_slug(i)}.html">{kr}일주 <span class="hanja">{gz}</span></a>')
    lists="".join(f'<section class="seo-sec"><h2>{STEM_KR[s]}{STEM_EL[s]} · {IMG[s]}</h2><p class="seo-links">{" ".join(groups[s])}</p></section>' for s in range(10))
    body=f'''<nav class="crumb"><a href="../">홈</a> › 60일주 풀이</nav>
<p class="seo-kicker">태어난 날의 기둥 · 일주(日柱)</p>
<h1>60일주 성격·연애·직업 풀이</h1>
<p class="seo-lead">일주는 태어난 날의 두 글자로, 사주에서 <b>나 자신과 배우자 자리</b>를 보여 줘요. 내 일주를 모르면 아래 버튼으로 생년월일을 넣어 바로 확인할 수 있어요.</p>
{cta("ilju-index")}
{lists}'''
    write("ilju/",page("ilju/","60일주 성격·연애·직업 풀이 - 갑자일주부터 계해일주까지 | 내팔내본","갑자일주부터 계해일주까지 60일주의 성격, 남녀 연애 스타일, 어울리는 직업과 계절별 차이를 무료로 확인하세요.",body))
    URLS.append(("ilju/",0.8))
    print("60일주 페이지 61개")

# ---------- 띠 궁합 (78쌍) ----------
REL_INFO={
 "samhap":("삼합(三合)",92,"서로 손발이 척척 맞는 최고의 조합이에요. 함께 일을 도모하면 힘이 배로 커지고, 처음 만났을 때부터 죽이 잘 맞아요.","같은 목표를 함께 세우면 무엇이든 해낼 수 있는 팀이 돼요. 서로의 공을 인정해 주는 말 한마디가 관계를 더 단단하게 해요."),
 "hap":("육합(六合)",90,"서로 자연스럽게 끌리는 짝이에요. 첫인상이 좋고, 함께 있을수록 편안함이 깊어져요.","끌림이 강한 만큼 서로에게 기대가 커질 수 있어요. 고마움을 자주 말로 전하면 오래 따뜻해요."),
 "same":("같은 띠",78,"생각과 감각이 비슷해 친구처럼 편한 사이예요. 공감대가 넓어 대화가 잘 통해요.","닮은 만큼 같은 지점에서 동시에 예민해질 수 있어요. 역할을 나눠 맡으면 다툼이 줄어요."),
 "none":("무난",75,"특별히 부딪히지도 끌어당기지도 않는 무난한 사이예요. 띠보다 서로 알아 가는 시간이 더 중요해요.","함께 보내는 시간과 대화로 관계의 색을 만들어 가는 조합이에요. 작은 공통 취미 하나가 큰 힘이 돼요."),
 "hyung":("형(刑)",64,"서로를 더 낫게 만들고 싶은 마음에 잔소리가 늘기 쉬운 조합이에요. 대신 함께 성장하는 힘이 있어요.","상대를 바꾸려 하기보다 있는 그대로 인정해 주세요. 부탁은 한 번에 한 가지만 부드럽게 전하면 좋아요."),
 "wonjin":("원진(怨嗔)",62,"가까울수록 사소한 말투나 행동에 서운함이 쌓이기 쉬운 조합으로 봐요. 큰 문제보다 작은 오해가 관건이에요.","서운한 일은 그날 안에 가볍게 말하는 규칙을 정해 두세요. 작은 서운함을 빨리 풀수록 관계가 편해져요."),
 "chung":("충(沖)",58,"서로 마주 보는 자리라 첫인상은 강렬하고 의견 차이도 분명한 조합이에요. 대신 서로의 세계를 크게 넓혀 줘요.","부딪힐 때는 바로 결론 내지 말고 시간을 두고 이야기하세요. 차이를 흥미로 받아들이면 최고의 자극제가 돼요.")}
WONJIN=[{0,7},{1,6},{2,9},{3,8},{4,11},{5,10}]
HYUNG=[{2,5},{5,8},{2,8},{1,10},{10,7},{1,7},{0,3}]
def ddi_rel(a,b):
    if a==b: return "same"
    if samhap(a,b): return "samhap"
    if hap(a,b): return "hap"
    if chung(a,b): return "chung"
    if {a,b} in WONJIN: return "wonjin"
    if {a,b} in HYUNG: return "hyung"
    return "none"
def build_ddi_gunghap():
    TR=load("ddi_traits.json")
    rows=[]
    for a in range(12):
        for b in range(a,12):
            rk=ddi_rel(a,b); name,score,txt,tip=REL_INFO[rk]
            A,Bn=ANIMALS[a],ANIMALS[b]; slug=f"{SLUG[a]}-{SLUG[b]}"
            pair=f"{A}띠 {Bn}띠" if a!=b else f"{A}띠끼리"
            body=f'''<nav class="crumb"><a href="../">홈</a> › <a href="./">띠 궁합</a> › {pair} 궁합</nav>
<p class="seo-kicker">띠로 보는 궁합</p>
<h1>{ICON[a]}{ICON[b]} {pair} 궁합</h1>
<div class="gh-score"><b>{score}</b><span>점 · {name}</span></div>
<section class="seo-sec"><h2>두 띠의 관계</h2><p>{txt}</p><p>{tip}</p></section>
<div class="seo-grid">
 <section class="seo-sec"><h2>{ICON[a]} {A}띠는</h2><p>{TR[A]["trait"]}</p><p><b>연애할 때</b> {TR[A]["love"]}</p></section>
 {"" if a==b else f'<section class="seo-sec"><h2>{ICON[b]} {Bn}띠는</h2><p>{TR[Bn]["trait"]}</p><p><b>연애할 때</b> {TR[Bn]["love"]}</p></section>'}
</div>
{luck_html(list(dict.fromkeys([(BR_EL[a],f"{A}띠 · {LUCK_SHOP[BR_EL[a]][0]} 기운 행운템"),(BR_EL[b],f"{Bn}띠 · {LUCK_SHOP[BR_EL[b]][0]} 기운 행운템")] if BR_EL[a]!=BR_EL[b] else [(BR_EL[a],f"두 사람의 {LUCK_SHOP[BR_EL[a]][0]} 기운 행운템")])),"두 띠의 기운을 물건으로 채워 보기",kicker="띠 궁합 행운템",seed=f"{a}-{b}")}
<section class="seo-sec"><p class="small">띠 궁합은 태어난 해 한 글자만 보는 간단한 궁합이에요. 두 사람의 생년월일시를 모두 넣으면 성격·생활·대화·돈·감정 케미와 데이트하기 좋은 날까지 훨씬 자세히 볼 수 있어요.</p></section>
<div class="seo-cta"><p><b>진짜 궁합은 띠보다 일주가 더 중요해요.</b> 두 사람의 생년월일로 정밀 궁합을 무료로 확인해 보세요.</p>
<a class="seo-btn" href="../gunghap.html?utm_source=ddi-{slug}">두 사람 궁합 무료로 보기 →</a><a class="seo-btn line" href="../?utm_source=ddi-{slug}">내 사주 보기</a></div>
<section class="seo-sec"><h2>{A}띠의 다른 궁합</h2><p class="seo-links">{" ".join(f'<a href="{SLUG[min(a,j)]}-{SLUG[max(a,j)]}.html">{A}띠 {ANIMALS[j]}띠</a>' for j in range(12) if j!=b)}</p></section>'''
            title=f"{pair} 궁합 {score}점 - {name} | 내팔내본"
            desc=f"{pair} 궁합은 {name} 관계로 {score}점. {txt[:60]} 두 띠의 성격과 연애 스타일까지 확인하세요."
            write(f"gunghap-ddi/{slug}.html",page(f"gunghap-ddi/{slug}.html",title,desc,body,og="og-gunghap.png"))
            URLS.append((f"gunghap-ddi/{slug}.html",0.6))
            rows.append((a,b,rk,score,slug))
    sym={"samhap":"◎","hap":"◎","same":"○","none":"○","hyung":"△","wonjin":"△","chung":"✕"}
    head="<tr><th></th>"+"".join(f"<th>{ICON[j]}<br>{ANIMALS[j]}</th>" for j in range(12))+"</tr>"
    def cell(a,b):
        x,y=min(a,b),max(a,b); r=[t for t in rows if t[0]==x and t[1]==y][0]
        return f'<td class="dt-{"good" if sym[r[2]]=="◎" else "bad" if sym[r[2]]=="✕" else "meh" if sym[r[2]]=="△" else "ok"}"><a href="{r[4]}.html" title="{ANIMALS[a]}띠 {ANIMALS[b]}띠 {r[3]}점">{sym[r[2]]}</a></td>'
    table="".join(f"<tr><th>{ICON[a]} {ANIMALS[a]}</th>"+"".join(cell(a,b) for b in range(12))+"</tr>" for a in range(12))
    body=f'''<nav class="crumb"><a href="../">홈</a> › 띠 궁합</nav>
<p class="seo-kicker">띠로 보는 궁합</p>
<h1>12띠 궁합표</h1>
<p class="seo-lead">내 띠와 상대 띠가 만나는 칸을 누르면 자세한 궁합을 볼 수 있어요.</p>
<div class="ddi-scroll"><table class="ddi ddi-big">{head}{table}</table></div>
<p class="small">◎ 잘 맞음(삼합·육합) · ○ 무난 · △ 사소한 마찰(형·원진) · ✕ 부딪힘(충)</p>
<div class="seo-cta"><p><b>진짜 궁합은 띠보다 일주가 더 중요해요.</b> 두 사람의 생년월일로 정밀 궁합을 무료로 확인해 보세요.</p>
<a class="seo-btn" href="../gunghap.html?utm_source=ddi-index">두 사람 궁합 무료로 보기 →</a></div>'''
    write("gunghap-ddi/",page("gunghap-ddi/","12띠 궁합표 - 띠별 궁합 한눈에 보기 | 내팔내본","쥐띠부터 돼지띠까지 12띠 궁합표. 삼합·육합·충·원진 관계와 점수, 두 띠의 성격과 연애 스타일을 무료로 확인하세요.",body,og="og-gunghap.png"))
    URLS.append(("gunghap-ddi/",0.8))
    print("띠 궁합 페이지 79개")
