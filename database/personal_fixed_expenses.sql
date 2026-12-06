-- New owner-only records for planning; does not access the accounting ledger.
begin;
create table public.personal_fixed_expenses (
  owner_id uuid not null references auth.users(id) on delete cascade,
  period date not null check (extract(day from period)=1 and period >= date '2000-01-01' and period < date '2100-01-01'),
  kind text not null check (kind in ('income','items')),
  income_cents bigint check (income_cents between 0 and 9999999999),
  items jsonb,
  revision integer not null default 1 check (revision > 0),
  primary key (owner_id, kind, period),
  check (case when kind='income' then income_cents is not null and items is null
    else income_cents is null and items is not null and jsonb_typeof(items)='array'
      and octet_length(items::text) <= 24000 end)
);
alter table public.personal_fixed_expenses enable row level security;
revoke all on public.personal_fixed_expenses from public, anon, authenticated;
grant select, insert on public.personal_fixed_expenses to authenticated;
grant update (income_cents, items, revision) on public.personal_fixed_expenses to authenticated;
create policy fixed_expenses_owner_select on public.personal_fixed_expenses for select to authenticated
  using (owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create policy fixed_expenses_owner_insert on public.personal_fixed_expenses for insert to authenticated
  with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create policy fixed_expenses_owner_update on public.personal_fixed_expenses for update to authenticated
  using (owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false')
  with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
commit;
