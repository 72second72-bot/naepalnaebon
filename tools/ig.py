# -*- coding: utf-8 -*-
"""인스타그램 게시 공통 함수 (Graph API, 페이지 액세스 토큰). 환경변수 IG_USER_ID, IG_ACCESS_TOKEN 필요"""
import os, json, time, urllib.request, urllib.parse, urllib.error
API="https://graph.facebook.com/v26.0"
UID=os.environ.get("IG_USER_ID",""); TOK=os.environ.get("IG_ACCESS_TOKEN","")
def ready(): return bool(UID and TOK)
def _call(path,params,tries=4):
    """인스타 쪽 일시적 오류(is_transient, code 1·2)는 잠깐 쉬었다가 다시 시도"""
    data=urllib.parse.urlencode({**params,"access_token":TOK}).encode()
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(f"{API}/{path}",data=data),timeout=90) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            body=e.read().decode()[:500]; print("오류:",body)
            try: err=json.loads(body).get("error",{})
            except Exception: err={}
            if k<tries-1 and (err.get("is_transient") or err.get("code") in (1,2,4,-1)):
                time.sleep(20*(k+1)); print("다시 시도",k+2); continue
            raise
def _get(path,params):
    try:
        with urllib.request.urlopen(f"{API}/{path}?{urllib.parse.urlencode({**params,'access_token':TOK})}",timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e: print("오류:",e.read().decode()[:500]); raise
def _wait(cid):
    for _ in range(40):
        s=_get(cid,{"fields":"status_code"}).get("status_code")
        if s=="FINISHED": return
        if s=="ERROR": raise RuntimeError("이미지 처리 실패 "+cid)
        time.sleep(4)
def publish(urls,caption="",story=False):
    """urls 1개=사진, 여러 개=캐러셀(최대 10장), story=True면 스토리"""
    if story: c=_call(f"{UID}/media",{"image_url":urls[0],"media_type":"STORIES"})["id"]
    elif len(urls)==1: c=_call(f"{UID}/media",{"image_url":urls[0],"caption":caption})["id"]
    else:
        kids=[]
        for u in urls[:10]:
            k=_call(f"{UID}/media",{"image_url":u,"is_carousel_item":"true"})["id"]; _wait(k); kids.append(k)
        c=_call(f"{UID}/media",{"media_type":"CAROUSEL","children":",".join(kids),"caption":caption})["id"]
    _wait(c)
    return _call(f"{UID}/media_publish",{"creation_id":c})["id"]
def wait_online(urls,timeout=600):
    """방금 푸시한 이미지가 Vercel에 배포될 때까지 기다림"""
    t0=time.time()
    while time.time()-t0<timeout:
        try:
            if all(urllib.request.urlopen(urllib.request.Request(u,method="HEAD"),timeout=20).status==200 for u in urls): return True
        except Exception: pass
        time.sleep(15)
    return False

def recent_captions(limit=12):
    """최근 게시물 캡션 (이미 올린 건 다시 안 올리려고 확인용)"""
    try: return [m.get("caption","") for m in _get(f"{UID}/media",{"fields":"caption,timestamp","limit":limit}).get("data",[])]
    except Exception as e: print("최근 게시물 확인 실패:",e); return []

def publish_reel_file(path,caption,cover_ms=None):
    """동영상 파일을 인스타 서버로 직접 올려 릴스로 게시(재개 가능 업로드 방식, 영상 호스팅 불필요)
    cover_ms: 표지로 쓸 장면의 시각(밀리초). 없으면 첫 프레임(빈 배경)이 표지가 됨"""
    import os
    p={"media_type":"REELS","upload_type":"resumable","caption":caption,"share_to_feed":"false"}
    if cover_ms: p["thumb_offset"]=str(int(cover_ms))
    c=_call(f"{UID}/media",p)
    cid=c["id"]; size=os.path.getsize(path)
    req=urllib.request.Request(f"https://rupload.facebook.com/ig-api-upload/v26.0/{cid}",data=open(path,"rb").read(),method="POST",
        headers={"Authorization":f"OAuth {TOK}","offset":"0","file_size":str(size)})
    with urllib.request.urlopen(req,timeout=300) as r: print("업로드:",r.read().decode()[:200])
    for _ in range(60):   # 영상 처리는 1~3분 걸림
        st=_get(cid,{"fields":"status_code,status"})
        if st.get("status_code")=="FINISHED": break
        if st.get("status_code")=="ERROR": raise RuntimeError("영상 처리 실패: "+str(st))
        time.sleep(6)
    return _call(f"{UID}/media_publish",{"creation_id":cid})["id"]
