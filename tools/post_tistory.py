# -*- coding: utf-8 -*-
"""
티스토리 글 자동 발행 (2026-11-12 운영자 요청 '로그인만 내가 해 주고 올리는 건 네가')
  python tools/post_tistory.py [--dry] [--day YYYY-MM-DD]
- 글: tistory/posts/{오늘 한국 날짜}.json (tools/build_tistory.py가 준비)
- 로그인: 운영자가 크롬에서 티스토리에 로그인한 뒤 내보낸 쿠키를 GitHub Secret TISTORY_COOKIES에 넣어 둠
  (Cookie-Editor 확장의 JSON 내보내기 / cookies.txt / 'a=b; c=d' 어느 형식이든 읽음)
- 블로그 주소: Secret TISTORY_BLOG (예: naepalnaebon → naepalnaebon.tistory.com)
- 로그인이 풀렸으면 '다시 로그인 필요'로 실패(깃허브가 운영자 메일로 알림) → 쿠키만 새로 넣으면 됨
- 같은 날 이미 올렸으면(tistory/published.json) 또는 같은 제목 글이 블로그에 있으면 건너뜀
- --dry: 끝까지 채우되 '발행'은 누르지 않음, 단계별 화면을 tistory_debug/에 저장
"""
import io, os, re, sys, json, time
from datetime import datetime, timedelta, timezone

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DBG=os.path.join(ROOT,"tistory_debug")

def kst_today(): return (datetime.now(timezone.utc)+timedelta(hours=9)).date().isoformat()

def parse_cookies(raw):
    raw=(raw or "").strip(); out=[]
    if not raw: return out
    if raw.startswith("[") or raw.startswith("{"):
        data=json.loads(raw); data=data.get("cookies",data) if isinstance(data,dict) else data
        for c in data:
            dom=c.get("domain") or ".tistory.com"
            ck={"name":c["name"],"value":str(c["value"]),"domain":dom,"path":c.get("path","/"),
                "secure":bool(c.get("secure",True)),"httpOnly":bool(c.get("httpOnly",False))}
            exp=c.get("expirationDate") or c.get("expires")
            if isinstance(exp,(int,float)) and exp>0: ck["expires"]=float(exp)
            ss=(c.get("sameSite") or "").lower()
            ck["sameSite"]={"strict":"Strict","lax":"Lax","no_restriction":"None","none":"None"}.get(ss,"Lax")
            out.append(ck)
    elif "\t" in raw:   # cookies.txt
        for line in raw.splitlines():
            if not line or line.startswith("#") and not line.startswith("#HttpOnly_"): continue
            http=line.startswith("#HttpOnly_"); line=line.replace("#HttpOnly_","")
            p=line.split("\t")
            if len(p)<7: continue
            ck={"name":p[5],"value":p[6],"domain":p[0],"path":p[2],"secure":p[3]=="TRUE","httpOnly":http,"sameSite":"Lax"}
            if p[4].isdigit() and int(p[4])>0: ck["expires"]=float(p[4])
            out.append(ck)
    else:               # 'a=b; c=d'
        for part in raw.split(";"):
            if "=" in part:
                n,v=part.strip().split("=",1)
                out.append({"name":n,"value":v,"domain":".tistory.com","path":"/","secure":True,"httpOnly":False,"sameSite":"Lax"})
    return [c for c in out if "tistory" in c["domain"] or "kakao" in c["domain"]]

def shot(page,name):
    os.makedirs(DBG,exist_ok=True)
    try: page.screenshot(path=os.path.join(DBG,name+".png"),full_page=False)
    except Exception: pass

def first(page,sels,timeout=4000):
    for s in sels:
        try:
            el=page.locator(s).first; el.wait_for(state="visible",timeout=timeout); return el
        except Exception: continue
    return None

def main():
    dry="--dry" in sys.argv
    day=sys.argv[sys.argv.index("--day")+1] if "--day" in sys.argv else kst_today()
    blog=(os.environ.get("TISTORY_BLOG") or "").strip().replace(".tistory.com","").replace("https://","").strip("/")
    cookies=parse_cookies(os.environ.get("TISTORY_COOKIES"))
    if not blog or not cookies:
        print("TISTORY_BLOG 또는 TISTORY_COOKIES가 없어 건너뜀"); return 0
    pub_path=os.path.join(ROOT,"tistory","published.json")
    pub=json.load(io.open(pub_path,encoding="utf-8")) if os.path.exists(pub_path) else []
    if any(x.get("day")==day for x in pub) and not dry:
        print("오늘 글은 이미 올렸어요:",day); return 0
    f=os.path.join(ROOT,"tistory","posts",day+".json")
    if not os.path.exists(f):
        print("오늘은 올릴 글이 없어요:",day); return 0
    post=json.load(io.open(f,encoding="utf-8"))
    base=f"https://{blog}.tistory.com"

    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        br=pw.chromium.launch(); ctx=br.new_context(locale="ko-KR",viewport={"width":1400,"height":1000},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36")
        ctx.add_cookies(cookies); page=ctx.new_page()
        page.on("dialog",lambda d:d.dismiss())   # '작성 중인 글이 있어요' 같은 창은 취소(새로 쓰기)
        # 1) 로그인 확인 + 같은 제목 글이 있는지
        page.goto(base+"/manage/posts",wait_until="domcontentloaded"); time.sleep(3); shot(page,"1_posts")
        if "/manage" not in page.url or "login" in page.url:
            print("::error::티스토리 로그인이 풀렸어요. 크롬에서 다시 로그인한 뒤 쿠키를 TISTORY_COOKIES에 다시 넣어 주세요."); return 2
        if post["title"] in page.content() and not dry:
            print("같은 제목 글이 이미 있어요. 건너뜀"); pub.append({"day":day,"title":post["title"],"url":"(이미 있음)"}); save(pub_path,pub); return 0
        # 2) 새 글
        page.goto(base+"/manage/newpost",wait_until="domcontentloaded"); time.sleep(5); shot(page,"2_newpost")
        # 본문: 에디터(TinyMCE)에 HTML 그대로 넣기
        ok=page.evaluate("""h=>{ try{ const ed=window.tinymce&&tinymce.activeEditor; if(!ed) return false; ed.setContent(h); ed.fire('change'); return true;}catch(e){return false;} }""",post["html"])
        if not ok:
            print("::error::에디터를 찾지 못했어요(티스토리 화면이 바뀐 듯). tistory_debug 화면을 확인해 주세요."); shot(page,"x_editor"); return 3
        # 제목
        t=first(page,["#post-title-inp","textarea[placeholder*='제목']","input[placeholder*='제목']"])
        if not t: print("::error::제목 칸을 못 찾음"); shot(page,"x_title"); return 3
        t.click(); t.fill(post["title"])
        # 카테고리 (없으면 건너뜀)
        try:
            cb=first(page,["#category-btn","button:has-text('카테고리')"],2500)
            if cb:
                cb.click(); time.sleep(0.8)
                opt=page.locator(f"[role=option]:has-text('{post['category']}'), .mce-menu-item:has-text('{post['category']}'), li:has-text('{post['category']}')").first
                opt.click(timeout=2500)
        except Exception: print("카테고리 선택 건너뜀")
        # 태그
        tg=first(page,["#tagText","input[placeholder*='태그']"],2500)
        if tg:
            for x in post["tags"]:
                tg.click(); tg.type(x); tg.press("Enter"); time.sleep(0.2)
        shot(page,"3_filled")
        if dry:
            print("시험 모드: 발행 직전까지 채웠어요(발행 안 함)"); return 0
        # 3) 발행: 완료 → 공개 → 공개 발행
        b=first(page,["#publish-layer-btn","button:has-text('완료')"]); b.click(); time.sleep(1.5)
        o=first(page,["#open20","label:has-text('공개')"],2500)
        if o:
            try: o.check()
            except Exception: o.click()
        shot(page,"4_publish")
        p=first(page,["#publish-btn","button:has-text('공개 발행')","button:has-text('발행')"]); p.click()
        time.sleep(5); shot(page,"5_done")
        page.goto(base+"/manage/posts",wait_until="domcontentloaded"); time.sleep(3)
        link=page.locator(f"a:has-text('{post['title'][:20]}')").first
        url=link.get_attribute("href") if link.count() else base
        if url and url.startswith("/"): url=base+url
        print("발행 완료:",url)
        pub.append({"day":day,"title":post["title"],"url":url}); save(pub_path,pub)
        br.close()
    return 0

def save(p,data):
    json.dump(data,io.open(p,"w",encoding="utf-8"),ensure_ascii=False,indent=1)

if __name__=="__main__":
    sys.exit(main())
