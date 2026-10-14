# -*- coding: utf-8 -*-
"""오늘 들러 볼 게시물 목록 (2026-10-14, MBTI석사과정 tools/engage.py와 같은 방식)
인스타 공식 API로 해시태그 게시물을 '읽기만' 하고, 댓글·좋아요·팔로우는 운영자가 직접 (자동으로 하면 인스타 규칙 위반)
인스타 규칙: 해시태그 검색은 한 계정이 7일에 서로 다른 해시태그 30개까지 → 아래 고정 목록(14개)만 씀
  python tools/engage.py test   읽기 권한 시험
  python tools/engage.py build  → engage/today.json (관리자 페이지 manage.html '들러 볼 게시물' 탭이 읽음)"""
import os, sys, io, json, re, hashlib
from datetime import datetime, timedelta, timezone
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ig
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 묶음: 사주 / 궁합 / 운세 / 심리 (14개, 바꾸면 7일 30개 한도 안에서)
TAGS={"saju":["사주","사주팔자","일주","사주공부"],
      "gunghap":["궁합","띠궁합"],
      "unse":["오늘의운세","운세","띠별운세"],
      "psych":["심리테스트","연애심리","공감글","위로글","심리"]}
LABEL={"saju":"사주","gunghap":"궁합","unse":"운세","psych":"심리·공감"}
ANIMALS=["쥐","소","범","호랑이","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]
STEMS="갑을병정무기경신임계"; BRS="자축인묘진사오미신유술해"
HANGUL=re.compile(r"[가-힣]")
# 홍보·상담·판매 게시물은 뺌 (점집·타로 가게, 이벤트 미끼, 공구 등)
PROMO=re.compile(r"타로|상담|예약|문의|카톡|오픈채팅|원데이|클래스|할인|이벤트|공구|협찬|광고|DM|디엠|프로필 링크|링크 클릭|신청|전화|구매|판매|가격|원\)|쿠폰|부적")
# 묶음과 관계있는 글만 (해시태그만 붙이고 딴 얘기 하는 글 빼기)
TOPIC={"saju":re.compile(r"사주|일주|팔자|오행|명리|대운|십신|일간|운세|띠"),
       "gunghap":re.compile(r"궁합|띠|연애|커플|사이|케미"),
       "unse":re.compile(r"운세|띠|별자리|오늘|행운|운"),
       "psych":re.compile(r"마음|심리|공감|위로|당신|나를|감정|관계|연애|유형|테스트|사람")}
KST=timezone(timedelta(hours=9))
def pick(lst,key): return lst[int(hashlib.md5(key.encode()).hexdigest(),16)%len(lst)]

def ideas(kind,cap,key):
    """댓글 예시 2개 (그대로 쓰지 말고 게시물 보고 살짝 바꿔 쓰기). 우리 계정·링크 홍보는 넣지 않음(스팸처럼 보임)"""
    ddi=next((a for a in ANIMALS if a+"띠" in cap),None)
    il=re.search(f"([{STEMS}][{BRS}])일주",cap)
    if kind=="saju":
        if il: pool=[f"{il.group(1)}일주인데 완전 제 얘기예요 ㅋㅋ 소름",f"{il.group(1)}일주 친구한테 바로 보내 줬어요 👀",f"{il.group(1)}일주 설명 중에 제일 와닿아요 저장해 둘게요 📌"]
        else: pool=["사주 이렇게 쉽게 풀어 주시니까 이해가 잘 돼요!","제 일주도 궁금해지네요 👀 다음 편 기대할게요","저장해 두고 천천히 읽어 볼게요 📌","이거 보고 제 사주 다시 찾아봤어요 ㅋㅋ 신기해요"]
    elif kind=="gunghap":
        if ddi: pool=[f"{ddi}띠인데 이거 보고 남자친구 띠랑 바로 맞춰 봤어요 ㅋㅋ",f"{ddi}띠 궁합 은근 맞는 것 같아서 웃었어요 ㅋㅋ",f"{ddi}띠 친구들한테 공유했어요 👀"]
        else: pool=["궁합 보는 거 너무 재밌어요 ㅋㅋ 저희도 해 봐야겠어요","이거 보고 친구랑 바로 띠 맞춰 봤어요 ㅋㅋ","궁합 설명 쉽게 해 주셔서 좋아요 👍","저희 커플은 몇 점일지 궁금하네요 ㅋㅋ"]
    elif kind=="unse":
        if ddi: pool=[f"{ddi}띠인데 오늘 딱 맞네요 ㅋㅋ 조심해야겠어요",f"{ddi}띠 좋다니까 하루 시작이 기분 좋네요 ☀️",f"{ddi}띠 오늘 운세 챙겨 갑니다 🙏"]
        else: pool=["오늘 운세 딱 맞네요 ㅋㅋ 조심해야겠어요","매일 챙겨 보는 운세예요 ☀️ 오늘도 감사해요","좋은 말만 골라 담아 갈게요 🍀","아침마다 보는 낙이에요 ㅋㅋ 오늘도 화이팅!"]
    elif re.search(r"테스트|유형|번|고르|골라|vs|VS",cap):   # 고르기·유형 글
        pool=["저는 2번이었어요 ㅋㅋ 다들 몇 번이에요?","친구랑 같이 해 봤는데 완전 갈렸어요 ㅋㅋ","이거 완전 제 얘기라 저장했어요 📌","소름 돋게 맞아요 ㅋㅋ 친구한테 보냈어요"]
    else:   # 위로·공감 글
        pool=["오늘 필요한 말이었어요 위로받고 가요 🙏","읽다가 괜히 울컥했어요 저장해 둘게요 📌","좋은 글 감사해요 오늘 밤은 푹 잘 수 있을 것 같아요","친구한테도 보내 줬어요 같이 힘내려고요 🙂"]
    a=pick(pool,key); b=pick([x for x in pool if x!=a] or pool,key+"b")
    return [a,b]

def build():
    today=datetime.now(KST).date().isoformat(); out={"date":today,"labels":LABEL,"lists":{}}
    seen=set()
    for kind,tags in TAGS.items():
        rows=[]
        for t in tags:
            print("해시태그",t,flush=True)
            try:
                hid=ig._get("ig_hashtag_search",{"user_id":ig.UID,"q":t})["data"][0]["id"]
                for edge in ("top_media","recent_media"):
                    r=ig._get(f"{hid}/{edge}",{"user_id":ig.UID,"fields":"id,caption,permalink,like_count,comments_count,timestamp,media_type","limit":25})
                    for m in r.get("data",[]):
                        cap=m.get("caption") or ""
                        if m["id"] in seen or not HANGUL.search(cap) or PROMO.search(cap) or "내팔내본" in cap or not TOPIC[kind].search(cap): continue
                        seen.add(m["id"])
                        lk,cm=m.get("like_count") or 0,m.get("comments_count") or 0
                        age=(datetime.now(timezone.utc)-datetime.fromisoformat(m["timestamp"].replace("+0000","+00:00"))).total_seconds()/3600
                        if age>72: continue
                        # 점수: 반응이 있으면서 댓글이 너무 많지 않은(우리 댓글이 묻히지 않는) 최근 게시물
                        score=min(lk,3000)/(1+cm/30)/(1+age/24)
                        rows.append({"tag":t,"url":m["permalink"],"likes":lk,"comments":cm,"hours":round(age),"type":m.get("media_type"),
                                     "cap":re.sub(r"\s+"," ",cap)[:90],"ideas":ideas(kind,cap,m["id"]),"score":round(score,1)})
            except Exception as e: print("건너뜀",t,e)
        rows.sort(key=lambda x:-x["score"]); out["lists"][kind]=rows[:6]   # 묶음마다 6개, 모두 24개(하루 10~15개만 해도 충분)
        print(kind,len(rows),"개 중",len(out["lists"][kind]),"개")
    os.makedirs(os.path.join(ROOT,"engage"),exist_ok=True)
    io.open(os.path.join(ROOT,"engage","today.json"),"w",encoding="utf-8",newline="\n").write(json.dumps(out,ensure_ascii=False,indent=1))
    for kind,rows in out["lists"].items():
        print("==",kind)
        for x in rows[:3]: print(" ",x["url"],x["likes"],x["comments"],f'{x["hours"]}시간',"|",x["cap"][:40],"|",x["ideas"][0])

def test():
    print("해시태그 검색:",ig._get("ig_hashtag_search",{"user_id":ig.UID,"q":"사주"}))
if __name__=="__main__":
    if not ig.ready(): print("IG 키 없음"); sys.exit(0)
    {"test":test,"build":build}[sys.argv[1] if len(sys.argv)>1 else "build"]()
