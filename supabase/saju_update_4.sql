-- ===== 내팔내본 4차: 타로 기간 바꿈 (2026-10-15) =====
-- 오늘의 카드(today) = 하루 한 번, 이번 주 연애·일·재물(love/work/money) = 한 주(한국 시간 월~일)에 한 번
-- 주간 질문은 그 주 월요일 날짜를 d에 기록 → unique(who, d, topic)으로 한 주에 한 줄. saju 스키마 안 함수 2개만 바꿈
create or replace function saju._tarot_d(t text) returns date
language sql stable set search_path = '' as $$
  select case when t = 'today' then (now() at time zone 'Asia/Seoul')::date
              else date_trunc('week', (now() at time zone 'Asia/Seoul'))::date end
$$;

create or replace function saju.tarot_check(p jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  select t.cards from saju.tarot t
  where t.who = p->>'who' and t.topic = p->>'topic' and t.d = saju._tarot_d(p->>'topic')
  limit 1
$$;

create or replace function saju.tarot_draw(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb := p->'cards'; r jsonb; dd date;
begin
  if p->>'who' !~ '^[0-9a-f]{64}$' or p->>'topic' not in ('today','love','work','money') then return null; end if;
  if jsonb_typeof(c) <> 'array' or jsonb_array_length(c) not in (1,3) or length(c::text) > 200 then return null; end if;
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

revoke all on function saju._tarot_d(text) from public, anon, authenticated;
