# 티스토리 예약 발행 지시문 (운영자 PC 크롬에서 Claude가 실행)

2026-11-13 운영자 결정: 여러 편을 한 번에 '예약 발행'으로 걸어 둔다. 묶음은 클라우드 세션이
`python tools/build_tistory.py batch 12`로 만들어 배포하고(tistory/batch.json), 운영자 PC(브리지 환경)에
새 세션을 띄워 아래 지시문을 보낸다. 블로그: https://naepalnaebon.tistory.com (카카오 계정, 운영자가 로그인 유지)

---

내팔내본 티스토리(https://naepalnaebon.tistory.com)에 글 {N}편을 '예약 발행'으로 걸어 줘. 이 PC의 크롬(Claude in Chrome)으로 해 줘.

1. 묶음 목록: https://naepalnaebon.vercel.app/tistory/batch.json (posts 배열: publish_at·title·category·tags·html)
   한 편씩 하려면 https://naepalnaebon.vercel.app/tistory/posts/{날짜}.json 을 읽어도 돼(같은 내용).
2. 먼저 https://naepalnaebon.tistory.com/manage/posts 에서 이미 있는 글(발행·예약 모두) 제목을 확인해. 같은 제목이 있으면 그 편은 건너뛰어.
3. 한 편마다:
   - https://naepalnaebon.tistory.com/manage/newpost 열기 ('작성 중인 글' 창이 뜨면 취소 = 새로 쓰기)
   - 본문 (2026-11-13 확인: tinymce.activeEditor.setContent()로 넣으면 화면에만 보이고 저장되지 않아 13편이 빈 글이 됐음 — 절대 쓰지 말 것):
     ① 먼저 javascript로 window.confirm=()=>true (모드 바꿀 때 뜨는 확인 창이 크롬 조작을 멈춤)
     ② #editor-mode-layer-btn-open 클릭 → 화면에 보이는 .mce-tistory-mode-item 'HTML' 클릭
     ③ const cm=document.querySelector('.CodeMirror').CodeMirror; cm.focus(); cm.execCommand('selectAll'); cm.replaceSelection(html,'around','paste'); → cm.getValue()===html 확인
     ④ 다시 모드 메뉴 → '기본모드' (이때 본문으로 바뀜, 소제목·그림 수 확인)
     ⑤ PC 클립보드+Ctrl+V는 쓰지 말 것(다른 세션이 클립보드를 덮어써 엉뚱한 글이 붙은 적 있음)
   - 제목: title 그대로 / 카테고리: category와 같은 이름 / 태그: tags를 하나씩 입력하고 엔터
   - 대표 이미지(목록 썸네일, 2026-11-13): 본문 그림이 바깥 주소라 티스토리가 썸네일을 못 잡음 → '완료'로 연 발행 창의 '대표이미지'에 글의 thumb 주소 그림을 올림. 방법: 페이지 javascript로 const b=await (await fetch(thumb)).blob(); const f=new File([b],'thumb.jpg',{type:'image/jpeg'}); const dt=new DataTransfer(); dt.items.add(f); 대표이미지용 input[type=file].files=dt.files; change 이벤트 (사이트가 /img/blog·/share/weekly에 CORS 허용 헤더를 줌, vercel.json). 올라간 썸네일이 보이는지 확인
   - '완료'(#publish-layer-btn) → 공개 범위 '공개' → 발행일 '예약' → 날짜·시간을 publish_at(한국 시간)으로 → '예약 발행'(#publish-btn, 이름이 '공개 발행'으로 보여도 예약은 유지됨)
   - 저장한 뒤 그 글의 '수정'을 다시 열어 본문이 들어 있는지 꼭 확인하고 다음 편으로
   - publish_at이 이미 지난 시각이면 그 편은 예약 대신 바로 '공개 발행'
4. 다 끝나면 manage/posts에서 예약 글 목록(날짜·제목)을 다시 확인해.
5. 로그인 화면·비밀번호·휴대폰 인증·로봇 확인이 나오면 멈추고 운영자에게 직접 해 달라고 알려 줘. 댓글·구독·다른 블로그 방문은 하지 마.

끝나면 mcp__claude-code-remote__send_message 로 {부모 세션} 에 결과를 보내 줘: 예약된 편 수, 날짜별 제목, 건너뛴 편과 이유, 막힌 점.

---

## 이미 예약된 글 본문 바꾸기 (2026-11-13)
클라우드 세션이 `python tools/build_tistory.py batch-rebuild`로 같은 날짜·같은 글의 본문만 새로 만들면(tistory/batch.json, posts/{날짜}.json),
글 관리에서 각 예약 글의 '수정'(https://naepalnaebon.tistory.com/manage/post/{글번호})을 열어 위 ①~④ 방식으로 본문만 바꾸고 → 완료 → 예약 날짜·시간 그대로 → '공개 발행'(예약 유지). 제목·카테고리·태그는 그대로.
첫 묶음 글 번호: /2=11-13, /3=11-16, /4=11-18, /5=11-20, /6=11-23, /7=11-25, /8=11-27, /9=11-30, /10=12-02, /11=12-04, /12=12-07, /13=12-09 (글 관리 목록에서 제목으로 다시 확인)

## 블로그 꾸미기 재료 (2026-11-13)
- 프로필(블로그 아이콘) https://naepalnaebon.vercel.app/img/blog/profile.jpg (500×500, 인스타와 같은 로고) — 저장소 img/blog/profile.jpg
- 머리 그림(커버) https://naepalnaebon.vercel.app/img/blog/header.jpg (1920×640, 가운데 약 400px만 보임 → 글은 가운데에) — 저장소 img/blog/header.jpg
- 휴대폰 커버 https://naepalnaebon.vercel.app/img/blog/header_m.jpg (1080×600, 제목 두 줄 크게) — 767px 이하에서 CSS로 바꿔 보여 줌
- 2026-11-21 커버 바꾸는 법(브리지 세션 확인): PC 커버는 티스토리에 올린 그림 → 꾸미기 → 배너 섹션 이미지(두 번째 input[type=file])에 다시 올림. 휴대폰 커버는 CSS의 header_m.jpg 주소 끝 ?v=숫자를 올림. 커버 전체 링크는 스킨 HTML </body> 앞 .np-cover-link script(tools/data/tistory_skin.js). 스킨 html 편집기는 HTML·CSS 탭 모두 Monaco(monaco.editor.getEditors()) — CodeMirror 아님
- 스킨 CSS: 저장소 tools/data/tistory_skin.css (tools/는 배포 안 됨 → 클라우드 세션이 메시지로 내용 전달). 꾸미기 → 스킨 편집 → html 편집 → CSS 탭, 원래 CSS 백업 후 @import는 맨 처음·나머지는 맨 끝. [B] np-이름 선택자는 Odyssey 실제 클래스로 바꿔서
- 색: 강조 #D6304B, 그라데이션 #E5484D→#C2185B, 글자 남색 #1C2438, 연분홍 바탕 #FDEFF1

## 카드뉴스 넘겨 보기 (2026-11-14 운영자 '인스타용 카드는 옆으로 슬라이드해서 넘길 수 있게')
- 본문의 카드 그림 묶음은 `<div class="np-slide" style="display:flex;overflow-x:auto;scroll-snap-type:x mandatory…">` 안에 `<div class="np-sl">`+img (build_tistory.py slide_html). 휴대폰은 손가락으로 밀어 넘김.
- 스킨: tools/data/tistory_skin.css 끝 '카드뉴스 넘겨 보기' CSS를 스킨 CSS 맨 끝에, tools/data/tistory_skin.js(PC ‹ › 화살표)를 스킨 HTML의 </body> 바로 앞에. 저장소의 tools/는 배포되지 않으니 클라우드 세션이 내용을 메시지로 전달.
- 넣은 뒤 '수정'을 다시 열어 HTML 모드에서 class="np-slide"·style이 남아 있는지 확인(기본모드로 바꿀 때 편집기가 지우면 HTML 모드에서 바로 발행).
- 블로그 메뉴 순서: '🔮 무료 사주 보기'를 맨 앞(홈보다 앞)으로 (운영자 요청)
