-- My Fitness: database setup. Paste this whole file into Supabase > SQL Editor > Run.
-- One table holds every person's documents. Row level security makes each row visible
-- and editable only by the person who owns it.

create table if not exists public.docs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path       text not null,
  parent     text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path),
  constraint docs_size check (octet_length(data::text) < 100000)
);

create index if not exists docs_parent_idx on public.docs (user_id, parent);

alter table public.docs enable row level security;

drop policy if exists "read own docs"   on public.docs;
drop policy if exists "insert own docs" on public.docs;
drop policy if exists "update own docs" on public.docs;
drop policy if exists "delete own docs" on public.docs;

create policy "read own docs"   on public.docs for select to authenticated using (auth.uid() = user_id);
create policy "insert own docs" on public.docs for insert to authenticated with check (auth.uid() = user_id);
create policy "update own docs" on public.docs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own docs" on public.docs for delete to authenticated using (auth.uid() = user_id);

-- Keep one person from filling the free database: at most 5000 documents each.
create or replace function public.docs_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.docs where user_id = new.user_id) >= 5000 then
    raise exception 'quota_exceeded';
  end if;
  return new;
end $$;

drop trigger if exists docs_limit_trg on public.docs;
create trigger docs_limit_trg before insert on public.docs for each row execute function public.docs_limit();

-- Live sync between a person's devices.
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null;
end $$;
