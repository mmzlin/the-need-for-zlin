-- Sdílená tabulka časů (drží 10 nejrychlejších). RLS: kdokoli čte a vkládá platný čas, nikdo nemaže přes Data API.
create table if not exists public.times (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_name_len check (char_length(name) between 1 and 16),
  constraint times_ms_range check (ms >= 20 and ms <= 3600)
);

create index if not exists times_ms_ts_idx on public.times (ms asc, ts asc);

alter table public.times enable row level security;

revoke all on table public.times from anon, authenticated;
grant select, insert on table public.times to anon, authenticated;

drop policy if exists times_select on public.times;
create policy times_select on public.times
  for select
  to anon, authenticated
  using (true);

drop policy if exists times_insert on public.times;
create policy times_insert on public.times
  for insert
  to anon, authenticated
  with check (
    char_length(name) between 1 and 16
    and ms >= 20
    and ms <= 3600
  );

create or replace function public.times_trim()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.times
  where id in (
    select id from public.times
    order by ms asc, ts asc
    offset 10
  );
  return null;
end;
$$;

revoke all on function public.times_trim() from public;

drop trigger if exists times_trim_ai on public.times;
create trigger times_trim_ai
  after insert on public.times
  for each statement
  execute function public.times_trim();
