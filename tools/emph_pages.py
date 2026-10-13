# -*- coding: utf-8 -*-
"""
띠별 운세 페이지(연도별 신년운세 {연도}/, 오늘의 운세 today/)와 60일주 ilju/·띠 궁합 gunghap-ddi/·용어 사전 terms/의 긴 문단을 읽기 쉽게 강조.
  문단 첫 문장 = 굵게(요점) / 그 뒤 처음 나오는 '~세요' 문장 = 연분홍 형광펜(할 일) / 조심·주의·금물 = 빨강 굵게 / 'N월' = 굵게
태그가 이미 들어 있는 문단은 건너뛰어서 여러 번 돌려도 같음. build_today.py·build_year.py·build_pages.py 끝에서 자동 실행.
  python tools/emph_pages.py
"""
import os, re, io, glob, json
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=re.compile(r"<p>([^<>]{50,})</p>")
SENT=re.compile(r"(?<=[.!?])\s+")
def emph_text(t):
    ss=[s for s in SENT.split(t.strip()) if s]
    if len(ss)<2: return None
    out=[]; hl=False
    for i,s in enumerate(ss):
        if i==0: out.append(f"<b>{s}</b>"); continue
        s=re.sub(r"(조심|주의|금물)",r'<b class="warn">\1</b>',s)
        s=re.sub(r"(?<![\d가-힣])(\d{1,2}월)",r"<b>\1</b>",s)
        if not hl and "세요" in s:
            s=f'<span class="hl">{s}</span>'; hl=True
        out.append(s)
    if not hl and len(out)>=3: out[-1]=f'<span class="hl">{out[-1]}</span>'   # 할 일 문장이 없으면 마지막(결론) 문장
    return " ".join(out)
def emph_html(html):
    a=html.find("<main"); b=html.find("</main>")
    if a<0 or b<0: return html
    body=P.sub(lambda m:("<p>"+r+"</p>") if (r:=emph_text(m.group(1))) else m.group(0),html[a:b])
    return html[:a]+body+html[b:]
def dirs():
    ys=[]
    try: ys=json.load(io.open(os.path.join(ROOT,"tools","data","site.json"),encoding="utf-8")).get("ddi_years",[])
    except Exception: pass
    return [str(y) for y in ys]+["today","ilju","gunghap-ddi","terms"]
def run():
    n=0
    for d in dirs():
        for fp in glob.glob(os.path.join(ROOT,d,"*.html")):
            s=io.open(fp,encoding="utf-8").read(); t=emph_html(s)
            if t!=s: io.open(fp,"w",encoding="utf-8",newline="\n").write(t); n+=1
    return n
if __name__=="__main__":
    print("강조 적용", run(), "쪽")
