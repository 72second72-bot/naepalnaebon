-- =====================================================================
-- 사주 통계 확장 2차 (2026-10-07): 삭제함(되돌릴 수 있는 삭제), 실행 기록 검색
-- * deleted_at 이 있으면 삭제함에 있는 기록 → 통계에서 빠짐, 복구 가능
-- * saju 스키마 안의 것만 바꿈
-- =====================================================================

alter table saju.events add column if not exists deleted_at timestamptz;
create index if not exists events_deleted_idx on saju.events (deleted_at);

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
    d0 := coalesce((select min(created_at at time zone 'Asia/Seoul')::date from saju.events where deleted_at is null), today);
    days := today - d0 + 1;
  else
    days := least(days, 3660);
    d0 := today - (days - 1);
  end if;

  with e as (
    select ev.*, (ev.created_at at time zone 'Asia/Seoul') as kst, (ev.created_at at time zone 'Asia/Seoul')::date as d
    from saju.events ev
    where ev.deleted_at is null and ev.created_at >= (d0::timestamp at time zone 'Asia/Seoul')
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
                   'visits', count(*) filter (where kind = 'visit' and deleted_at is null),
                   'runs',   count(*) filter (where kind in ('saju','gunghap') and deleted_at is null),
                   'rows',   count(*) filter (where deleted_at is null),
                   'trash',  count(*) filter (where deleted_at is not null),
                   'since',  min(created_at) filter (where deleted_at is null)) from saju.events)
  ) into r;
  return r;
end $$;

drop function if exists saju.get_records(text, date, date, text, int, int);

-- 실행 기록 목록: 기간, 종류(runs/all/saju/gunghap), 검색어(이름·상대 이름·출생지·일주·생년월일), 삭제함 여부
create or replace function saju.get_records(pw text, d_from date default null, d_to date default null,
                                            kinds text default 'runs', lim int default 50, off int default 0,
                                            q text default null, trash boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t0 timestamptz := coalesce(d_from, date '2000-01-01')::timestamp at time zone 'Asia/Seoul';
  t1 timestamptz := (coalesce(d_to, (now() at time zone 'Asia/Seoul')::date) + 1)::timestamp at time zone 'Asia/Seoul';
  qq text := nullif(btrim(coalesce(q, '')), '');
  qd text := replace(replace(replace(coalesce(q, ''), '.', '-'), '/', '-'), ' ', '');
  r  jsonb;
begin
  perform saju._check(pw);
  lim := least(greatest(coalesce(lim, 50), 1), 5000);
  with f as (
    select * from saju.events ev
    where ev.created_at >= t0 and ev.created_at < t1
      and (case when trash then ev.deleted_at is not null else ev.deleted_at is null end)
      and (kinds = 'all' or (kinds = 'runs' and ev.kind in ('saju','gunghap')) or ev.kind = kinds)
      and (qq is null
           or coalesce(ev.name, '') ilike '%' || qq || '%'
           or coalesce(ev.partner->>'name', '') ilike '%' || qq || '%'
           or coalesce(ev.place, '') ilike '%' || qq || '%'
           or coalesce(ev.ilju, '') = qq
           or coalesce(ev.partner->>'ilju', '') = qq
           or concat_ws('-', ev.birth_y, lpad(ev.birth_m::text, 2, '0'), lpad(ev.birth_d::text, 2, '0')) like '%' || qd || '%'
           or concat_ws('-', ev.birth_y, ev.birth_m, ev.birth_d) like '%' || qd || '%'
           or concat_ws('-', ev.partner->>'birth_y', ev.partner->>'birth_m', ev.partner->>'birth_d') like '%' || qd || '%')
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'rows',  (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
                select id, created_at, deleted_at, kind, page, consent, name, gender, age_band, cal, birth_y, birth_m, birth_d, birth_time,
                       time_known, place, ilju, ilgan, ddi, strength, el_many, el_few, score, partner,
                       src, referrer, via_share, revisit, device, os, browser, screen, new_today
                from f order by created_at desc limit lim offset greatest(coalesce(off, 0), 0)) x)
  ) into r;
  return r;
end $$;

-- 삭제함으로 옮기기 / 복구 / 완전 삭제 / 삭제함 비우기 (바뀐 건수를 돌려줌)
create or replace function saju.trash_records(pw text, ids bigint[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform saju._check(pw);
  update saju.events set deleted_at = now() where id = any(ids) and deleted_at is null;
  get diagnostics n = row_count; return n;
end $$;

create or replace function saju.restore_records(pw text, ids bigint[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform saju._check(pw);
  update saju.events set deleted_at = null where id = any(ids) and deleted_at is not null;
  get diagnostics n = row_count; return n;
end $$;

create or replace function saju.destroy_records(pw text, ids bigint[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform saju._check(pw);
  delete from saju.events where id = any(ids) and deleted_at is not null;  -- 삭제함에 있는 것만 완전 삭제
  get diagnostics n = row_count; return n;
end $$;

create or replace function saju.empty_trash(pw text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform saju._check(pw);
  delete from saju.events where deleted_at is not null;
  get diagnostics n = row_count; return n;
end $$;

revoke all on function saju.get_stats(text, int),
  saju.get_records(text, date, date, text, int, int, text, boolean),
  saju.trash_records(text, bigint[]), saju.restore_records(text, bigint[]),
  saju.destroy_records(text, bigint[]), saju.empty_trash(text) from public;
grant execute on function saju.get_stats(text, int),
  saju.get_records(text, date, date, text, int, int, text, boolean),
  saju.trash_records(text, bigint[]), saju.restore_records(text, bigint[]),
  saju.destroy_records(text, bigint[]), saju.empty_trash(text) to anon, authenticated;
