create table public.tennislasa_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"players":[],"sessions":[]}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

alter table public.tennislasa_state enable row level security;
revoke all on table public.tennislasa_state from anon;
grant select, insert, update on table public.tennislasa_state to authenticated;

create policy "Owners can read their club state"
  on public.tennislasa_state for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Owners can create their club state"
  on public.tennislasa_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Owners can update their club state"
  on public.tennislasa_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
