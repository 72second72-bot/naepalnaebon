-- ===== 내팔내본 3차: 타로 기록 (2026-10-15) =====
-- saju 스키마 안에서만 만듦. HMS의 다른 스키마·표·정책은 건드리지 않음.
-- 같은 사람(이름+생년월일을 브라우저에서 SHA-256으로 바꾼 값 who) · 같은 날(한국) · 같은 질문은 한 번만 기록 → 어느 기기에서도 '이미 뽑았어요'
-- 이름 원문은 저장하지 않고 가린 이름(홍*동)만, 생년월일·질문·뽑은 카드·기기·유입은 통계용으로 저장

create table if not exists saju.tarot (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  d          date not null default ((now() at time zone 'Asia/Seoul')::date),
  topic      text not null check (topic in ('today','love','work','money')),
  who        text not null check (who ~ '^[0-9a-f]{64}$'),
  name       text,
  birth_y    int, birth_m int, birth_d int,
  cards      jsonb not null,
  device     text, src text,
  unique (who, d, topic)
);
create index if not exists tarot_created_idx on saju.tarot (created_at desc);
alter table saju.tarot enable row level security;   -- 정책 없음: 아래 함수로만 읽고 씀
revoke all on saju.tarot from anon, authenticated;

-- 오늘 이미 뽑았는지 (있으면 카드, 없으면 null)
create or replace function saju.tarot_check(p jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  select t.cards from saju.tarot t
  where t.who = p->>'who' and t.topic = p->>'topic'
    and t.d = (now() at time zone 'Asia/Seoul')::date
  limit 1
$$;

-- 뽑은 카드 기록 (이미 있으면 그대로 두고 처음 기록된 카드를 돌려줌)
create or replace function saju.tarot_draw(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb := p->'cards'; r jsonb;
begin
  if p->>'who' !~ '^[0-9a-f]{64}$' or p->>'topic' not in ('today','love','work','money') then return null; end if;
  if jsonb_typeof(c) <> 'array' or jsonb_array_length(c) not in (1,3) or length(c::text) > 200 then return null; end if;
  insert into saju.tarot (topic, who, name, birth_y, birth_m, birth_d, cards, device, src)
  values (p->>'topic', p->>'who', saju._mask(left(p->>'name', 20)),
          case when p->>'birth_y' ~ '^\d{4}$' then (p->>'birth_y')::int end,
          case when p->>'birth_m' ~ '^\d{1,2}$' then (p->>'birth_m')::int end,
          case when p->>'birth_d' ~ '^\d{1,2}$' then (p->>'birth_d')::int end,
          c,
          case when p->>'device' in ('mobile','pc') then p->>'device' end,
          left(p->>'src', 30))
  on conflict (who, d, topic) do nothing;
  select t.cards into r from saju.tarot t
  where t.who = p->>'who' and t.topic = p->>'topic' and t.d = (now() at time zone 'Asia/Seoul')::date;
  return r;
end $$;

-- 관리자: 타로 기록 (기간 시작일부터, 최신순)
create or replace function saju.get_tarot(pw text, d_from date default null, lim int default 2000) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform saju._check(pw);
  return coalesce((select jsonb_agg(x) from (
    select id, created_at, d, topic, name, birth_y, birth_m, birth_d, cards, device, src
    from saju.tarot where d_from is null or d >= d_from
    order by created_at desc limit least(greatest(coalesce(lim,2000),1),5000)) x), '[]'::jsonb);
end $$;

revoke all on function saju.tarot_check(jsonb), saju.tarot_draw(jsonb), saju.get_tarot(text, date, int) from public;
grant execute on function saju.tarot_check(jsonb), saju.tarot_draw(jsonb), saju.get_tarot(text, date, int) to anon, authenticated;
