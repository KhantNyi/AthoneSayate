-- Run after 008. One revocable iPhone credential per account.
begin;

create table public.shortcut_connections (
  account_id uuid primary key references public.accounts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.app_users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$')
);
alter table public.shortcut_connections enable row level security;
revoke all on public.shortcut_connections from public, anon, authenticated;
grant select (account_id), insert (account_id, token_hash), delete
  on public.shortcut_connections to authenticated;
grant select, update on public.shortcut_connections to service_role;

create policy "list own shortcuts" on public.shortcut_connections
  for select to authenticated using (user_id = (select auth.uid()));
create policy "connect own account" on public.shortcut_connections
  for insert to authenticated with check (
    user_id = (select auth.uid()) and public.owns_account(account_id)
  );
create policy "revoke own shortcuts" on public.shortcut_connections
  for delete to authenticated using (user_id = (select auth.uid()));

-- A hash of the credential and a random per-run key, never the message.
alter table public.transactions add column shortcut_import_id text;
create unique index transactions_shortcut_import_idx
  on public.transactions (shortcut_import_id) where shortcut_import_id is not null;

-- Only the web server can call this. Authorize and insert atomically. The
-- caller cannot supply a user, account, date, category, note or merchant.
create function public.import_shortcut_expense(
  p_token_hash text, p_import_id text, p_amount numeric
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  connection public.shortcut_connections%rowtype;
begin
  if p_import_id is null or p_import_id !~ '^[0-9a-f]{64}$'
     or p_amount is null or p_amount <= 0 or p_amount >= 10000000000
     or p_amount <> round(p_amount, 2) then
    return 'invalid';
  end if;
  select c.* into connection
    from public.shortcut_connections c
    join public.accounts a on a.id = c.account_id and a.user_id = c.user_id
    where c.token_hash = p_token_hash and not a.archived
    for share of c, a;
  if not found then return 'unauthorized'; end if;

  insert into public.transactions (user_id, account_id, type, amount, occurred_on, shortcut_import_id)
    values (connection.user_id, connection.account_id, 'expense', p_amount,
            (now() at time zone 'Asia/Bangkok')::date, p_import_id)
    on conflict (shortcut_import_id) where shortcut_import_id is not null do nothing;
  if found then return 'saved'; end if;
  return 'duplicate';
end;
$$;
revoke all on function public.import_shortcut_expense(text, text, numeric)
  from public, anon, authenticated;
grant execute on function public.import_shortcut_expense(text, text, numeric) to service_role;

commit;
