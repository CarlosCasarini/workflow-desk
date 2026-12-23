-- =============================================================================
-- Is the protection switched on?
-- These tests look at the database configuration, not at the data. The first two
-- cover EVERY table in `public`, so a new table without RLS fails here.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(7);

select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'public'::regnamespace
       and relkind in ('r', 'p')
       and not relrowsecurity $$,
  'every public table has RLS enabled'
);

select is_empty(
  $$ select c.relname, p.privilege
     from pg_class c
     cross join unnest(array['select', 'insert', 'update', 'delete', 'truncate']) as p (privilege)
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p', 'v', 'm')
       and has_table_privilege('anon', c.oid, p.privilege) $$,
  'anonymous visitors have no privileges on any public table'
);

-- Views ignore the RLS of the reader unless created with security_invoker.
select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'public'::regnamespace
       and (relkind = 'm'
            or (relkind = 'v'
                and not coalesce(reloptions && array['security_invoker=true', 'security_invoker=on'], false))) $$,
  'no public view bypasses RLS'
);

select ok(
  not (select rolbypassrls or rolsuper from pg_roles where rolname = 'authenticated'),
  'the authenticated role cannot bypass RLS'
);

select ok(
  not has_schema_privilege('anon', 'private', 'usage'),
  'anonymous visitors cannot reach the private schema'
);

select is_empty(
  $$ select proname from pg_proc
     where pronamespace = 'private'::regnamespace
       and prosecdef
       and not coalesce(proconfig::text like '%search_path=%', false) $$,
  'every security definer helper pins its search_path'
);

-- TRUNCATE empties a whole table and is not filtered by RLS, so nobody who uses
-- the app should have it.
select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'public'::regnamespace
       and relkind in ('r', 'p')
       and has_table_privilege('authenticated', oid, 'truncate') $$,
  'logged-in users cannot truncate any public table'
);

select * from finish();
rollback;
