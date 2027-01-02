-- Sdílené tabulky časů: každá trať a každé auto má vlastní.
--   public.times              Jižní svahy, kupé
--   public.times_nad          Nad Stráněmi, kupé
--   public.times_brouk        Jižní svahy, Brouk
--   public.times_nad_brouk    Nad Stráněmi, Brouk
--   public.times_dodavka      Jižní svahy, dodávka
--   public.times_nad_dodavka  Nad Stráněmi, dodávka
--   public.times_kombi        Jižní svahy, kombi RS
--   public.times_nad_kombi    Nad Stráněmi, kombi RS
--   public.times_splits       mezičasy rekordů ze všech osmi tabulek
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
create table if not exists public.times_brouk (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_brouk_name_len check (char_length(name) between 1 and 16),
  constraint times_brouk_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_nad_brouk (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_nad_brouk_name_len check (char_length(name) between 1 and 16),
  constraint times_nad_brouk_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_dodavka (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_dodavka_name_len check (char_length(name) between 1 and 16),
  constraint times_dodavka_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_nad_dodavka (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_nad_dodavka_name_len check (char_length(name) between 1 and 16),
  constraint times_nad_dodavka_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_kombi (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_kombi_name_len check (char_length(name) between 1 and 16),
  constraint times_kombi_ms_range check (ms >= 20 and ms <= 3600)
);
create table if not exists public.times_nad_kombi (
  id bigint generated always as identity primary key,
  name text not null,
  ms double precision not null,
  ts bigint not null,
  constraint times_nad_kombi_name_len check (char_length(name) between 1 and 16),
  constraint times_nad_kombi_ms_range check (ms >= 20 and ms <= 3600)
);
create index if not exists times_ms_ts_idx on public.times (ms asc, ts asc);
create index if not exists times_nad_ms_ts_idx on public.times_nad (ms asc, ts asc);
create index if not exists times_brouk_ms_ts_idx on public.times_brouk (ms asc, ts asc);
create index if not exists times_nad_brouk_ms_ts_idx on public.times_nad_brouk (ms asc, ts asc);
create index if not exists times_dodavka_ms_ts_idx on public.times_dodavka (ms asc, ts asc);
create index if not exists times_nad_dodavka_ms_ts_idx on public.times_nad_dodavka (ms asc, ts asc);
create index if not exists times_kombi_ms_ts_idx on public.times_kombi (ms asc, ts asc);
create index if not exists times_nad_kombi_ms_ts_idx on public.times_nad_kombi (ms asc, ts asc);

alter table public.times enable row level security;
alter table public.times_nad enable row level security;
alter table public.times_brouk enable row level security;
alter table public.times_nad_brouk enable row level security;
alter table public.times_dodavka enable row level security;
alter table public.times_nad_dodavka enable row level security;
alter table public.times_kombi enable row level security;
alter table public.times_nad_kombi enable row level security;
revoke all on table public.times, public.times_nad, public.times_brouk, public.times_nad_brouk, public.times_dodavka, public.times_nad_dodavka, public.times_kombi, public.times_nad_kombi from anon, authenticated;
grant select, insert on table public.times, public.times_nad, public.times_brouk, public.times_nad_brouk, public.times_dodavka, public.times_nad_dodavka, public.times_kombi, public.times_nad_kombi to anon, authenticated;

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
drop policy if exists times_brouk_select on public.times_brouk;
create policy times_brouk_select on public.times_brouk for select to anon, authenticated using (true);
drop policy if exists times_brouk_insert on public.times_brouk;
create policy times_brouk_insert on public.times_brouk for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_nad_brouk_select on public.times_nad_brouk;
create policy times_nad_brouk_select on public.times_nad_brouk for select to anon, authenticated using (true);
drop policy if exists times_nad_brouk_insert on public.times_nad_brouk;
create policy times_nad_brouk_insert on public.times_nad_brouk for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_dodavka_select on public.times_dodavka;
create policy times_dodavka_select on public.times_dodavka for select to anon, authenticated using (true);
drop policy if exists times_dodavka_insert on public.times_dodavka;
create policy times_dodavka_insert on public.times_dodavka for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_nad_dodavka_select on public.times_nad_dodavka;
create policy times_nad_dodavka_select on public.times_nad_dodavka for select to anon, authenticated using (true);
drop policy if exists times_nad_dodavka_insert on public.times_nad_dodavka;
create policy times_nad_dodavka_insert on public.times_nad_dodavka for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_kombi_select on public.times_kombi;
create policy times_kombi_select on public.times_kombi for select to anon, authenticated using (true);
drop policy if exists times_kombi_insert on public.times_kombi;
create policy times_kombi_insert on public.times_kombi for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);
drop policy if exists times_nad_kombi_select on public.times_nad_kombi;
create policy times_nad_kombi_select on public.times_nad_kombi for select to anon, authenticated using (true);
drop policy if exists times_nad_kombi_insert on public.times_nad_kombi;
create policy times_nad_kombi_insert on public.times_nad_kombi for insert to anon, authenticated
  with check (char_length(name) between 1 and 16 and ms >= 20 and ms <= 3600);

-- Hra ukazuje 10 nejlepších. V každé tabulce zůstává 1000 časů, strop je jen pojistka proti zahlcení.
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
drop trigger if exists times_brouk_trim_ai on public.times_brouk;
create trigger times_brouk_trim_ai after insert on public.times_brouk
  for each statement execute function public.times_trim();
drop trigger if exists times_nad_brouk_trim_ai on public.times_nad_brouk;
create trigger times_nad_brouk_trim_ai after insert on public.times_nad_brouk
  for each statement execute function public.times_trim();
drop trigger if exists times_dodavka_trim_ai on public.times_dodavka;
create trigger times_dodavka_trim_ai after insert on public.times_dodavka
  for each statement execute function public.times_trim();
drop trigger if exists times_nad_dodavka_trim_ai on public.times_nad_dodavka;
create trigger times_nad_dodavka_trim_ai after insert on public.times_nad_dodavka
  for each statement execute function public.times_trim();
drop trigger if exists times_kombi_trim_ai on public.times_kombi;
create trigger times_kombi_trim_ai after insert on public.times_kombi
  for each statement execute function public.times_trim();
drop trigger if exists times_nad_kombi_trim_ai on public.times_nad_kombi;
create trigger times_nad_kombi_trim_ai after insert on public.times_nad_kombi
  for each statement execute function public.times_trim();

-- Mezičasy z kontrolních bran. Nahrává je hra, a jen k rekordu: board = jméno tabulky, ref = id času v ní.
create table if not exists public.times_splits (
  board text not null,
  ref bigint not null,
  splits double precision[] not null,
  primary key (board, ref),
  constraint times_splits_board check (board in ('times', 'times_nad', 'times_brouk', 'times_nad_brouk', 'times_dodavka', 'times_nad_dodavka', 'times_kombi', 'times_nad_kombi')),
  constraint times_splits_len check (array_ndims(splits) = 1 and cardinality(splits) between 1 and 10)
);
alter table public.times_splits enable row level security;
revoke all on table public.times_splits from anon, authenticated;
grant select, insert on table public.times_splits to anon, authenticated;
drop policy if exists times_splits_select on public.times_splits;
create policy times_splits_select on public.times_splits for select to anon, authenticated using (true);
drop policy if exists times_splits_insert on public.times_splits;
create policy times_splits_insert on public.times_splits for insert to anon, authenticated with check (true);

-- Mezičasy musí patřit k uloženému času, růst a skončit před cílem.
create or replace function public.times_splits_check()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  total double precision;
  last double precision := 0;
  t double precision;
begin
  if new.board is null or new.board not in ('times', 'times_nad', 'times_brouk', 'times_nad_brouk', 'times_dodavka', 'times_nad_dodavka', 'times_kombi', 'times_nad_kombi') then
    raise exception 'neznámá tabulka';
  end if;
  execute format('select ms from public.%I where id = $1', new.board) into total using new.ref;
  if total is null then raise exception 'čas neexistuje'; end if;
  foreach t in array new.splits loop
    if t is null or not (t > last and t < total) then raise exception 'nesmyslné mezičasy'; end if;
    last := t;
  end loop;
  return new;
end;
$$;
revoke all on function public.times_splits_check() from public, anon, authenticated;
drop trigger if exists times_splits_check_bi on public.times_splits;
create trigger times_splits_check_bi before insert on public.times_splits
  for each row execute function public.times_splits_check();

commit;

notify pgrst, 'reload schema';

-- kontrola: počet uložených časů v každé tabulce
select 'Jižní svahy, kupé' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times
union all
select 'Nad Stráněmi, kupé' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_nad
union all
select 'Jižní svahy, Brouk' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_brouk
union all
select 'Nad Stráněmi, Brouk' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_nad_brouk
union all
select 'Jižní svahy, dodávka' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_dodavka
union all
select 'Nad Stráněmi, dodávka' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_nad_dodavka
union all
select 'Jižní svahy, kombi RS' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_kombi
union all
select 'Nad Stráněmi, kombi RS' as tabulka, count(*) as casu, min(ms) as nejlepsi from public.times_nad_kombi;
