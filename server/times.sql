-- Sdílené tabulky časů: public.times (Jižní svahy) a public.times_nad (Nad Stráněmi).
-- Skript jde pustit opakovaně i nad živou databází. Existující časy nemění ani nemaže.
-- RLS: kdokoli čte a vkládá platný čas, nikdo přes Data API nemění ani nemaže.
begin;

create table if not exists public.times (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_name_len check (char_length(name) between 1 and 16),
  constraint times_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_nad (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_nad_name_len check (char_length(name) between 1 and 16),
  constraint times_nad_ms_range check (ms >= 20 and ms <= 3600)
);
create index if not exists times_ms_ts_idx on public.times (ms asc, ts asc);
create index if not exists times_nad_ms_ts_idx on public.times_nad (ms asc, ts asc);

alter table public.times enable row level security;
alter table public.times_nad enable row level security;
revoke all on table public.times, public.times_nad from anon, authenticated;
grant select, insert on table public.times, public.times_nad to anon, authenticated;

drop policy if exists times_select on public.times;
create policy times_select on public.times for select to anon, authenticated using (true);
drop policy if exists times_insert on public.times;
create policy times_insert on public.times for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_nad_select on public.times_nad;
create policy times_nad_select on public.times_nad for select to anon, authenticated using (true);
drop policy if exists times_nad_insert on public.times_nad;
create policy times_nad_insert on public.times_nad for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);

-- Hra ukazuje 10 nejlepších. Uložených zůstává 1000 na trať, strop je jen pojistka proti zahlcení.
create or replace function public.times_trim()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  execute format(
    'delete from public.%1$I where id in (select id from public.%1$I order by ms asc, ts asc offset 1000)',
    tg_table_name);
  return null;
end;
$$;
revoke all on function public.times_trim() from public, anon, authenticated;

drop trigger if exists times_trim_ai on public.times;
create trigger times_trim_ai after insert on public.times
  for each statement execute function public.times_trim();
drop trigger if exists times_nad_trim_ai on public.times_nad;
create trigger times_nad_trim_ai after insert on public.times_nad
  for each statement execute function public.times_trim();

commit;

notify pgrst, 'reload schema';

-- kontrola: počet uložených časů na každé trati
select 'Jižní svahy' as trat, count(*) as casu, min(ms) as nejlepsi from public.times
union all
select 'Nad Stráněmi', count(*), min(ms) from public.times_nad;
