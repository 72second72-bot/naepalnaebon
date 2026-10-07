-- =====================================================================
-- 사주 사이트 통계용 설정 (HMS Supabase 프로젝트 안의 별도 saju 스키마)
-- * 기존 public 스키마와 HMS 테이블·정책·함수는 전혀 건드리지 않아요.
-- * saju 스키마가 이미 있으면 아무것도 만들지 않고 멈춰요.
-- * 방문자 브라우저는 테이블에 직접 접근할 수 없고, 아래 두 함수만 부를 수 있어요.
--     saju.log_event  : 방문·실행 기록 남기기 (누구나)
--     saju.get_stats  : 통계 보기 (관리자 비밀번호 필요)
-- =====================================================================

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'saju') then
    raise exception 'saju 스키마가 이미 있어요. 기존 것을 보호하기 위해 실행을 멈췄어요.';
  end if;
end $$;

create schema saju;
revoke all on schema saju from public;
grant usage on schema saju to anon, authenticated;

-- 방문·실행 기록
create table saju.events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('visit','saju','gunghap','share')),
  page        text,                 -- index / gunghap / privacy …
  device      text,                 -- mobile / pc
  new_today   boolean,              -- 그 기기에서 오늘 첫 방문인지 (기기 식별값은 저장하지 않음)
  consent     boolean not null default false,  -- 이름·생년월일시 제공 동의 여부
  -- 익명 정보 (항상)
  gender      text,                 -- M / F
  age_band    int,                  -- 0, 10, 20 … (연령대)
  cal         text,                 -- s 양력 / l 음력
  time_known  boolean,
  place       text,                 -- 출생 시·도
  ilju        text,                 -- 일주 (예: 甲子)
  score       int,                  -- 궁합 점수
  partner     jsonb,                -- 궁합 두 번째 사람 (익명 정보만)
  -- 동의한 경우에만
  name        text,
  birth_y     int,
  birth_m     int,
  birth_d     int,
  birth_time  text                  -- HHMM
);
create index events_created_idx on saju.events (created_at);
create index events_kind_idx on saju.events (kind, created_at);

-- 관리자 비밀번호 (암호화된 값만 저장)
create table saju.admin (
  id      int primary key default 1 check (id = 1),
  pw_hash text not null
);

-- 정책을 하나도 만들지 않으므로 방문자는 테이블을 직접 읽거나 쓸 수 없음
alter table saju.events enable row level security;
alter table saju.admin  enable row level security;
revoke all on all tables in schema saju from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 기록 남기기
-- ---------------------------------------------------------------------
create function saju.log_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  k  text    := p->>'kind';
  c  boolean := coalesce((p->>'consent')::boolean, false);
  pt jsonb   := p->'partner';
begin
  if k is null or k not in ('visit','saju','gunghap','share') then return; end if;
  if length(p::text) > 2000 then return; end if;
  insert into saju.events (kind, page, device, new_today, consent, gender, age_band, cal, time_known,
                           place, ilju, score, partner, name, birth_y, birth_m, birth_d, birth_time)
  values (
    k,
    left(p->>'page', 30),
    case when p->>'device' in ('mobile','pc') then p->>'device' end,
    (p->>'new_today')::boolean,
    c,
    case when p->>'gender' in ('M','F') then p->>'gender' end,
    (p->>'age_band')::int,
    case when p->>'cal' in ('s','l') then p->>'cal' end,
    (p->>'time_known')::boolean,
    left(p->>'place', 20),
    left(p->>'ilju', 2),
    (p->>'score')::int,
    case when jsonb_typeof(pt) = 'object' then jsonb_strip_nulls(jsonb_build_object(
      'gender', case when pt->>'gender' in ('M','F') then pt->>'gender' end,
      'age_band', (pt->>'age_band')::int,
      'cal', case when pt->>'cal' in ('s','l') then pt->>'cal' end,
      'time_known', (pt->>'time_known')::boolean,
      'place', left(pt->>'place', 20),
      'ilju', left(pt->>'ilju', 2))) end,
    case when c then left(p->>'name', 20) end,
    case when c then (p->>'birth_y')::int end,
    case when c then (p->>'birth_m')::int end,
    case when c then (p->>'birth_d')::int end,
    case when c then left(p->>'birth_time', 4) end
  );
exception when others then
  return;  -- 형식이 맞지 않는 값은 조용히 버림
end $$;

-- ---------------------------------------------------------------------
-- 통계 보기 (관리자 비밀번호 확인 + 1년 지난 기록 자동 삭제)
-- ---------------------------------------------------------------------
create function saju.get_stats(pw text, days int default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  d0    date;
  r     jsonb;
begin
  if not exists (select 1 from saju.admin a where a.pw_hash = extensions.crypt(pw, a.pw_hash)) then
    raise exception '비밀번호가 맞지 않아요' using errcode = '28P01';
  end if;

  delete from saju.events where created_at < now() - interval '1 year';

  days := least(greatest(coalesce(days, 30), 1), 366);
  d0 := today - (days - 1);

  with e as (
    select ev.*, (ev.created_at at time zone 'Asia/Seoul')::date as d
    from saju.events ev
    where ev.created_at >= (d0::timestamp at time zone 'Asia/Seoul')
  ),
  runs as (select * from e where kind in ('saju','gunghap')),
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
    'gender', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(gender,'?') k, count(*) n from runs group by 1) t),
    'age',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(age_band::text,'?') k, count(*) n from runs group by 1) t),
    'cal',    (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(cal,'?') k, count(*) n from runs group by 1) t),
    'time',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(time_known::text,'?') k, count(*) n from runs group by 1) t),
    'place',  (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(place,'?') k, count(*) n from runs group by 1) t),
    'ilju',   (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ilju k, count(*) n from runs where ilju is not null group by 1 order by 2 desc limit 12) t),
    'device', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(device,'?') k, count(*) n from e where kind = 'visit' group by 1) t),
    'pages',  (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select coalesce(page,'?') k, count(*) n from e where kind = 'visit' group by 1) t),
    'score',  (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select ((score/10)*10)::text k, count(*) n from runs where score is not null group by 1) t),
    'recent', (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) from (
                 select created_at, kind, consent, name, gender, age_band, cal, birth_y, birth_m, birth_d, birth_time,
                        time_known, place, ilju, score, partner
                 from runs order by created_at desc limit 100) t),
    'all_time', (select jsonb_build_object(
                   'visits', count(*) filter (where kind = 'visit'),
                   'runs',   count(*) filter (where kind in ('saju','gunghap')),
                   'since',  min(created_at)) from saju.events)
  ) into r;
  return r;
end $$;

-- 관리자 비밀번호 설정 (SQL 편집기에서만 실행 가능)
create function saju.set_admin_password(pw text) returns void
language sql security definer set search_path = '' as $$
  insert into saju.admin (id, pw_hash) values (1, extensions.crypt(pw, extensions.gen_salt('bf')))
  on conflict (id) do update set pw_hash = excluded.pw_hash;
$$;

revoke all on function saju.log_event(jsonb), saju.get_stats(text, int), saju.set_admin_password(text) from public;
grant execute on function saju.log_event(jsonb), saju.get_stats(text, int) to anon, authenticated;
-- set_admin_password 는 anon/authenticated 에 권한을 주지 않음

-- =====================================================================
-- ▼ 마지막 줄: '여기에-비밀번호' 부분을 원하는 관리자 비밀번호로 바꾼 뒤 실행하세요.
--   (12자 이상, 다른 곳에서 쓰지 않는 비밀번호 권장)
-- =====================================================================
select saju.set_admin_password('여기에-비밀번호');
