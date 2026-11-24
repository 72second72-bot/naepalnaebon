-- 내팔내본 5차 (2026-11-24 보안 점검): 기록 폭주 막기 + 관리자 비밀번호 더 단단하게
-- 실행: Supabase 대시보드 → SQL Editor → 이 파일 전체 붙여 넣기 → Run (saju 스키마만 바꿈, HMS 쪽은 건드리지 않음)
--
-- 왜: log_event·tarot_draw는 누구나 부를 수 있는 공개 함수라, 누가 프로그램으로 수십만 번 부르면
--     HMS Solution Center와 같이 쓰는 DB 용량을 채워 HMS까지 느려지거나 멈출 수 있음.
--     → 최근 1분 기록이 300건(평소의 수백 배)을 넘거나, 오늘(한국 시간) 기록이 30,000건을 넘으면 그 뒤 기록은 조용히 버림.
--     사이트 화면은 그대로 동작하고 통계만 그 시간 동안 안 쌓임.

-- 폭주 확인 (방문·실행 기록)
create or replace function saju._flood_events() returns boolean
language sql stable set search_path = '' as $$
  select (select count(*) from saju.events where created_at > now() - interval '1 minute') >= 300
      or (select count(*) from saju.events
          where created_at >= (((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul')) >= 30000
$$;
-- 폭주 확인 (타로 기록)
create or replace function saju._flood_tarot() returns boolean
language sql stable set search_path = '' as $$
  select (select count(*) from saju.tarot where created_at > now() - interval '1 minute') >= 120
      or (select count(*) from saju.tarot where d = (now() at time zone 'Asia/Seoul')::date) >= 10000
$$;
revoke all on function saju._flood_events(), saju._flood_tarot() from public, anon, authenticated;

-- 기록 남기기 (1차 내용 그대로 + 폭주 확인 한 줄)
create or replace function saju.log_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  k  text    := p->>'kind';
  c  boolean := coalesce((p->>'consent')::boolean, false);
  me jsonb;
begin
  if k is null or k not in ('visit','saju','gunghap','share') then return; end if;
  if length(p::text) > 3000 then return; end if;
  if saju._flood_events() then return; end if;   -- 5차: 기록 폭주 막기
  me := saju._person(p, c);
  insert into saju.events (kind, page, device, new_today, consent,
                           src, referrer, via_share, revisit, os, browser, screen,
                           name, gender, age_band, cal, birth_y, birth_m, birth_d, birth_time, time_known,
                           place, ilju, ilgan, ddi, strength, el_many, el_few, score, partner)
  values (
    k,
    left(p->>'page', 30),
    case when p->>'device' in ('mobile','pc') then p->>'device' end,
    (p->>'new_today')::boolean,
    c,
    left(p->>'src', 30),
    left(p->>'referrer', 80),
    (p->>'via_share')::boolean,
    (p->>'revisit')::boolean,
    left(p->>'os', 20),
    left(p->>'browser', 20),
    left(p->>'screen', 20),
    me->>'name', me->>'gender', (me->>'age_band')::int, me->>'cal',
    (me->>'birth_y')::int, (me->>'birth_m')::int, (me->>'birth_d')::int, me->>'birth_time', (me->>'time_known')::boolean,
    me->>'place', me->>'ilju', me->>'ilgan', me->>'ddi', me->>'strength', me->>'el_many', me->>'el_few',
    case when p->>'score' ~ '^\d{1,3}$' then (p->>'score')::int end,
    case when jsonb_typeof(p->'partner') = 'object' then saju._person(p->'partner', c) end
  );
exception when others then
  return;
end $$;

-- 타로 기록 (4차 내용 그대로 + 폭주 확인 한 줄)
create or replace function saju.tarot_draw(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb := p->'cards'; r jsonb; dd date;
begin
  if p->>'who' !~ '^[0-9a-f]{64}$' or p->>'topic' not in ('today','love','work','money') then return null; end if;
  if jsonb_typeof(c) <> 'array' or jsonb_array_length(c) not in (1,3) or length(c::text) > 200 then return null; end if;
  if saju._flood_tarot() then return null; end if;   -- 5차: 기록 폭주 막기
  dd := saju._tarot_d(p->>'topic');
  insert into saju.tarot (d, topic, who, name, birth_y, birth_m, birth_d, cards, device, src)
  values (dd, p->>'topic', p->>'who', saju._mask(left(p->>'name', 20)),
          case when p->>'birth_y' ~ '^\d{4}$' then (p->>'birth_y')::int end,
          case when p->>'birth_m' ~ '^\d{1,2}$' then (p->>'birth_m')::int end,
          case when p->>'birth_d' ~ '^\d{1,2}$' then (p->>'birth_d')::int end,
          c,
          case when p->>'device' in ('mobile','pc') then p->>'device' end,
          left(p->>'src', 30))
  on conflict (who, d, topic) do nothing;
  select t.cards into r from saju.tarot t where t.who = p->>'who' and t.topic = p->>'topic' and t.d = dd;
  return r;
end $$;

-- 관리자 비밀번호 저장 방식을 더 느린 bcrypt(비용 10)로: 비밀번호를 마구 넣어 보는 공격이 약 16배 느려짐.
-- 함수만 바뀌고 지금 비밀번호는 그대로. 아래 맨 끝 줄로 새 비밀번호를 정하면 그때부터 적용.
create or replace function saju.set_admin_password(pw text) returns void
language sql security definer set search_path = '' as $$
  insert into saju.admin (id, pw_hash) values (1, extensions.crypt(pw, extensions.gen_salt('bf', 10)))
  on conflict (id) do update set pw_hash = excluded.pw_hash;
$$;
revoke all on function saju.set_admin_password(text) from public, anon, authenticated;

-- 권한 다시 확인 (공개로 부를 수 있는 함수는 예전과 같음)
grant execute on function saju.log_event(jsonb), saju.tarot_draw(jsonb) to anon, authenticated;

-- (선택) 새 비밀번호 정하기: 따옴표 안을 12자 이상(영문 대소문자·숫자·기호 섞어서)으로 바꾼 뒤 이 줄만 따로 실행.
--        실행한 뒤에는 SQL Editor에서 이 줄을 지워 비밀번호가 기록에 남지 않게 하기.
-- select saju.set_admin_password('여기에-새-비밀번호');
