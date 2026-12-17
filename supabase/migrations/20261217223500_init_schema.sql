-- =============================================================================
-- WorkFlow Desk — initial schema
-- Tables, multi-organization isolation (RLS), signup bootstrap and activity log.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Private schema for helper functions
--    Functions here are NOT exposed through the Supabase REST API.
-- -----------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
create type public.org_role       as enum ('owner', 'member');
create type public.client_status  as enum ('lead', 'active', 'inactive');
create type public.project_status as enum ('planned', 'in_progress', 'on_hold', 'completed', 'cancelled');
create type public.task_status    as enum ('todo', 'in_progress', 'done');
create type public.task_priority  as enum ('low', 'medium', 'high', 'urgent');

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- One profile per auth user (Supabase already manages auth.users).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id         uuid not null references auth.users (id) on delete cascade,
  role            public.org_role not null default 'member',
  created_at      timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_id_idx on public.organization_members (user_id);

create table public.clients (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 200),
  email           text check (char_length(email) <= 254),
  phone           text check (char_length(phone) <= 40),
  company         text check (char_length(company) <= 200),
  status          public.client_status not null default 'active',
  notes           text check (char_length(notes) <= 5000),
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- Lets other tables reference (id, organization_id) together.
  unique (id, organization_id)
);
create index clients_organization_id_idx on public.clients (organization_id);

create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id       uuid not null,
  name            text not null check (char_length(name) between 1 and 200),
  description     text check (char_length(description) <= 5000),
  status          public.project_status not null default 'planned',
  start_date      date,
  due_date        date,
  budget          numeric(12, 2) check (budget >= 0),
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (id, organization_id),
  -- Composite FK: the client must belong to the SAME organization.
  foreign key (client_id, organization_id)
    references public.clients (id, organization_id) on delete restrict,
  check (start_date is null or due_date is null or due_date >= start_date)
);
create index projects_organization_id_idx on public.projects (organization_id);
create index projects_client_id_idx on public.projects (client_id);

create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id      uuid not null,
  title           text not null check (char_length(title) between 1 and 200),
  description     text check (char_length(description) <= 5000),
  status          public.task_status not null default 'todo',
  priority        public.task_priority not null default 'medium',
  assignee_id     uuid,
  due_date        date,
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- The project must belong to the SAME organization.
  foreign key (project_id, organization_id)
    references public.projects (id, organization_id) on delete cascade,
  -- The assignee must be a member of the SAME organization.
  -- If they leave the organization, the task becomes unassigned.
  foreign key (organization_id, assignee_id)
    references public.organization_members (organization_id, user_id)
    on delete set null (assignee_id)
);
create index tasks_organization_id_idx on public.tasks (organization_id);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_assignee_id_idx on public.tasks (assignee_id);

create table public.activity_logs (
  id              bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id        uuid references auth.users (id) on delete set null,
  entity_type     text not null,
  entity_id       uuid not null,
  action          text not null check (action in ('insert', 'update', 'delete')),
  changes         jsonb,
  created_at      timestamptz not null default now()
);
create index activity_logs_org_created_idx on public.activity_logs (organization_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Helper functions used by the RLS policies
--    security definer: they read organization_members without being blocked by
--    its own RLS (which would otherwise cause infinite recursion).
--    search_path = '': every name is fully qualified, so nobody can hijack them.
-- -----------------------------------------------------------------------------
create function private.is_org_member(org uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org
      and m.user_id = (select auth.uid())
  );
$$;

create function private.is_org_owner(org uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  );
$$;

-- True when the current user and `other_user` share at least one organization.
create function private.shares_org_with(other_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members mine
    join public.organization_members theirs
      on theirs.organization_id = mine.organization_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = other_user
  );
$$;

revoke execute on function private.is_org_member(uuid)   from public, anon;
revoke execute on function private.is_org_owner(uuid)    from public, anon;
revoke execute on function private.shares_org_with(uuid) from public, anon;
grant  execute on function private.is_org_member(uuid)   to authenticated;
grant  execute on function private.is_org_owner(uuid)    to authenticated;
grant  execute on function private.shares_org_with(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security
--    Enabled on every table. No policy = no access.
--    The anonymous role gets no privileges at all on these tables.
-- -----------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.organizations        enable row level security;
alter table public.organization_members enable row level security;
alter table public.clients              enable row level security;
alter table public.projects             enable row level security;
alter table public.tasks                enable row level security;
alter table public.activity_logs        enable row level security;

revoke all on public.profiles, public.organizations, public.organization_members,
              public.clients, public.projects, public.tasks, public.activity_logs
  from anon;

-- profiles: see yourself and colleagues; edit only yourself.
create policy "profiles: read self and colleagues" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.shares_org_with(id));

create policy "profiles: update self" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- organizations: members read; owners update/delete.
-- (Created only by the signup trigger in the MVP.)
create policy "organizations: members read" on public.organizations
  for select to authenticated
  using (private.is_org_member(id));

create policy "organizations: owners update" on public.organizations
  for update to authenticated
  using (private.is_org_owner(id))
  with check (private.is_org_owner(id));

create policy "organizations: owners delete" on public.organizations
  for delete to authenticated
  using (private.is_org_owner(id));

-- organization_members: members read the member list; owners manage it.
create policy "members: members read" on public.organization_members
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members: owners insert" on public.organization_members
  for insert to authenticated
  with check (private.is_org_owner(organization_id));

create policy "members: owners update" on public.organization_members
  for update to authenticated
  using (private.is_org_owner(organization_id))
  with check (private.is_org_owner(organization_id));

create policy "members: owners delete" on public.organization_members
  for delete to authenticated
  using (private.is_org_owner(organization_id));

-- clients / projects / tasks: full access for members of the organization.
-- `with check` stops a row from being created in, or moved to, another org.
create policy "clients: members read" on public.clients
  for select to authenticated using (private.is_org_member(organization_id));
create policy "clients: members insert" on public.clients
  for insert to authenticated with check (private.is_org_member(organization_id));
create policy "clients: members update" on public.clients
  for update to authenticated
  using (private.is_org_member(organization_id))
  with check (private.is_org_member(organization_id));
create policy "clients: members delete" on public.clients
  for delete to authenticated using (private.is_org_member(organization_id));

create policy "projects: members read" on public.projects
  for select to authenticated using (private.is_org_member(organization_id));
create policy "projects: members insert" on public.projects
  for insert to authenticated with check (private.is_org_member(organization_id));
create policy "projects: members update" on public.projects
  for update to authenticated
  using (private.is_org_member(organization_id))
  with check (private.is_org_member(organization_id));
create policy "projects: members delete" on public.projects
  for delete to authenticated using (private.is_org_member(organization_id));

create policy "tasks: members read" on public.tasks
  for select to authenticated using (private.is_org_member(organization_id));
create policy "tasks: members insert" on public.tasks
  for insert to authenticated with check (private.is_org_member(organization_id));
create policy "tasks: members update" on public.tasks
  for update to authenticated
  using (private.is_org_member(organization_id))
  with check (private.is_org_member(organization_id));
create policy "tasks: members delete" on public.tasks
  for delete to authenticated using (private.is_org_member(organization_id));

-- activity_logs: read-only for members. Rows are written only by triggers.
create policy "activity: members read" on public.activity_logs
  for select to authenticated using (private.is_org_member(organization_id));

-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------

-- 5.1 Keep updated_at current.
create function private.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.organizations
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.clients
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.tasks
  for each row execute function private.set_updated_at();

-- 5.2 Signup bootstrap: profile + organization + owner membership,
--     all in the same transaction as the new auth user.
create function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  new_org_id uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));

  insert into public.organizations (name, created_by)
  values (
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''), 'My workspace'), 120),
    new.id
  )
  returning id into new_org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_org_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 5.3 Activity log for clients, projects and tasks.
--     Records who did what; for updates, stores only the fields that changed.
create function private.log_activity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  row_data jsonb;
  diff     jsonb;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
  else
    row_data := to_jsonb(new);
  end if;

  -- When a whole organization is deleted, its rows are removed in cascade:
  -- there is nothing left to log against.
  if not exists (
    select 1 from public.organizations o
    where o.id = (row_data ->> 'organization_id')::uuid
  ) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    select jsonb_object_agg(n.key, n.value) into diff
    from jsonb_each(to_jsonb(new)) as n
    where n.key <> 'updated_at'
      and to_jsonb(old) -> n.key is distinct from n.value;

    if diff is null then
      return null; -- nothing really changed
    end if;
  else
    diff := row_data;
  end if;

  insert into public.activity_logs (organization_id, actor_id, entity_type, entity_id, action, changes)
  values (
    (row_data ->> 'organization_id')::uuid,
    (select auth.uid()),
    tg_table_name,
    (row_data ->> 'id')::uuid,
    lower(tg_op),
    diff
  );

  return null; -- AFTER trigger: return value is ignored
end;
$$;

create trigger log_activity after insert or update or delete on public.clients
  for each row execute function private.log_activity();
create trigger log_activity after insert or update or delete on public.projects
  for each row execute function private.log_activity();
create trigger log_activity after insert or update or delete on public.tasks
  for each row execute function private.log_activity();
