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

# 댓글 예시 세 가지 유형: 공감(완전 내 얘기) / 질문(글쓴이가 답글 달기 좋음 → 대화가 이어짐) / 칭찬·저장(글쓴이 기분 좋은 말)
# {d}=글에 나온 띠, {il}=글에 나온 일주. 해당 이름이 없으면 그 문장은 건너뜀. 우리 계정·링크 홍보는 넣지 않음(스팸처럼 보임)
IDEAS={
 "saju":{
  "공감":["{il}일주인데 이거 완전 제 얘기예요 ㅋㅋ 소름 돋았어요","읽으면서 계속 고개 끄덕였어요 ㅋㅋ 딱 저네요","이거 보니까 제가 왜 그런지 좀 이해가 돼요 ㅋㅋ"],
  "질문":["{il}일주는 연애할 때도 이런 편인가요? 궁금해요 👀","혹시 일주별로 잘 맞는 직업도 다뤄 주실 수 있나요?","신강이랑 신약은 어떻게 구분하는 거예요? 늘 헷갈려요 ㅠㅠ","다음 편은 어떤 내용이에요? 기다릴게요!"],
  "칭찬·저장":["설명이 쉬워서 처음 보는 사람도 이해되겠어요 👍 저장해 둘게요 📌","정리 진짜 깔끔하네요 친구한테도 보내 줬어요","이렇게 쉽게 풀어 주시는 곳 처음 봐요 팔로우하고 갑니다 🙂"]},
 "gunghap":{
  "공감":["{d}띠인데 이거 보고 웃었어요 ㅋㅋ 완전 맞아요","저희 커플 얘기인 줄 알았어요 ㅋㅋ","친구랑 딱 이래요 ㅋㅋ 투닥거려도 못 떨어지는 사이"],
  "질문":["{d}띠랑 제일 잘 맞는 띠는 뭐예요? 👀","띠 궁합이랑 사주 궁합 중에 뭐가 더 잘 맞아요?","같은 띠끼리는 궁합 어떤 편이에요? 궁금해요"],
  "칭찬·저장":["궁합 이렇게 재밌게 정리해 주셔서 좋아요 👍 저장했어요","남자친구한테 바로 보냈어요 ㅋㅋ 좋은 글 감사해요","다른 띠 궁합도 기대할게요! 팔로우했어요 🙂"]},
 "unse":{
  "공감":["{d}띠인데 오늘 딱 맞네요 ㅋㅋ 조심해야겠어요","어제 진짜 이랬는데 소름이에요 ㅋㅋ","오늘 아침에 딱 필요한 말이었어요 ☀️"],
  "질문":["{d}띠는 이번 주 금전운도 괜찮을까요? 👀","1~2월생은 띠를 어떻게 봐야 해요? 늘 헷갈려요","운세는 몇 시부터 바뀌는 거예요? 자정 기준인가요?"],
  "칭찬·저장":["매일 챙겨 보는 운세예요 오늘도 감사해요 🙏","좋은 말만 골라 담아 갈게요 🍀 저장!","아침마다 보는 낙이에요 ㅋㅋ 팔로우하고 갑니다"]},
 "psych_test":{
  "공감":["저는 2번이었어요 ㅋㅋ 완전 제 얘기","소름 돋게 맞아요 ㅋㅋ 들킨 기분","친구랑 같이 해 봤는데 완전 갈렸어요 ㅋㅋ"],
  "질문":["다들 몇 번 나왔어요? 저는 2번이요 ㅋㅋ","혹시 1번이랑 3번은 잘 맞는 사이예요?","다음엔 연애 편도 해 주실 수 있나요? 👀"],
  "칭찬·저장":["이런 테스트 너무 좋아요 저장해 두고 친구들한테 돌릴게요 📌","재밌게 잘 봤어요! 다음 것도 기대할게요 🙂"]},
 "psych":{
  "공감":["오늘 필요한 말이었어요 위로받고 가요 🙏","읽다가 괜히 울컥했어요","딱 요즘 제 마음이에요… 혼자가 아니었네요"],
  "질문":["작가님은 이럴 때 어떻게 버티세요? 궁금해요","이 글 캡처해서 배경화면으로 써도 될까요? 힘들 때 보려고요","혹시 이런 글 매일 올라오나요? 챙겨 보고 싶어요"],
  "칭찬·저장":["좋은 글 감사해요 오늘 밤은 푹 잘 수 있을 것 같아요","친구한테도 보내 줬어요 같이 힘내려고요 🙂","저장해 두고 힘들 때마다 꺼내 볼게요 📌"]}}
def ideas(kind,cap,key):
    """댓글 예시 세 가지(공감·질문·칭찬저장 하나씩). 그대로 쓰지 말고 게시물 보고 살짝 바꿔 쓰기"""
    ddi=next((a for a in ANIMALS if a+"띠" in cap),None)
    il=re.search(f"([{STEMS}][{BRS}])일주",cap); il=il.group(1) if il else None
    if kind=="psych" and re.search(r"테스트|유형|번|고르|골라|vs|VS",cap): kind="psych_test"
    out=[]
    for ty,pool in IDEAS[kind].items():
        ok=[p for p in pool if ("{d}" not in p or ddi) and ("{il}" not in p or il)]
        out.append({"t":ty,"s":pick(ok,key+ty).replace("{d}",ddi or "").replace("{il}",il or "")})
    return out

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
