-- =====================================================================
-- 사주 통계 확장 1차 (2026-10-07)
-- * 생년월일시·출생지는 모든 실행에서 저장, 이름은 동의 시 전체 / 미동의 시 가림(홍*동)
-- * 궁합 두 번째 사람도 같은 규칙으로 partner 칸(jsonb)에 한 줄로 저장
-- * 유입 경로, 기기·브라우저, 재방문, 사주 결과(일간·띠·강약·오행) 항목 추가
-- * 자동 삭제 없음: 관리자가 백업(get_records) 후 정리(purge_before)
-- * 기간: days = 1(오늘) / 7 / 30 / 365 / 0(전체), 모두 한국 시간 00시 기준
-- * saju 스키마 안의 것만 바꿈 (HMS 테이블은 건드리지 않음)
-- =====================================================================

alter table saju.events
  add column if not exists src       text,     -- 유입 경로 (kakao, naver, google, instagram, direct …)
  add column if not exists referrer  text,     -- 들어온 사이트 주소 (도메인만)
  add column if not exists via_share boolean,  -- 공유 링크로 들어왔는지
  add column if not exists revisit   boolean,  -- 예전에 와 본 적 있는 기기인지
  add column if not exists os        text,     -- iOS / Android / Windows / Mac …
  add column if not exists browser   text,     -- 카카오톡 / 네이버 / 인스타그램 / Chrome / Safari …
  add column if not exists screen    text,     -- 화면 너비대
  add column if not exists ilgan     text,     -- 일간 (예: 甲)
  add column if not exists ddi       text,     -- 띠
  add column if not exists strength  text,     -- 신강 / 신약 / 중화
  add column if not exists el_many   text,     -- 많은 오행 (예: 목·화)
  add column if not exists el_few    text;     -- 없는 오행

-- 이름 가리기: 홍길동 → 홍*동, 김수 → 김*, 남궁민수 → 남**수
create or replace function saju._mask(n text) returns text
language sql immutable set search_path = '' as $$
  select case
    when n is null or n = '' then null
    when char_length(n) = 1 then n
    when char_length(n) = 2 then left(n, 1) || '*'
    else left(n, 1) || repeat('*', char_length(n) - 2) || right(n, 1)
  end
$$;
revoke all on function saju._mask(text) from public, anon, authenticated;

-- 사람 한 명의 정보를 정리 (이름 가림 규칙 포함)
create or replace function saju._person(x jsonb, consent boolean) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name',       case when consent then left(x->>'name', 20) else saju._mask(left(x->>'name', 20)) end,
    'gender',     case when x->>'gender' in ('M','F') then x->>'gender' end,
    'age_band',   case when x->>'age_band' ~ '^\d{1,3}$' then (x->>'age_band')::int end,
    'cal',        case when x->>'cal' in ('s','l') then x->>'cal' end,
    'birth_y',    case when x->>'birth_y' ~ '^\d{4}$' then (x->>'birth_y')::int end,
    'birth_m',    case when x->>'birth_m' ~ '^\d{1,2}$' then (x->>'birth_m')::int end,
    'birth_d',    case when x->>'birth_d' ~ '^\d{1,2}$' then (x->>'birth_d')::int end,
    'birth_time', case when x->>'birth_time' ~ '^\d{4}$' then x->>'birth_time' end,
    'time_known', case when x->>'time_known' in ('true','false') then (x->>'time_known')::boolean end,
    'place',      left(x->>'place', 20),
    'ilju',       left(x->>'ilju', 2),
    'ilgan',      left(x->>'ilgan', 1),
    'ddi',        left(x->>'ddi', 4),
    'strength',   case when x->>'strength' in ('신강','신약','중화') then x->>'strength' end,
    'el_many',    left(x->>'el_many', 10),
    'el_few',     left(x->>'el_few', 10)
  ))
$$;
revoke all on function saju._person(jsonb, boolean) from public, anon, authenticated;

-- 기록 남기기 (새 버전)
create or replace function saju.log_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  k  text    := p->>'kind';
  c  boolean := coalesce((p->>'consent')::boolean, false);
  me jsonb;
begin
  if k is null or k not in ('visit','saju','gunghap','share') then return; end if;
  if length(p::text) > 3000 then return; end if;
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

-- 관리자 비밀번호 확인
create or replace function saju._check(pw text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from saju.admin a where a.pw_hash = extensions.crypt(pw, a.pw_hash)) then
    raise exception '비밀번호가 맞지 않아요' using errcode = '28P01';
  end if;
end $$;
revoke all on function saju._check(text) from public, anon, authenticated;

-- 통계 보기 (새 버전)
create or replace function saju.get_stats(pw text, days int default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  d0    date;
  r     jsonb;
begin
  perform saju._check(pw);

  -- 0 이면 전체 기간 (첫 기록 날부터)
  if coalesce(days, 30) <= 0 then
    d0 := coalesce((select min(created_at at time zone 'Asia/Seoul')::date from saju.events), today);
    days := today - d0 + 1;
  else
    days := least(days, 3660);
    d0 := today - (days - 1);
  end if;

  with e as (
    select ev.*, (ev.created_at at time zone 'Asia/Seoul') as kst, (ev.created_at at time zone 'Asia/Seoul')::date as d
    from saju.events ev
    where ev.created_at >= (d0::timestamp at time zone 'Asia/Seoul')
  ),
  visits as (select * from e where kind = 'visit'),
  runs as (select * from e where kind in ('saju','gunghap')),
  -- 사주를 본 모든 사람 (궁합의 두 번째 사람 포함)
  people as (
    select gender, age_band, cal, birth_y, birth_m, birth_time, time_known, place, ilju, ilgan, ddi, strength, el_many, el_few from runs
    union all
    select partner->>'gender', (partner->>'age_band')::int, partner->>'cal', (partner->>'birth_y')::int, (partner->>'birth_m')::int,
           partner->>'birth_time', (partner->>'time_known')::boolean, partner->>'place', partner->>'ilju', partner->>'ilgan',
           partner->>'ddi', partner->>'strength', partner->>'el_many', partner->>'el_few'
    from runs where partner is not null
  ),
  cnt as (
    select jsonb_build_object(
      'visits',  count(*) filter (where kind = 'visit'),
      'uniques', count(*) filter (where kind = 'visit' and new_today),
      'saju',    count(*) filter (where kind = 'saju'),
      'gunghap', count(*) filter (where kind = 'gunghap'),
      'shares',  count(*) filter (where kind = 'share'),
      'consent', count(*) filter (where kind in ('saju','gunghap') and consent)) as j, d
    from e group by grouping sets ((), (d))
  )
  select jsonb_build_object(
    'days',   days,
    'period', (select j from cnt where d is null),
    'today',  coalesce((select j from cnt where d = today), '{}'::jsonb),
    'daily',  (select coalesce(jsonb_agg(jsonb_build_object('d', s.d) || coalesce(c.j, '{}'::jsonb) order by s.d), '[]'::jsonb)
               from (select generate_series(d0, today, interval '1 day')::date as d) s
               left join cnt c on c.d = s.d),
    -- 방문 (하루 첫 방문 기준으로 세어 중복을 줄임)
    'src',       (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(src,'?') k, count(*) n from visits where new_today group by 1) t),
    'referrer',  (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select referrer k, count(*) n from visits where new_today and referrer is not null group by 1 order by 2 desc limit 10) t),
    'via_share', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(via_share::text,'?') k, count(*) n from visits where new_today group by 1) t),
    'revisit',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(revisit::text,'?') k, count(*) n from visits where new_today group by 1) t),
    'os',        (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(os,'?') k, count(*) n from visits where new_today group by 1) t),
    'browser',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(browser,'?') k, count(*) n from visits where new_today group by 1) t),
    'screen',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(screen,'?') k, count(*) n from visits where new_today group by 1) t),
    'device',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(device,'?') k, count(*) n from visits where new_today group by 1) t),
    'pages',     (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(page,'?') k, count(*) n from visits group by 1) t),
    -- 이용 시간대·요일 (실행 기준)
    'hour',      (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select extract(hour from kst)::int::text k, count(*) n from runs group by 1) t),
    'weekday',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select extract(isodow from kst)::int::text k, count(*) n from runs group by 1) t),
    -- 사주를 본 사람들 (궁합 두 사람 포함)
    'people',    (select count(*) from people),
    'gender',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(gender,'?') k, count(*) n from people group by 1) t),
    'age',       (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(age_band::text,'?') k, count(*) n from people group by 1) t),
    'birth_year',(select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ((birth_y/5)*5)::text k, count(*) n from people where birth_y is not null group by 1) t),
    'birth_month',(select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select birth_m::text k, count(*) n from people where birth_m is not null group by 1) t),
    'birth_hour',(select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select (((left(birth_time,2)::int + 1) % 24) / 2)::text k, count(*) n from people where birth_time ~ '^\d{4}$' group by 1) t),
    'cal',       (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(cal,'?') k, count(*) n from people group by 1) t),
    'time',      (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(time_known::text,'?') k, count(*) n from people group by 1) t),
    'place',     (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(place,'?') k, count(*) n from people group by 1) t),
    'ilgan',     (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ilgan k, count(*) n from people where ilgan is not null group by 1) t),
    'ddi',       (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ddi k, count(*) n from people where ddi is not null group by 1) t),
    'strength',  (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select strength k, count(*) n from people where strength is not null group by 1) t),
    'el_many',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select x k, count(*) n from people, unnest(string_to_array(el_many,'·')) x where el_many <> '' group by 1) t),
    'el_few',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select x k, count(*) n from people, unnest(string_to_array(el_few,'·')) x where el_few <> '' group by 1) t),
    'ilju',      (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ilju k, count(*) n from people where ilju is not null group by 1 order by 2 desc limit 12) t),
    'score',     (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ((score/10)*10)::text k, count(*) n from runs where score is not null group by 1) t),
    'visit_hour',(select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select extract(hour from kst)::int::text k, count(*) n from visits where new_today group by 1) t),
    'from',      d0,
    'all_time',  (select jsonb_build_object(
                   'visits', count(*) filter (where kind = 'visit'),
                   'runs',   count(*) filter (where kind in ('saju','gunghap')),
                   'rows',   count(*),
                   'since',  min(created_at)) from saju.events)
  ) into r;
  return r;
end $$;

-- 실행 기록 목록 (기간 지정, 페이지 나눠 보기·백업용)
-- d_from, d_to: 한국 날짜 (null 이면 처음 / 오늘까지), kinds: 'runs'(사주·궁합) 또는 'all'(방문 포함)
create or replace function saju.get_records(pw text, d_from date default null, d_to date default null,
                                            kinds text default 'runs', lim int default 50, off int default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t0 timestamptz := coalesce(d_from, date '2000-01-01')::timestamp at time zone 'Asia/Seoul';
  t1 timestamptz := (coalesce(d_to, (now() at time zone 'Asia/Seoul')::date) + 1)::timestamp at time zone 'Asia/Seoul';
  r  jsonb;
begin
  perform saju._check(pw);
  lim := least(greatest(coalesce(lim, 50), 1), 5000);
  select jsonb_build_object(
    'total', (select count(*) from saju.events where created_at >= t0 and created_at < t1
                and (kinds = 'all' or kind in ('saju','gunghap'))),
    'rows',  (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
                select id, created_at, kind, page, consent, name, gender, age_band, cal, birth_y, birth_m, birth_d, birth_time,
                       time_known, place, ilju, ilgan, ddi, strength, el_many, el_few, score, partner,
                       src, referrer, via_share, revisit, device, os, browser, screen, new_today
                from saju.events
                where created_at >= t0 and created_at < t1 and (kinds = 'all' or kind in ('saju','gunghap'))
                order by created_at desc limit lim offset greatest(coalesce(off, 0), 0)) x)
  ) into r;
  return r;
end $$;

-- 기록 정리: 지정한 한국 날짜 00시 이전 기록을 모두 삭제하고 지운 건수를 돌려줌
create or replace function saju.purge_before(pw text, d date) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform saju._check(pw);
  if d is null then raise exception '날짜를 지정해 주세요'; end if;
  delete from saju.events where created_at < (d::timestamp at time zone 'Asia/Seoul');
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function saju.log_event(jsonb), saju.get_stats(text, int),
  saju.get_records(text, date, date, text, int, int), saju.purge_before(text, date) from public;
grant execute on function saju.log_event(jsonb), saju.get_stats(text, int),
  saju.get_records(text, date, date, text, int, int), saju.purge_before(text, date) to anon, authenticated;
