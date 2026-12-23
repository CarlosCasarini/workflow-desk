-- =============================================================================
-- Demo workspaces: one private organization per visitor, instead of one shared by all.
--
-- 1. "Try the demo" signs the visitor in anonymously and calls create_demo_workspace().
-- 2. Users cannot delete or rename a demo organization, and an anonymous user cannot
--    become a permanent account.
-- 3. An hourly job deletes anonymous users older than 24 hours, with their data.
--
-- This replaces the shared demo of 20261223030000_open_demo.sql.
-- =============================================================================

drop function private.reset_demo();
drop index public.organizations_one_demo_idx;
-- The seeded organization was the shared demo. It is now a normal one, for development.
update public.organizations set is_demo = false where is_demo;

-- -----------------------------------------------------------------------------
-- 1. Signup: anonymous users get a profile but no organization.
--    create_demo_workspace() creates theirs. Otherwise the same as before.
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  new_org_id uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));

  if new.is_anonymous then
    return new;
  end if;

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

-- -----------------------------------------------------------------------------
-- 2. Guards
-- -----------------------------------------------------------------------------

-- Only for API users: the cleanup below must be able to delete.
create or replace function private.protect_demo_organization()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'DELETE' then
      raise exception 'The demo organization cannot be deleted.' using errcode = '42501';
    end if;
    raise exception 'The demo organization cannot be renamed.' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

-- Adding an email, phone or password turns an anonymous user into a permanent one, which
-- would keep its demo organization forever.
drop trigger protect_demo_login on auth.users;
drop function private.protect_demo_login();

create function private.protect_demo_login()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'A demo user cannot become a permanent account.' using errcode = '42501';
end;
$$;

create trigger protect_demo_login before update on auth.users
  for each row when (
    old.is_anonymous and (
      not new.is_anonymous
      or new.email is distinct from old.email
      or new.email_change is distinct from old.email_change
      or new.phone is distinct from old.phone
      or new.phone_change is distinct from old.phone_change
      or new.encrypted_password is distinct from old.encrypted_password
    )
  )
  execute function private.protect_demo_login();

-- -----------------------------------------------------------------------------
-- 3. Demo data
--
-- The only copy: used by create_demo_workspace() and by supabase/seed.sql. Dates are
-- relative to today, so there are always overdue and upcoming tasks. Fills an empty
-- organization. `emma` is the owner. Without the two colleagues, their tasks are
-- unassigned and the owner is the author of what they created.
-- -----------------------------------------------------------------------------
create function private.fill_demo_data(demo uuid, emma uuid, liam uuid default null, sofia uuid default null)
returns void
language plpgsql set search_path = ''
as $$
declare
  change record;
begin
  insert into public.clients
    (organization_id, name, email, phone, company, status, notes, created_by, created_at, updated_at)
  select
    demo, c.name, c.email, c.phone, c.company, c.status::public.client_status, c.notes,
    coalesce(c.created_by, emma), now() - make_interval(days => c.days_ago), now() - make_interval(days => c.days_ago)
  from (values
    ('Olivia Grant',   'olivia@greenleafcafe.example',   '+1 555-0101', 'Greenleaf Cafe',        'active',   'Prefers email. Weekly check-in on Mondays.',             emma,  80),
    ('Marcus Reed',    'marcus@summitfitness.example',   '+1 555-0102', 'Summit Fitness',        'active',   'Decision maker for all three gym locations.',            emma,  72),
    ('Priya Shah',     'priya@lumenskincare.example',    '+1 555-0103', 'Lumen Skincare',        'active',   'Launch date is tied to a trade show. Keep her updated.', sofia, 60),
    ('Daniel Cooper',  'daniel@cooperlegal.example',     '+1 555-0104', 'Cooper Legal Group',    'active',   'All copy needs legal review before publishing.',         emma,  50),
    ('Hannah Kim',     'hannah@pixelpets.example',       '+1 555-0105', 'Pixel Pets',            'active',   null,                                                     liam,  35),
    ('Tom Alvarez',    'tom@alvarezhomes.example',       '+1 555-0106', 'Alvarez Home Builders', 'lead',     'Asked for a quote for a new website.',                   emma,   9),
    ('Grace Miller',   'grace.miller@example.com',       null,          null,                    'lead',     'Freelance photographer. Referred by Olivia.',            sofia,  4),
    ('Victor Lang',    'victor@langtravel.example',      '+1 555-0108', 'Lang Travel',           'inactive', 'Paused all marketing work this year.',                   emma,  78)
  ) as c (name, email, phone, company, status, notes, created_by, days_ago);

  -- start_in / due_in are days from today (negative = in the past).
  insert into public.projects
    (organization_id, client_id, name, description, status, start_date, due_date, budget, created_by, created_at, updated_at)
  select
    demo, c.id, p.name, p.description, p.status::public.project_status,
    current_date + p.start_in, current_date + p.due_in, p.budget,
    coalesce(p.created_by, emma), now() - make_interval(days => p.days_ago), now() - make_interval(days => p.days_ago)
  from (values
    ('Olivia Grant'   , 'Website Redesign',        'New responsive website with online menu and table booking.', 'in_progress', -40,  15,   8500.00, emma,  45),
    ('Marcus Reed'    , 'Membership Landing Page', 'Landing page for the new-year membership campaign.',         'in_progress', -20,   6,   3200.00, emma,  25),
    ('Priya Shah'     , 'Product Launch Campaign', 'Email, social media and ads for the new serum line.',        'in_progress', -15,  30,  12000.00, sofia, 20),
    ('Daniel Cooper'  , 'Client Portal Copy',      'Rewrite the help pages of the client portal.',               'on_hold',     -30,  20,   2400.00, emma,  34),
    ('Hannah Kim'     , 'Mobile App UI Kit',       'Reusable design components for the Pixel Pets app.',         'planned',      10,  55,   6800.00, liam,   8),
    ('Olivia Grant'   , 'Brand Guidelines',        'Logo usage, colors, typography and tone of voice.',          'completed',   -75, -42,   4000.00, emma,  76),
    ('Victor Lang'    , 'Summer Travel Brochure',  'Cancelled when the client paused marketing.',                'cancelled',   -70, -30,   1500.00, emma,  74),
    ('Marcus Reed'    , 'Monthly SEO Support',     'Ongoing work, no fixed end date or budget.',                 'in_progress', -60, null,     null, liam,  62)
  ) as p (client, name, description, status, start_in, due_in, budget, created_by, days_ago)
  join public.clients c on c.name = p.client and c.organization_id = demo;

  -- due_in: days from today. Unfinished + negative = overdue. null = no date.
  insert into public.tasks
    (organization_id, project_id, title, description, status, priority, assignee_id, due_date, created_by, created_at, updated_at)
  select
    demo, p.id, t.title, t.description, t.status::public.task_status, t.priority::public.task_priority,
    t.assignee, current_date + t.due_in, p.created_by,
    now() - make_interval(days => t.days_ago), now() - make_interval(days => t.days_ago)
  from (values
    -- Website Redesign
    ('Website Redesign', 'Audit current website',            'List pages to keep, merge or remove.',              'done',        'medium', emma,  -32, 44),
    ('Website Redesign', 'Design homepage mockup',           'Desktop and mobile versions.',                      'done',        'high',   sofia, -18, 40),
    ('Website Redesign', 'Build online menu page',           'Menu items must be easy for the client to edit.',   'todo',        'high',   liam,    3, 22),
    ('Website Redesign', 'Integrate table booking form',     'Send a confirmation email to the guest.',           'todo',        'urgent', liam,   -2, 21),
    ('Website Redesign', 'Collect food photos from client',  null,                                                'todo',        'medium', emma,   -5, 20),
    ('Website Redesign', 'Test site on mobile devices',      null,                                                'todo',        'medium', null,   12, 18),
    -- Membership Landing Page
    ('Membership Landing Page', 'Write landing page copy',          'Focus on the free first week.',                     'done',        'high',   sofia,  -8, 24),
    ('Membership Landing Page', 'Design pricing section',           null,                                                'in_progress', 'high',   sofia,   0, 16),
    ('Membership Landing Page', 'Set up conversion tracking',       'Track clicks on the "Join now" button.',            'todo',        'medium', liam,    4, 14),
    ('Membership Landing Page', 'Get final approval from Marcus',   null,                                                'todo',        'urgent', emma,    5, 10),
    -- Product Launch Campaign
    ('Product Launch Campaign', 'Define target audience',           null,                                                'done',        'high',   emma,  -10, 19),
    ('Product Launch Campaign', 'Draft launch email sequence',      'Three emails: teaser, launch and reminder.',        'todo',        'high',   sofia,   2, 15),
    ('Product Launch Campaign', 'Prepare social media calendar',    'Cover the four weeks around launch day.',           'todo',        'medium', sofia,   9, 13),
    ('Product Launch Campaign', 'Create ad banners',                'Square, story and landscape formats.',              'todo',        'medium', liam,   16, 12),
    ('Product Launch Campaign', 'Book product photo shoot',         null,                                                'todo',        'urgent', emma,   -1, 11),
    ('Product Launch Campaign', 'Write press release',              null,                                                'todo',        'low',    null,   22,  6),
    -- Client Portal Copy (on hold)
    ('Client Portal Copy', 'Review existing help pages',       null,                                                'done',        'low',    emma,  -20, 33),
    ('Client Portal Copy', 'Rewrite onboarding guide',         'Waiting for legal review.',                         'in_progress', 'medium', emma,   14, 28),
    -- Mobile App UI Kit (planned)
    ('Mobile App UI Kit', 'Collect design references',        null,                                                'todo',        'low',    sofia,  13,  7),
    ('Mobile App UI Kit', 'Define color and type scale',      null,                                                'todo',        'medium', sofia,  20,  7),
    ('Mobile App UI Kit', 'Schedule kickoff call',            null,                                                'todo',        'high',   emma,    7,  5),
    -- Brand Guidelines (completed)
    ('Brand Guidelines', 'Finalize logo variations',         null,                                                'done',        'high',   sofia, -58, 74),
    ('Brand Guidelines', 'Deliver brand guidelines PDF',     null,                                                'done',        'medium', emma,  -43, 60),
    -- Monthly SEO Support
    ('Monthly SEO Support', 'Fix broken links',                 'Found 14 broken links in the last crawl.',          'todo',        'medium', liam,   -3, 17),
    ('Monthly SEO Support', 'Write monthly SEO report',         null,                                                'todo',        'medium', liam,    8,  9),
    ('Monthly SEO Support', 'Research local keywords',          'One list per gym location.',                        'todo',        'low',    null, null,  3)
  ) as t (project, title, description, status, priority, assignee, due_in, days_ago)
  join public.projects p on p.name = t.project and p.organization_id = demo;

  -- The inserts above were logged with today's date and no author. Copy both from the
  -- row itself, so the history looks real.
  update public.activity_logs log
  set actor_id   = entity.created_by,
      created_at = entity.created_at
  from (
    select id, created_by, created_at from public.clients
    union all
    select id, created_by, created_at from public.projects
    union all
    select id, created_by, created_at from public.tasks
  ) as entity
  where entity.id = log.entity_id
    and log.organization_id = demo;

  -- A few real status changes, so the history also has "update" entries.
  -- (updated_at on these tasks is the time the seed ran: a trigger sets it.)
  for change in
    select t.id, v.status::public.task_status as status, v.actor, now() - make_interval(hours => v.hours_ago) as at
    from (values
      ('Build online menu page',       'in_progress', liam,  76),
      ('Draft launch email sequence',  'in_progress', sofia, 51),
      ('Integrate table booking form', 'in_progress', liam,  28),
      ('Fix broken links',             'in_progress', liam,   5),
      ('Book product photo shoot',     'in_progress', emma,   2)
    ) as v (title, status, actor, hours_ago)
    join public.tasks t on t.title = v.title and t.organization_id = demo
  loop
    update public.tasks set status = change.status where id = change.id;

    update public.activity_logs
    set actor_id = coalesce(change.actor, emma), created_at = change.at
    where entity_id = change.id and action = 'update';
  end loop;
end;
$$;

revoke execute on function private.fill_demo_data(uuid, uuid, uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. RPC: creates the workspace of the signed-in anonymous user
-- -----------------------------------------------------------------------------
create function public.create_demo_workspace()
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  visitor uuid := (select auth.uid());
  demo    uuid;
begin
  if visitor is null or (select auth.jwt() ->> 'is_anonymous') is distinct from 'true' then
    raise exception 'Only demo visitors can create a demo workspace.' using errcode = '42501';
  end if;

  -- The lock makes a second call at the same time wait, and then fail below.
  perform 1 from public.profiles where id = visitor for update;
  if not found then
    raise exception 'This demo has expired.' using errcode = '42501';
  end if;
  if exists (select 1 from public.organization_members where user_id = visitor) then
    raise exception 'This visitor already has a workspace.' using errcode = '23505';
  end if;

  update public.profiles set full_name = 'Demo visitor' where id = visitor;
  insert into public.organizations (name, created_by, is_demo)
  values ('Brightside Studio', visitor, true)
  returning id into demo;
  insert into public.organization_members (organization_id, user_id, role)
  values (demo, visitor, 'owner');

  perform private.fill_demo_data(demo, visitor);
  return demo;
end;
$$;

revoke execute on function public.create_demo_workspace() from public, anon;
grant execute on function public.create_demo_workspace() to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Cleanup, every hour
-- -----------------------------------------------------------------------------
create function private.delete_expired_demos()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  expired uuid[];
begin
  select array_agg(id) into expired
  from auth.users
  where is_anonymous and created_at < now() - interval '24 hours';
  if expired is null then
    return 0;
  end if;

  -- Deleting a user does not delete the organization it created, so that comes first.
  -- Everything inside the organization is deleted with it.
  delete from public.organizations
  where is_demo and created_by = any (expired);
  delete from auth.users where id = any (expired);

  return cardinality(expired);
end;
$$;

revoke execute on function private.delete_expired_demos() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- Same name = replaces the job instead of adding another one.
select cron.schedule('delete-expired-demos', '17 * * * *', 'select private.delete_expired_demos()');
