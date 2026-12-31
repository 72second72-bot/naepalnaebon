"""인스타 연결(페이지 토큰) 점검: 유효한지·언제 만료되는지·데이터 접근 만료일만 읽어서 보여 줌 (토큰 글자는 안 찍음).
GitHub Actions '인스타 연결 점검'(token_check.yml)에서 수동 실행."""
import json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
TOK = os.environ.get("IG_ACCESS_TOKEN", "")
if not TOK: print("IG_ACCESS_TOKEN 없음"); sys.exit(0)
KST = timezone(timedelta(hours=9))
def day(t):
    return "만료 없음" if not t else datetime.fromtimestamp(t, KST).strftime("%Y-%m-%d %H:%M (한국)")
q = urllib.parse.urlencode({"input_token": TOK, "access_token": TOK})
try:
    d = json.load(urllib.request.urlopen(f"https://graph.facebook.com/v26.0/debug_token?{q}", timeout=30))["data"]
except Exception as e:
    print("점검 실패:", str(e).replace(TOK, "***")); sys.exit(1)
now = datetime.now(KST)
print("종류:", d.get("type"), "/ 앱:", d.get("application"))
print("유효:", d.get("is_valid"))
print("토큰 만료:", day(d.get("expires_at")))
da = d.get("data_access_expires_at")
print("데이터 접근 만료:", day(da))
if da:
    left = (datetime.fromtimestamp(da, KST) - now).days
    print("남은 날:", left, "일", "→ 곧 다시 연결 필요" if left < 14 else "")
print("권한:", ", ".join(d.get("scopes", [])))
if d.get("error"): print("오류:", d["error"].get("message"))
