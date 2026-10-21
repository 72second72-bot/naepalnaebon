# 사주 운세 홈페이지 프로젝트

## 프로젝트 개요
누구나 이름·성별·생년월일시(양력/음력, 윤달)·출생지를 입력하면 사주 원국, 평생 운의 열쇠, 일평생 대운, 올해 남은 달부터 내년 12월까지 월별 연애·일재물·건강 운을 무료로 보여주는 공개 웹사이트.
원본 프로토타입과 최초 인수인계 문서는 `인수인계파일/files/`에 그대로 보관 (수정하지 않음, 비교 기준).

- 운영자: 황민수 (도시계획 엔지니어, 개발은 비전공. 설명은 쉬운 한국어로)
- 기본 언어: 한국어 / 폰트: Pretendard, 한자는 Noto Serif KR

## 확정된 결정 (2026-10-07)
- 호스팅: **Vercel** (GitHub 연결 자동 배포)
- 빌드 도구 없음: 브라우저가 바로 읽는 ES 모듈 정적 사이트 (PC에 Node.js 미설치)
- 입력 정보는 서버에 **저장하지 않음**. 공유 링크는 URL 파라미터만으로 구현
- AI 상세 풀이는 실시간 AI API를 쓰지 않음 → **미리 써 둔 문장 라이브러리를 계산 결과로 조합** (운영비 0원, 문장은 개발 시 Claude가 작성·검토)
- 출생지 목록: 괄호 표기 없음 (강원 영서/영동, 경북 내륙/동해안으로 구분). 시·군 단위 세분화는 보류
- 테마: 기본 밝게, 오른쪽 위에서 밝게/어둡게/시스템 선택 (선택값은 브라우저 localStorage에 기억)
- 월별 운 분석 기간: 항상 올해 남은 달(이번 달 포함) ~ 내년 12월. 달 이름은 월운이 시작하는 양력 달 기준 (예: 10월 8일 한로~11월 6일 = 10월)
- Supabase: HMS Solution Center 프로젝트를 공유하되 `saju` 스키마로 분리 (2026-10-07 사용자 결정). 방문·실행·공유 통계 저장
- 통계 수집 (사용자 결정, 2026-10-07): 생년월일시·출생지·성별·사주 결과 요약·유입 경로·기기는 모든 실행에서 저장. 이름은 '이름 저장 동의'(2026-10-08부터 기본 해제, 원하면 체크) 시 그대로, 해제 시 홍*동처럼 가림(서버 saju._mask에서도 처리). 궁합은 두 사람을 한 행에 저장(partner jsonb), 첫 번째 사람의 동의 선택을 함께 적용. IP 미저장
  - 법적 주의(사용자에게 안내함): 미리 체크된 동의는 유효성 논란 소지, 궁합 상대는 본인 동의 아님
- 보관: 자동 삭제 없음. 관리자 페이지에서 CSV 백업 후 '이 날짜 이전 정리'(purge_before)
- 디자인: 강조색은 빨간 계열(--accent #D6304B, 버튼 그라데이션 #E5484D→#C2185B)로 통일, 배경 음영은 따뜻한 회색. 점수 점·대운 막대는 4점 이상만 강조색
- 궁합 관계 선택: 연인/친구/직장 동료/가족 (공유 링크 &r=). 관계에 따라 제목·월별 표 기준(연인=연애운, 동료=일·재물운, 친구·가족=평균)·배우자 별 표시가 바뀜
- 궁합 추가 항목: 유형 이름, 케미 레이더(6축), 싸움 TOP3, 하면 좋은 말, 12띠 궁합표, 좋은 날(앞으로 45일 일진과 두 사람 일지·일간·필요 오행 비교, 상위 5일), 데이트 추천
- 결과 디자인: 키워드 칩, 이번 달 운세 게이지, 나의 능력치 육각형, 인생 운 흐름 그래프, 월별 흐름 접기(처음 3개월 펼침), 공유 카드는 위·아래 같은 큰 카드(이모지 버튼), 이번 달은 분홍 세로 음영, 테마 선택은 맨 아래. 결과를 다 그린 뒤 scrollToResult()로 결과 맨 위로 이동
- 궁합 점수 (2026-10-08 변경): 영역 가중평균 w의 백분위(무작위 3만 쌍으로 잰 W_CDF, 같은 w는 두 사람 생년월일 해시로 고르게 분배)를 목표 비율에 맞춘 점수로 변환. 90점대 12%·80점대 38%·70점대 32%·60점대 13%·50점대 5%(2026-10-10 사용자 요청으로 넉넉하게, 40점대 없음). 결과에 '이 점수, 상위 몇 %일까?' 버튼(누르면 상위 %와 분포 막대). 계산 규칙(w)을 바꾸면 W_CDF를 다시 재야 함
- 궁합 연애 중 보너스 (2026-10-10): 관계 '연인'일 때 '우리 지금 사귀는 중' 체크 + 사귄 기간(100일 전 +2 설렘 버프 / 1년 안 +3 콩깍지 / 1~3년 +4 서로 길들인 / 3년 넘음 +5 세월이 증명한, 최대 100점). 사주 점수(base)는 그대로 보여 주고 '+ 보너스'로 따로 표시, 상위 %는 보너스 빼고 계산. 공유 링크 &c=1~4 (js/gunghap.js DATING_BONUS). 통계: score 칸=보너스 뺀 사주 궁합 점수, 사귀는 중이면 page='gunghap·lover·사귐1~3년+4'처럼 기간·보너스를 붙여 저장(보여 준 점수=score+보너스)
- 관리자 통계 기간: 오늘/7일/한 달/1년/전체, 한국 시간 00시 기준. 오늘은 시간별, 3개월 초과는 월별 막대
- 관리자 방문 세 가지 (2026-10-16): 요약 맨 앞 '페이지 열람'(모든 열람, 광고 클릭 ad· 기록은 뺌) / '방문자 (하루 1번)'(new_today) / '처음 온 기기 (누적 1번)'(하루 첫 방문 중 revisit=false). DB 변경 없음
- 결과 다듬기 (2026-10-20, 외부 평가 반영·운영자 승인): ① 사주 결과 맨 위 '⏱ 30초 요약' 카드(main.js summaryHTML: 일주 풀이 첫 문장 · 능력치 상위 2 · 오늘 해 볼 일 · 연애/일·돈/성향/앞으로 흐름/찰떡 상대 바로 가기) ② 점수에 'n/5' 표시(render.js dots, myday.js stars, 게이지) ③ 공유 '이름·생년월일 가리고 공유하기' 기본 켬(share.js priv, 사주·궁합 모두): 링크에선 이름 n만 빠짐(생년월일은 결과 계산에 필요), 이미지·스토리는 .pv-off로 .pv-name·.pv-birth 숨김, 궁합은 .pv-alt '첫 번째 분/두 번째 분'으로 바꿈
- 첫 화면 소개 상자 (2026-10-21, 운영자 C안 선택): index·gunghap 머리 부분을 연분홍 둥근 상자(.hero)로 묶고 오행은 릴스와 같은 그림 아이콘(img/el/*.png = tools/data/emoji 축소본, 흙은 산 그림을 새로 그림 / 흰 타일 + 오행 색 한자, PC만 오른쪽에 비스듬히 쌓기, 휴대폰(≤600px)은 작은 타일 한 줄). 휴대폰에선 오늘의 운세 배너 숨김·설명은 짧은 문장(.pc-only/.m-only)으로 입력칸이 첫 화면에 보이게. 메뉴 '띠별 운세'→'신년 운세', 메뉴 아이콘 뒤 분홍 버블 없앰. 타로·신년 운세·오늘의 운세도 머리 부분 분홍 상자(신년·오늘은 build_pages.py hero_wrap이 today/·연도 폴더 페이지에 자동 적용). 쿠팡 고지 문구는 한 줄로 줄임(js/coupang.js DISCLOSURE, 정적 페이지 build_pages.py는 예전 문구). 오늘의 운세 배너+행운템은 .hero-row 두 칸. 휴대폰(≤520px) 메뉴는 아이콘 위·글자 아래 한 줄(모든 페이지 공통 CSS)
- 관리자 궁합 점수 자세히 (2026-10-14): DB 변경 없이 page 문자열(사귐기간+보너스)을 admin.js ghInfo()로 풀어 브라우저에서 집계. 최종(보너스 포함)·사주 궁합(보너스 제외) 점수대, 관계, 사귄 기간, 보너스 분포, 평균. 기록 표·CSV에도 관계·사귄 기간·보너스·최종 점수 열
- 관리자 '결과 보기' (2026-10-14): 기록 줄을 누르거나 버튼 → 저장된 입력값으로 공유 링크를 만들어 새 탭으로 결과 열기. 주소에 &adm=1을 붙여 방문·실행·공유 통계에서 뺌(stats.js ADMIN_VIEW). 윤달 여부·가려진 이름은 저장 안 돼 평달·가린 이름으로 열림
- Supabase 대시보드 작업: SQL 편집기 내용은 monaco.editor.getEditors()[0].setValue()로 넣고, 한 글자 입력 후 Run (그냥 Run을 누르면 빈 쿼리로 인식됨)
- 공유 링크 형식: #s=코드 (궁합 #a=..&b=..), 코드는 입력값 JSON을 base64url로 바꾼 것. 예전 #y=… 형식도 읽음

## 이미지 디자인 통일 (2026-10-10 사용자 요청)
- 인스타·SNS 이미지는 모두 사이트와 같은 디자인: 흰 바탕·연분홍 면(#FDEFF1)·빨강 그라데이션(#E5484D→#C2185B)·남색 글자(#1C2438)·둥근 흰 카드+은은한 그림자·오행 색·로고 '내팔(남색)내본(빨강)'. 공통 함수 tools/brand.py를 쓴다. 크림색 종이·검은 굵은 테두리 스티커 같은 다른 계정 느낌은 쓰지 않는다. 한자는 Noto Serif KR 굵게(Pretendard엔 한자 없음)
- 고정 배너: tools/insta_banner.py (3장 이어지는 가로 배너, 프로필 격자는 가운데 3:4만 보이니 글은 장마다 가운데)

## 배포
- 인스타그램 @naepalnaebon_official (크리에이터 계정, 페이스북 페이지 '내팔내본'에 연결). Meta 앱 '내팔내본'(ID 1112217208024197). GitHub Secrets IG_USER_ID=17841421552527680, IG_ACCESS_TOKEN=페이지 액세스 토큰(만료 없음, 데이터 액세스 만료 2027-01-06 표시 → 12/28 점검 예약). 2026-10-08 첫 자동 게시 성공
- 이름(2026-10-08 사용자 결정): **내팔내본** (내 팔자 내가 본다) · 사주/궁합/운세, 영문 naepalnaebon. 도메인은 구입 안 함 → https://naepalnaebon.vercel.app 이 기본 주소, 옛 hms-saju.vercel.app은 301로 넘김
- 사이트: https://naepalnaebon.vercel.app (옛 hms-saju.vercel.app은 넘김)
- 저장소: https://github.com/72second72-bot/naepalnaebon (2026-10-19 HMS-saju에서 이름 변경, 옛 주소는 GitHub가 넘겨 줌. main 브랜치에 push하면 Vercel이 자동 배포)
- `.vercelignore`로 인수인계파일·CLAUDE.md·tests·.claude는 배포에서 제외 (공개 주소로 404 확인)

## 파일 구조
```
index.html          사주 보기 (입력 폼은 js/person.js가 채움)
gunghap.html        궁합 보기 (두 사람 입력)
tarot.html + js/tarot.js + js/tarot_cards.js  타로 (2026-10-15, 메뉴 맨 끝 🃏): 메이저 22장 정·역방향 × 오늘(1장)·연애·일공부·재물(3장: 지나온 흐름·지금·앞으로) 문장. 이름·생년월일 필수. 같은 사람·같은 날·같은 질문은 어느 기기에서도 같은 결과 — 섞는 순서 = 이름+생년월일+한국 날짜+질문 해시, 고르는 재미는 두되 뒤집히는 카드는 덱 맨 위부터(어느 자리를 눌러도 같음), 같은 기기는 localStorage tarot2:날짜:질문:누구로 '오늘 이 질문은 이미 뽑았어요'. 결과: 꽉 찬 SVG 일러스트 카드(js/tarot.js cardSVG, 카드별 바탕색·무늬 js/tarot_more.js, 역방향은 카드째 뒤집음) + 키워드·질문별 풀이·카드 이야기·조언(오늘은 행운 색·물건, 3장은 '세 장 이어 읽기'+열쇠) + 오늘 일진 천간이 내 일간에게 어떤 십신인지 한 줄. 통계는 visit page=tarot, 뽑으면 tarot·뽑기·질문 → 관리자 '타로' 탭
  기간 (2026-10-15 운영자 결정): ☀️ 오늘의 카드(1장, 하루 한 번) / 💞💼💰 이번 주 연애·일공부·재물(3장: 지난주의 흐름·이번 주·다음 주로 이어질 흐름, 한국 시간 월~일 한 주에 한 번, 섞기·잠금은 그 주 월요일 날짜). 주간 카드의 조언 문장은 wk()로 '오늘'→'이번 주'. 서버는 supabase/saju_update_4.sql(saju._tarot_d: today=오늘, 나머지=그 주 월요일)
  서버 기록 (2026-10-15 사용자 요청, supabase/saju_update_3.sql): saju.tarot 표(같은 who·한국 날짜·질문은 한 줄, unique) + tarot_check(오늘 이미 뽑았나)·tarot_draw(기록, 이미 있으면 처음 카드 돌려줌)·get_tarot(관리자). who = 브라우저에서 SHA-256('naepalnaebon|이름|생년월일'), 이름 원문은 안 보냄(가린 이름만 저장). 함수가 없거나 끊기면 예전처럼 기기 기억만으로 동작. 관리자 '타로' 탭 '타로 기록 (서버)': 기록 수·사람 수·역방향 비율·질문별·많이 나온 카드 TOP10·나이대·최근 100건
privacy.html        개인정보처리방침 (문의 72second@naver.com)
guide.html          이용 안내 (계산 방식, 참고용 고지)
og.png, favicon.svg 링크 미리보기 이미지, 사이트 아이콘
css/style.css       스타일 (라이트/다크)
js/engine.js        계산 엔진: 절기·사주 기둥·대운·십신·합충·원국 분석·월운 기간·음력 변환
js/texts.js         해석 문장 데이터 (일간 성향, 십신 문장, 오행 행운 등)
js/interpret.js     점수와 문장 계산 (평생 기운, 대운 평가, 월운 평가)
js/render.js        결과 HTML 생성
js/util.js          조사(은/는) 처리, HTML 이스케이프 등
js/ilju.js          60일주 풀이 (성격 n / 남성 연애 m / 여성 연애 f / 일·재물 j)
js/detail_texts.js  상세 풀이 상황별 문단 (십신 묶음, 신살, 배우자 자리, 재물, 건강, 세운, 대운, 조언, 사주 구조 패턴 13종)
js/johu.js          태어난 계절(조후) 풀이: 일간 10 × 계절 4
js/pillars.js       태어난 해(어린 시절)·태어난 시(말년) 기둥 풀이: 천간 십신별 각 10
js/detail.js        상세 풀이 조합 로직 (결과 화면 맨 아래 '상세 풀이' 섹션)
js/main.js          사주 보기 실행 + 공유 버튼
js/person.js        한 사람 입력 폼(재사용), 입력 검증, 공유 링크 인코딩(# 뒤에 담음), 분석 기간
js/theme.js         테마 선택 + 숨은 관리자 입구(맨 아래 '화면' 글자를 3초 안에 5번 누르면 manage.html, 2026-10-16). 관리자 로그인한 기기는 localStorage naepal_admin_dev=1 → 바닥글 오른쪽 아래 작은 '관리' 링크, manage.html 맨 아래 '이 기기 등록 해제'
js/loading.js       분석 중 화면 (기본 6초, 공유 링크로 들어오면 3초)
js/gunghap.js       궁합 계산·화면 (일간 관계 / 일지 / 년지 띠 / 오행 보완 → 53~98점)
js/gh_score.js      궁합 점수 공식 공용(일간·지지 관계, W_CDF, scoreFromPct) — gunghap.js와 match.js가 같이 씀 (2026-10-20 분리, 분리 전후 점수 같음 확인)
js/match.js         나와 찰떡인 사람 (2026-10-20 운영자 승인, 사주 결과 맨 아래 '찰떡' 탭): 내 나이 ±7년(만 15세 이상) 모든 날짜를 궁합 공식으로 계산 → 상대 일주별 평균 TOP5(같은 일지는 2개까지, 예시 생일 3개 → 궁합 보기 링크) · 잘 맞는 띠(삼합 4·8살 차이 > 육합, 충 6살 차이는 노력형) · 찰떡인 사람 특징(EL_TRAIT 성격·분위기·데이트) · 재미로 보는 인연 힌트(연애운 높은 달 2개, 필요한 오행의 장소). 시간은 점수에 거의 영향 없어 '모름'으로 계산. 콕 집는 장소·외모 예언은 하지 않음
js/gunghap_texts.js 궁합 문장 (관계 유형·띠·점수 등급)
js/gunghap_texts2.js 궁합 문장 2 (일간 조합 55편 STEM_PAIR, 상대가 나에게 어떤 존재 VIEW, 대화·돈·주도권·감정·갈등 해결, 둘 다 없는/많은 오행)
js/gunghap_texts3.js 궁합 문장 3 (관계별 표현 REL, 유형 이름 아이콘, 데이트 추천 DATE_EL, 싸움 포인트 FIGHT, 하면 좋은 말 WORDS)
js/gunghap_talk.js  궁합 대화 카드 '💬 서로에게 물어볼 질문' 3개 (2026-10-20, 다툼 뒤 '질문' 탭): ① 가장 약한 영역(AREA_Q) ② 상대 일간 오행(EL_Q) ③ 관계별 가벼운 질문(FUN_Q), 동료는 존댓말·그 밖은 반말, 두 사람 생일로 고정 선택, '질문 복사해서 보내기'(share page gunghap·talk)
js/glossary.js      용어 풀이 (용어 56개: 점선 밑줄 + 누르면 말풍선, 결과 맨 아래 용어 사전). 일상어와 겹치는 말은 정규식 앞뒤 조건으로 거름
js/charts.js        그래프 부품 (육각형 레이더·꺾은선·반원 게이지 SVG). 사주: 나의 능력치·이번 달 게이지·인생 운 흐름 / 궁합: 케미 그래프
js/resultnav.js     결과 화면 위쪽 항목 바로가기 탭 (sticky, 읽는 위치 따라 강조)
js/share.js         공유 카드: 링크 복사·공유하기·이미지로 저장(html2canvas, 요약 카드)·PDF로 저장(인쇄 CSS)
js/stats.js         통계 기록 (Supabase URL·공개 키 설정 위치, 비어 있으면 통계 꺼짐)
js/admin.js, manage.html  관리자 통계 페이지 (2026-10-08 admin.html에서 주소 변경, robots.txt에는 적지 않음) (비밀번호는 Supabase saju.admin에 bcrypt로 저장)
supabase/saju_setup.sql  최초 설정 (saju 스키마, events/admin 테이블, log_event/get_stats) — 2026-10-07 실행 완료
supabase/saju_update_2.sql  2차 확장 (deleted_at 삭제함, get_records 검색·삭제함 보기, trash/restore/destroy_records, empty_trash) — 2026-10-07 실행 완료 (get_stats는 DB 안에서 해당 줄만 치환해 적용, 결과는 파일과 동일)
supabase/saju_update_3.sql  3차 타로 기록(saju.tarot, tarot_check/tarot_draw/get_tarot) — 2026-10-15 실행 완료
supabase/saju_update_4.sql  4차 타로 기간(주간 질문은 월요일 날짜로 기록) — 2026-10-16 실행 완료
supabase/saju_update_1.sql  1차 확장 (전체 저장·이름 가림·궁합 한 줄·유입/기기/결과 항목·get_records·purge_before, 자동 삭제 제거) — 2026-10-07 실행 완료
tools/build_pages.py 검색용 정적 페이지 생성기: `python tools/build_pages.py` 실행 → 2027/(띠별 신년운세 13쪽), ilju/(60일주 61쪽), gunghap-ddi/(띠 궁합 79쪽), sitemap.xml 생성. 문장을 고치면 다시 실행 후 커밋
tools/build_more.py  60일주·띠 궁합 페이지 함수 (js/ilju.js, js/johu.js를 읽어 씀)
tools/promo_cards.py SNS용 카드 이미지(1080×1350) 생성 → promo/2027/ (배포 제외)
promo/sns/shot.html + make.ps1  인스타 게시물(1080×1350)·스토리(1080×1920) 카드: 실제 결과 화면(가상 예시 인물)을 틀에 넣어 크롬 headless로 캡처 → promo/sns/out/ (로컬 서버 켠 뒤 make.ps1 실행)
tools/og_make.py     링크 미리보기 이미지 생성 (Pretendard 글꼴 필요, 윈도우 경로) — og.png는 2026-10-15부터 tools/og_main.html(HTML) + tools/og_shot.sh(크롬 캡처)로 만듦: 카톡 작은 미리보기에서도 읽히게 글자 크게, 월별 표 뺌, 사주·궁합·타로
tools/build_today.py 오늘의 띠별 운세: today/index.html + today/날짜.html + today/insta.jpg(1080×1350)·insta-story.jpg(1080×1920) + sitemap 갱신. 문장 tools/data/today_texts.json, 글꼴 tools/fonts, 띠 아이콘 tools/data/icons. 일진은 2000-01-01=戊午 기준 (엔진과 일치 확인)
.github/workflows/today.yml     매일 한국 00:05 build_today 실행 → 커밋(작성자 황민수) → Vercel 배포
.github/workflows/newyear.yml   매년 한국 10월 1일 tools/build_year.py 실행 → 다음 해 {연도}/ 띠별 운세 13쪽 + og-{연도}.png + 메뉴·배너 링크를 새해로 (tools/data/site.json에 연도 목록·현재 연도)
tools/build_year.py  연도별 띠별 신년운세 생성기 + 년생별 페이지({연도}/{출생년도}.html, 그해 기준 17~77세 61쪽: 천간 십신 10종×나이대 7구간 문장(tools/data/born_texts.json) + 납음 30종 + 삼재 + 띠 흐름). tools/data/ddi{연도}.json(직접 쓴 글)이 있으면 우선, 없으면 tools/data/newyear_texts.json 규칙(그해 띠와의 관계 7종 + 천간 오행 5종 + 띠 성향)으로 조합. 2027은 직접 쓴 글
.github/workflows/instagram.yml 매일 한국 07:30 tools/post_instagram.py로 인스타 게시물+스토리 (Secrets IG_USER_ID·IG_ACCESS_TOKEN 없으면 건너뜀)
tools/build_terms.py 사주 용어 사전 terms/ (67개 + 목록). 문장 tools/data/terms_A~D.json (A 기본 B 십신 C 합충·신살 D 구조 패턴). 결과 화면 용어 말풍선의 '자세히 보기'가 여기로 연결(js/glossary.js SLUG)
tools/build_weekly.py + post_weekly.py + .github/workflows/weekly.yml  인스타 주간 캐러셀: 월 20:30 이번 주 띠별 운세(6장), 화 20:30 60일주 시리즈 #n(5장, 2026-10-13=#1 갑자부터 매주). 이미지는 share/weekly/에 커밋·배포 후 게시. 수동 실행 시 dry=true면 시험만
tools/reply_comments.py + .github/workflows/reply.yml  2시간마다 우리 게시물 댓글에 자동 답글(일주→풀이 링크, 띠→오늘의 운세, 질문→사이트, 그 밖→감사). 토큰에 instagram_manage_comments 필요(2026-10-09 앱에 권한 추가)
자동 게시 안정화: today/instagram/weekly 예약을 여러 번 걸고 이미 올렸으면 건너뜀(GitHub 예약 실행은 몇 시간 늦거나 빠질 수 있음). 모든 인스타·답글 작업이 시작할 때 tools/ensure_today.py로 오늘 운세가 없으면 만들어 커밋(답글이 2시간마다라 하루 10번 넘게 보충 기회)
.github/workflows/tip.yml  매일 12:30 깨알정보 카드뉴스 5장(build_weekly.py tip): 홀짝으로 사주 용어(terms 67, 인기 용어부터)↔띠 궁합(78쌍). 2026-10-09=#1. 이미지 글꼴에 한자가 없어 nohan()으로 한자 제거. 세로 스토리(1080×1920)도 함께 게시(수동 실행 시 story_stamp 입력하면 스토리만). 하이라이트는 API 미지원 → 운영자가 앱에서 직접 추가
.github/workflows/rank.yml  매일 21:30 '오늘의 순위표'(build_weekly.py rank → tools/insta_pin2.py card 디자인): 짝수 날 사주 일간별(rank_texts.json + pin_ranks.json, '내 일간 찾는 법' 2장째), 홀수 날 12띠별(rank_ddi.json + pin_ranks.json). 2026-10-10=#1. 포스텔러 인스타 참고. 새 주제는 각 파일 끝에 추가
매일 운세 게시물은 넘겨 보기 5장(띠별 + 년생별 4장, today/insta_2~5.jpg)
tools/build_reel.py + post_reel.py + .github/workflows/reel.yml  (2026-10-21부터 토 18:30 주 1회, 운영자 요청 '릴스 너무 잦음') 릴스 (2026-10-15 운영자 요청: 저녁엔 내일 것을 미리 — post_reel이 내일 날짜로 만들고 build_reel.SAY='내일'로 '오늘 ~' 주제 글을 '내일 ~'로, 캡션 'N월 N일(요일) 미리 보기 · …', 예약이 자정 넘어 밀리면 건너뜀. 「오늘의 한 줄」은 예약이 14시 넘어 밀리면 건너뜀): 요일별 주제 순위(월 재회 연락·화 짝사랑·수 금전운·목 고백·금 주말 데이트·토 오늘 운·일 다음 주, tools/data/reel_texts.json) 1080×1920 약 26초 움직이는 영상(2026-10-11 개편): PIL로 프레임마다 그려 ffmpeg로 바로 인코딩. 장면 표지→어떻게 골랐나→3·2·1위(별이 하나씩, 1위 색종이)→4~12위 전체 순위→사주 안내. 효과음(띵·팝·휙·짜잔)+리듬 배경음 직접 합성). 영상은 저장소에 안 올리고 ig.publish_reel_file로 파일 직접 업로드(재개 가능 업로드). 수동 실행 dry=true면 영상·장면 사진을 결과물로
tools/build_meme_reel.py + post_meme_reel.py + .github/workflows/meme.yml  (2026-10-21부터 월·수·금 12:00 주 3회, 게시일만 세어 CYCLE3 pick·chat·ohaeng·vs·chat·steps 순서) 공감 밈 릴스(새 사람 유입용, hori.chat 참고): steps 단계 밈 → ohaeng 오행별 반응 → vs 상상 vs 현실 → chat 대화 썰을 날마다 번갈아(2026-10-12 시작). 글 tools/data/meme_reels.json, 이모지 PNG tools/data/emoji(리눅스엔 컬러 이모지 글꼴이 없어 로컬에서 만들어 커밋). 위에 내팔내본 로고 고정, 끝은 '내 팔자 내가 본다' 브랜드 장면. 남의 사진·연예인 짤은 저작권 때문에 쓰지 않음
생활 심리 시리즈 (2026-10-14 사용자 결정, unse.wiki 참고: 사주를 앞세우지 않고 생활·심리로 시작해 끝에서 사주로 잇기, 새 시리즈는 반말·저장/태그/보내기 유도):
  tools/build_life.py why + .github/workflows/why.yml   수·토 20:30 「그럴 만한 이유」 넘겨 보기 6장(표지 → 유형 3 → 사주로 보면 → 너는 몇 번?). 글 tools/data/why_texts.json 16편(차례대로, 끝에 추가)
  tools/build_life.py line + .github/workflows/line.yml 매일 08:30 「오늘의 한 줄」 1장: 띠별 마음 한 줄(오늘 총운 hi/mid/lo에 따라 tools/data/line_texts.json에서 고름)
  tools/build_life.py real + .github/workflows/real.yml 목·일 20:30 「생활 사주 꿀팁」 사진 넘겨 보기 9장 (2026-10-16 운영자 승인, 2026-10-22=#1): 표지(사진+큰 제목) → 7장(작은 머리말·분홍 제목·흰 줄·번호 목록, 1편은 분야별 질문 5개씩) → 사이트 결과 화면 캡처(tools/data/shot_real.png) 마무리. 글 tools/data/real_texts.json 8편(끝에 추가). 사진은 Secret PEXELS_API_KEY(Pexels) 또는 PIXABAY_API_KEY(Pixabay, 2026-10-19 추가)가 있으면 검색어로(둘 다 무료·상업 가능, 내려받아 이미지에 합성), 없으면 어두운 빛망울 배경. 남의 인스타 사진·연예인 사진 금지
  대화 썰(chat) 22편 2026-10-16 다시 씀: 실제 카톡처럼 짧고 자연스럽게, 억지 반전·사주 끼워 넣기 줄임
  공감 밈 릴스에 「너라면?」 고르기(pick, meme_reels.json pick 12편): 2026-10-15부터 7일 순서 pick·chat·ohaeng·pick·vs·chat·steps (그 전 날짜는 예전 순서, 이어서 고름)
tools/engage.py + .github/workflows/engage.yml  오늘 들러 볼 게시물 (2026-10-14, MBTI석사과정과 같은 방식): 매일 07:40 해시태그 14개(사주·궁합·운세·심리, 7일 30개 한도) 최근 72시간 게시물을 읽기만 → engage/today.json(robots 제외) → 관리자 '들러 볼 게시물' 탭에 링크 + 댓글 예시 3유형(공감·질문·칭찬저장 하나씩, 복사). 댓글·팔로우는 운영자가 직접(자동은 인스타 규칙 위반). 홍보·상담 게시물은 PROMO로 뺌
tools/topic_pause.py 잠시 쉬는 주제 (2026-10-14 운영자 요청): 2026년 말까지 이별·재회(재회·헤어진·이별·전 애인 등) 글은 공감 밈 릴스·순위 릴스에서 빼고 다음 글로. 2027-01-01부터 저절로 다시 나옴
tools/ig.py          인스타 게시 공통 함수(사진·캐러셀·스토리, 배포 대기). 릴스 표지: build.cover_ms(첫 장면이 다 나타난 시각)를 thumb_offset으로 넘김(2026-10-13, 전에는 첫 프레임=빈 배경이 표지)
js/emph.js           긴 풀이 문단 강조 (사주·궁합 결과): 첫 문장 굵게(요점)·첫 '~세요' 문장 연분홍 형광펜(할 일)·조심/주의 빨강·'N월' 굵게. markTerms보다 먼저 호출. 정적 페이지(신년운세·today·ilju·gunghap-ddi·terms)는 tools/emph_pages.py가 같은 규칙으로 처리
js/myday.js          오늘의 내 운세 (결과 화면 '오늘' 탭): 오늘 일진 천간의 십신 + 일지 관계(합·충 등) + 필요한 오행으로 점수. 결과 링크를 즐겨찾기하면 매일 바뀜
결과 화면 추가 장치 (js/main.js): AI에게 더 물어보기(계산된 사주 복사), 궁합 초대 링크(gunghap.html#i=코드, 보낸 사람이 두 번째 칸), 공유 카드 '스토리 이미지'(9:16, share.js saveStory)
js/coupang.js        쿠팡 파트너스 행운템 (2026-10-13 운영자 승인, ID AF1322845): 결과 '가까이하면 좋은 것' 아래 필요한 오행별 버튼(목 공기정화식물·화 캔들·토 도자기 머그·금 실버 반지·수 미니 어항 검색 링크) + 수수료 고지. 홈·궁합의 신뢰 문구는 '광고 약간 있음'으로, privacy.html에 안내. 2026-10-13 확장: 오행 색 버튼(한자 배지·머리말·'보러 가기' 알약, lsBtn / tools/build_pages.py luck_html), 자리=홈·궁합 메인(오늘 일진 오행 todayLuck)·결과 '운의 열쇠'·'오늘' 탭·오늘의 운세·일주 61·띠 궁합 79. 2026-10-13 다양화(광고 피로 줄이기): 물건 목록은 js/luck_items.js 한 곳(오행마다 4개, url 빈 칸은 건너뜀, build_pages.py도 같은 파일을 읽음). 날짜·자리(slot)마다 돌려 보여 주고 정적 페이지는 페이지마다 다르게, 결과 화면은 첫 화면 행운템과 같은 물건이면 뺌. '오늘' 탭은 광고 대신 무료 행운 팁(LUCK_TIPS, luckTip). 새 링크는 운영자가 쿠팡 파트너스에서 만들어 url에 넣으면 됨. js/outlink.js: 광고 클릭 세기(2026-10-16, visit page='ad·자리·물건', new_today=false, 관리자 기기 제외 → 관리자 '광고' 탭 adsPanel) + 인앱 브라우저(카톡→kakaotalk://web/openExternal, 안드로이드 인스타 등→intent)에서 바깥 브라우저·쿠팡 앱으로 넘김(링크 주소는 그대로)
js/share.js 스토리 (2026-10-14): 스토리 카드 아래 '@naepalnaebon_official' 흰 알약 태그 + '태그하고 올리면 스토리에서 소개' 문구(main.js·gunghap.js sc-foot), 버튼 '📸 인스타 스토리', 저장 뒤 storyGuide() 안내창(올리는 법 + 계정·링크 복사). 태그된 스토리는 운영자가 앱에서 '스토리에 추가'
js/kakao.js          카카오톡 공유 (KAKAO_JS_KEY 비어 있으면 버튼 숨김)
tools/data/          생성기 문장 원본 (ddi2027.json, ddi_traits.json). tools/는 배포 제외
og.png / og-gunghap.png / og-2027.png  링크 미리보기 이미지 (그래프가 들어간 디자인)
robots.txt, sitemap.xml  검색 등록용 (관리자 페이지는 검색 제외)
tests/test.html     검증 사례 테스트 (브라우저에서 열면 PASS/FAIL 표시)
```

## 로컬에서 보기
`python -m http.server 5173` 실행 후 http://localhost:5173 (테스트: /tests/test.html)
※ ES 모듈이라 파일을 더블클릭(file://)으로 열면 동작하지 않음

## 검증 사례 (tests/test.html)
1996-07-26 11:00 남(서울) → 丙子 乙未 甲子 己巳, 대운 4세 순행 / 2000-01-01 → 己卯 丙子 戊午 / 1988-02-04 10:00 → 丁卯 癸丑 己丑 (입춘 전) / 음력 2000.1.1 → 양력 2000.2.5
모듈 분리 후 원본과 결과 문장 전체가 동일함을 확인함 (양력·남·시간 입력 / 음력·여·시간 모름)

## Supabase 공유 시 원칙 (중요)
HMS Solution Center는 사내 업무용 플랫폼이므로 데이터·권한이 절대 섞이면 안 됨.
1. 별도 스키마 `saju` 사용, API 노출 스키마에 `saju` 추가
2. 모든 테이블에 RLS 활성화, 익명 사용자는 필요한 최소 동작만 허용
3. 프론트엔드에는 anon key만. service_role 키는 코드에 넣지 않음
4. 로그인 기능 없음 (Supabase Auth 사용자 목록이 HMS와 섞이므로)
5. 작업 전 기존 HMS 스키마·정책·함수 목록을 먼저 확인하고, 기존 것은 수정하지 않음

## 단계별 작업 계획
1. ~~모듈 분리 + 검증 테스트~~ (완료)
2. ~~정적 배포: GitHub 저장소 → Vercel 연결~~ (완료)
3. ~~URL 공유 링크~~ (완료: 주소의 # 뒤에 입력값을 담아 서버로 전송되지 않음)
4. ~~상세 풀이 문장 라이브러리~~ (완료: 60일주×4편 + 상황별 문단 약 80개, 1인당 약 2,000~3,000자. 무작위 2,000건 오류 없음 확인)
   - 2차 보강 (완료): 조후 40편, 사주 구조 패턴 13편(재다신약·군겁쟁재·관살혼잡·상관견관·식신제살·살인상생·관인상생·식상생재·재생관·인성/식상/비겁과다·균형, 최대 2개 표시), 년주·시주 20편 → 1인당 약 2,600~3,800자. 상세 풀이 항목: 성격 / 짜임새 / 연애 / 일·재물 / 건강 / 어린 시절과 말년 / 올해·내년·대운 / 조언
   - 남은 후보: 같은 내용의 다른 표현(문단별 2~3버전), 궁합 기능
5. Supabase `saju` 스키마: 방문·공유 통계 (개인정보 없이 집계만)
6. ~~운영 준비: 개인정보처리방침, 이용 안내~~ (완료)
7. ~~OG 미리보기 이미지, 궁합 기능, 분석 중 화면~~ (완료) / 남은 선택: 방문 통계(Vercel Web Analytics), 광고·후원, 일간 '나' 표시 개선

## 알려진 개선 과제
- (다음에 준비) 결과 화면 '연애운'에 의미 안내 한 줄: 연애운 점수 = 인연의 별(남 재성·여 관성)·도화·배우자 자리 합 등으로 '만날 기회와 매력이 늘어나는 정도', 좋은 사람인지는 궁합으로 (2026-10-09 사용자 보류)
- 현재 대운 판단이 "올해 − 출생년" 근사치 → 생일 전이면 1살 어긋날 수 있음
- 음력 변환은 브라우저 `Intl` dangi 달력 의존 → 미지원 브라우저 대비 필요할 수 있음

## 작업 원칙
- 운영자가 비개발자이므로 각 단계마다 무엇을 왜 하는지 짧게 설명하고, 키 발급·대시보드 설정 등 사람이 해야 하는 일은 클릭 단위로 안내
- 비밀키는 절대 코드나 저장소에 커밋하지 않음 (`.env` + `.gitignore`)
- HMS Solution Center 관련 리소스는 읽기만 하고 변경 전 반드시 확인 받기
- 계산 엔진이나 문장을 바꾼 뒤에는 tests/test.html을 통과하는지 확인
