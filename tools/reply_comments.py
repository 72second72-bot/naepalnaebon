# -*- coding: utf-8 -*-
"""
우리 인스타 게시물에 달린 댓글에 자동 답글 (최근 게시물 12개, 3일 이내 댓글, 아직 답하지 않은 것만)
- 'OO일주' → 그 일주 풀이 링크 / 'O띠' → 오늘의 운세·신년운세 안내 / 질문 → 사이트 안내 / 그 밖 → 감사 인사
필요: IG_ACCESS_TOKEN에 instagram_manage_comments 권한. 없으면 오류만 출력하고 끝냄
.github/workflows/reply.yml이 2시간마다 실행
"""
import os, sys, re, json, time, hashlib, urllib.request, urllib.parse
from datetime import datetime, timedelta, timezone
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ig
if not ig.ready(): print("IG 키 없음"); sys.exit(0)
STEM="갑을병정무기경신임계"; BR="자축인묘진사오미신유술해"
ROM_S=["gap","eul","byeong","jeong","mu","gi","gyeong","sin","im","gye"]; ROM_B=["ja","chuk","in","myo","jin","sa","o","mi","sin","yu","sul","hae"]
ILJU={STEM[i%10]+BR[i%12]:ROM_S[i%10]+ROM_B[i%12] for i in range(60)}
ANIMALS=["쥐","소","범","호랑이","토끼","용","뱀","말","양","원숭이","닭","개","돼지"]
SITE="naepalnaebon.vercel.app"
THANKS=["고마워요! 🙏 내 사주와 오늘의 내 운세는 프로필 링크에서 무료로 볼 수 있어요","반가워요 😊 매일 아침 띠별 운세가 올라와요. 팔로우하고 받아 보세요!","댓글 고마워요 🍀 생년월일만 넣으면 내 사주 풀이가 바로 나와요 (프로필 링크)","좋은 하루 보내세요 ☀️ 친구 띠 운세도 확인해서 보내 주세요!"]
def pick(lst,key): return lst[int(hashlib.md5(key.encode()).hexdigest(),16)%len(lst)]
def reply_for(text,cid):
    t=text.replace(" ","")
    for kr,slug in ILJU.items():
        if kr+"일주" in t or (kr in t and "일주" in t):
            return f"{kr}일주시군요! 🔮 {kr}일주 성격·연애·직업 풀이는 여기서 볼 수 있어요 → {SITE}/ilju/{slug}.html"
    for a in ANIMALS:
        if a+"띠" in t:
            return f"{a}띠시군요! 🐾 년생별 자세한 운세와 2027년 신년운세는 {SITE}/today/ 에서 무료로 볼 수 있어요"
    if "?" in text or any(w in t for w in ["어떻게","어디서","뭐예요","궁금","알려"]):
        return f"궁금한 건 생년월일만 넣으면 바로 풀어 드려요 🙌 {SITE} (프로필 링크) 에서 무료로 확인해 보세요!"
    if len(t)<=2 and not re.search(r"[가-힣a-zA-Z]",t): return pick(THANKS,cid)   # 이모지만
    return pick(THANKS,cid)
me=ig._get(ig.UID,{"fields":"username"}).get("username","")
since=datetime.now(timezone.utc)-timedelta(days=3)
done=0
try:
    media=ig._get(f"{ig.UID}/media",{"fields":"id,timestamp","limit":12}).get("data",[])
except Exception as e: print("게시물 목록 실패",e); sys.exit(0)
for m in media:
    try: cs=ig._get(f"{m['id']}/comments",{"fields":"id,text,username,timestamp,replies{username}","limit":50}).get("data",[])
    except Exception as e: print("댓글 읽기 실패(권한 확인 필요):",e); sys.exit(0)
    for c in cs:
        if c.get("username")==me: continue
        if datetime.fromisoformat(c["timestamp"].replace("+0000","+00:00"))<since: continue
        if any(r.get("username")==me for r in c.get("replies",{}).get("data",[])): continue
        msg=f"@{c.get('username','')} "+reply_for(c.get("text",""),c["id"])
        try: ig._call(f"{c['id']}/replies",{"message":msg}); done+=1; print("답글:",c.get("text","")[:30],"→",msg[:40]); time.sleep(5)
        except Exception as e: print("답글 실패:",e)
        if done>=20: break
    if done>=20: break
print("답글",done,"개")
