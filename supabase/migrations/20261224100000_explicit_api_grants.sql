-- =============================================================================
-- Say exactly what the API can do, whatever the defaults of the project are
--
-- A Supabase project can give new tables to the API roles automatically or not ("Grant API
-- access to new tables automatically"). The tables worked only with that option on. Now the
-- result is the same either way: remove everything, then grant only what the app needs.
--
-- These are the outer limits. RLS still decides which rows each user can reach.
-- =============================================================================

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Future migrations must grant access to their own tables, sequences and functions.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

grant usage on schema public to authenticated;

grant select on public.profiles, public.organizations, public.organization_members,
                public.activity_logs
  to authenticated;
grant select, insert, update, delete on public.clients, public.projects, public.tasks
  to authenticated;

-- Only these columns. In particular, nobody can change organizations.is_demo.
grant update (full_name, avatar_url) on public.profiles      to authenticated;
grant update (name)                  on public.organizations to authenticated;

-- Functions the app calls: a computed field of tasks, and "Try the demo".
revoke execute on function public.is_done(public.tasks), public.create_demo_workspace()
  from public, anon;
grant execute on function public.is_done(public.tasks), public.create_demo_workspace()
  to authenticated;
