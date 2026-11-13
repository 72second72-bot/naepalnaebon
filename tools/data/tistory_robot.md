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
   - 본문: 오른쪽 위 '기본모드'를 'HTML'로 바꾸고 html을 그대로 붙여 넣기 (고치거나 줄이지 말기).
     붙여 넣기가 안 되면 javascript로 tinymce.activeEditor.setContent(html) 해도 돼.
   - 제목: title 그대로 / 카테고리: category와 같은 이름 / 태그: tags를 하나씩 입력하고 엔터
   - '완료' → 공개 범위 '공개' → 발행일 '예약' → 날짜·시간을 publish_at(한국 시간)으로 → '예약 발행'
   - publish_at이 이미 지난 시각이면 그 편은 예약 대신 바로 '공개 발행'
4. 다 끝나면 manage/posts에서 예약 글 목록(날짜·제목)을 다시 확인해.
5. 로그인 화면·비밀번호·휴대폰 인증·로봇 확인이 나오면 멈추고 운영자에게 직접 해 달라고 알려 줘. 댓글·구독·다른 블로그 방문은 하지 마.

끝나면 mcp__claude-code-remote__send_message 로 {부모 세션} 에 결과를 보내 줘: 예약된 편 수, 날짜별 제목, 건너뛴 편과 이유, 막힌 점.
