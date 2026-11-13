# 어두운 화면 일괄 보완 (2026-11-14 운영자 '다른 부분도 다크모드 테스트해서 어색한 곳 고쳐 줘')
# 사용: python tools/dark_css.py css/style.css  (css 맨 끝 '어두운 화면 일괄 보완' 블록을 지우고 다시 만듦 — 새 규칙은 NEW에 추가)
# 점검: 로컬 서버(5175) 켠 뒤 node tools/dark_scan.js system  → 대비 낮은 글자·튀는 밝은 상자 목록(경로는 파일 안 S 바꿔서)
# ① css에서 '어둡게'를 골랐을 때만 적용되던 규칙(:root[data-theme="dark"] …)을 휴대폰 '시스템' 어두운 모드용(@media)으로 그대로 복사
# ② 어두운 화면 규칙이 아예 없던 밝은 상자·칩·막대를 어두운 바탕 + 밝은 글자로
import io, re, sys
p = sys.argv[1]
s = io.open(p, encoding="utf-8").read()
MARK = "/* ===== 어두운 화면 일괄 보완 (2026-11-14) ===== */"
if MARK in s:
    s = s[:s.index(MARK)].rstrip() + "\n"

def top_rules(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    i, n, depth, start, out = 0, len(css), 0, 0, []
    while i < n:
        c = css[i]
        if c == "{":
            if depth == 0:
                sel = css[start:i].strip(); body_start = i + 1
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                out.append((sel, css[body_start:i])); start = i + 1
        elif c == ";" and depth == 0:
            start = i + 1
        i += 1
    return out

dup = []
for sel, body in top_rules(s):
    if sel.startswith("@"):
        continue
    parts = [x.strip() for x in sel.split(",")]
    if parts and all(re.match(r'^(:root)?\[data-theme="dark"\]', x) for x in parts):
        conv = ",".join(re.sub(r'^(:root)?\[data-theme="dark"\]', ':root:not([data-theme="light"])', x) for x in parts)
        dup.append(conv + "{" + body.strip() + "}")

NEW = [
 # 작은 그림 타일(이모지): 하얀 칸 → 은은한 반투명
 ".ch-tile,.mx-chi,.lf-ic,.top-card .tc-char .ch-tile{background:rgba(255,255,255,.10)!important;box-shadow:none!important}",
 ".ss-good .ss-ic{background:rgba(245,180,0,.16)}.ss-charm .ss-ic{background:rgba(229,72,77,.18)}.ss-trait .ss-ic{background:rgba(123,97,217,.2)}.ss-care .ss-ic{background:rgba(90,140,230,.2)}",
 ".ss-good .ss-tag{background:rgba(245,180,0,.16);color:#F5CF6A}.ss-charm .ss-tag{background:rgba(229,72,77,.18);color:#FF8FA3}.ss-trait .ss-tag{background:rgba(123,97,217,.2);color:#BBA8FF}.ss-care .ss-tag{background:rgba(90,140,230,.2);color:#9CC2FF}",
 # 나의 행운 세트·가까이/멀리할 것
 ".lk-set{background:rgba(255,255,255,.05)!important;box-shadow:none;border:1px solid rgba(255,255,255,.08)}",
 ".lk-set.el-bg-목{background:linear-gradient(160deg,rgba(46,155,114,.22),rgba(46,155,114,.06))!important}.lk-set.el-bg-화{background:linear-gradient(160deg,rgba(229,72,77,.22),rgba(229,72,77,.06))!important}.lk-set.el-bg-토{background:linear-gradient(160deg,rgba(217,154,30,.22),rgba(217,154,30,.06))!important}.lk-set.el-bg-금{background:linear-gradient(160deg,rgba(170,180,200,.2),rgba(170,180,200,.05))!important}.lk-set.el-bg-수{background:linear-gradient(160deg,rgba(90,140,230,.24),rgba(90,140,230,.06))!important}",
 ".lk-set b,.lk-set em,.lk-v{color:#F1F2F6}.lk-k,.lk-set small{color:#AEB4C2}",
 ".lk-chip{background:rgba(46,155,114,.18);color:#8EE0BB}.lk-chip.no{background:rgba(255,255,255,.06);color:#B9BECB;border-color:rgba(255,255,255,.18)}",
 # 궁합: 점수 도장·막대·분포·카드 안 알약·좋은 날 달력·자세히
 ".sv-stamp{background:rgba(20,14,18,.55)}",
 ".sv-track{background:linear-gradient(90deg,rgba(255,255,255,.14) 0%,#6B2A3A 40%,#C93F5C 75%,#E5484D 100%)}",
 ".gh-top-card .gh-pct,.gh-pct{background:rgba(255,255,255,.05)!important}",
 ".gh-bars .bt,.gk-bar,.gd-bar{background:rgba(255,255,255,.10)}",
 ".lf-p{background:rgba(255,255,255,.08);color:#C9CDD8}.lf-tag{background:rgba(214,48,75,.2);color:#FF8FA3}",
 "details.lf-more>summary{background:rgba(214,48,75,.2);color:#FF8FA3}",
 ".gh-days.cal li{background:var(--surface);box-shadow:none}.gh-days.cal .gd-d{color:var(--ink)}.gh-days.cal .gd-why{background:rgba(214,48,75,.2);color:#FF8FA3}",
 ".rc-c{background:var(--surface);box-shadow:none}",
 # 우리 모임
 ".g-need{background:linear-gradient(135deg,rgba(214,48,75,.16),rgba(214,48,75,.05))}",
 # 신년운세 달별 막대
 ".ny-bar:not(.hi):not(.lo) i{background:rgba(255,255,255,.16)}.ny-bar.lo i{background:rgba(150,165,200,.35)}",
 # 신살 카드(2026-11-14 운영자 '다크모드도 뒷 배경 색이 들어가는 게 좋으려나?'): 바탕이 페이지와 같아 테두리만 보였음 → 종류 색을 옅게 깐 카드
 ".ss-card{background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.03) 70%);border-color:rgba(255,255,255,.10);box-shadow:none}",
 ".ss-good{background:linear-gradient(160deg,rgba(245,180,0,.13),rgba(255,255,255,.03) 65%);border-color:rgba(245,180,0,.22)}.ss-charm{background:linear-gradient(160deg,rgba(229,72,77,.15),rgba(255,255,255,.03) 65%);border-color:rgba(229,72,77,.26)}.ss-trait{background:linear-gradient(160deg,rgba(123,97,217,.17),rgba(255,255,255,.03) 65%);border-color:rgba(123,97,217,.28)}.ss-care{background:linear-gradient(160deg,rgba(90,140,230,.16),rgba(255,255,255,.03) 65%);border-color:rgba(90,140,230,.28)}",
 # MBTI×사주 한마디 형광펜(연분홍 형광펜에 흰 글자라 안 보임)
 ".mx-tip{background:linear-gradient(transparent 58%,rgba(214,48,75,.45) 58%)}",
 # 12띠 궁합표 좋은 칸 글자
 "table.ddi td.dt-good{color:#fff}",
 # 행운 숫자 칸(흰 칸에 밝은 글자가 되던 것)
 ".lk-set .lk-nums b{background:rgba(255,255,255,.10);color:#FF8FA3;box-shadow:none}",
 # 추천 장소·활동 칩
 ".rc-ch span{background:rgba(214,48,75,.18);color:#FFB3C1}",
 # 우리 모임 점수표 연한 칸
 ".g-b3{background:#8E2F47;color:#fff}.g-b2{background:#5E2836;color:#F3C9D1}.g-b1{background:rgba(255,255,255,.08);color:#C9CDD8}",
 # 머리 상자 안 흰 알약 버튼(우리 모임 궁합 보기·내 사주로 신년운세 보기) → 어두운 알약
 ".hero .seo-btn{background:rgba(255,255,255,.08);color:#FF8FA3;border:1px solid rgba(255,255,255,.14);box-shadow:none}",
 # 기본 버튼(케미 지도 보기·카드 섞기·내 사주 전체 보기 등): 어두운 화면에선 밝은 회색 → 빨강 그라데이션
 ".btn:not(.line){background:linear-gradient(135deg,#E5484D,#C2185B);color:#fff}",
]
def scope(rule, pref):
    out = []
    for part in rule.split("}")[:-1]:
        sel, body = part.split("{", 1)
        out.append(",".join(pref + " " + x.strip() for x in sel.split(",")) + "{" + body + "}")
    return "".join(out)
css = "\n" + MARK + "\n/* ① '어둡게' 전용이던 규칙을 '시스템'(휴대폰 어두운 모드)에도 */\n@media (prefers-color-scheme:dark){\n" + "\n".join(dup) + "\n}\n"
css += "/* ② 새로 맞춘 곳 */\n" + "\n".join(scope(r, ':root[data-theme="dark"]') for r in NEW)
css += "\n@media (prefers-color-scheme:dark){\n" + "\n".join(scope(r, ':root:not([data-theme="light"])') for r in NEW) + "\n}\n"
s += css
io.open(p, "w", encoding="utf-8").write(s)
print("복사한 규칙", len(dup), "새 규칙", len(NEW))
