-- =============================================================================
-- What can the API roles do, before RLS?
-- The lists are complete: any extra or missing privilege fails here, including on new
-- tables. The result must not depend on the default privileges of the project.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(9);

select results_eq(
  $$ select c.relname::text collate "default", string_agg(p.privilege, ',' order by p.position)
     from pg_class c
     cross join unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger', 'maintain'])
       with ordinality as p (privilege, position)
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p', 'v', 'm')
       and has_table_privilege('authenticated', c.oid, p.privilege)
     group by c.relname
     order by c.relname $$,
  $$ values ('activity_logs', 'select'),
            ('clients', 'select,insert,update,delete'),
            ('organization_members', 'select'),
            ('organizations', 'select'),
            ('profiles', 'select'),
            ('projects', 'select,insert,update,delete'),
            ('tasks', 'select,insert,update,delete') $$,
  'logged-in users have only these privileges on whole tables'
);

select results_eq(
  $$ select c.relname::text collate "default", a.attname::text collate "default"
     from pg_class c
     join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p', 'v', 'm')
       and not has_table_privilege('authenticated', c.oid, 'update')
       and has_column_privilege('authenticated', c.oid, a.attnum, 'update')
     order by 1, 2 $$,
  $$ values ('organizations', 'name'), ('profiles', 'avatar_url'), ('profiles', 'full_name') $$,
  'and can update only these columns of the other tables'
);

select is_empty(
  $$ select c.relname, p.privilege
     from pg_class c
     cross join unnest(array['select', 'insert', 'update', 'references']) as p (privilege)
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p', 'v', 'm')
       and has_any_column_privilege('anon', c.oid, p.privilege) $$,
  'signed-out visitors have no privileges, not even on single columns'
);

select is_empty(
  $$ select c.relname, r.role
     from pg_class c
     cross join unnest(array['anon', 'authenticated']) as r (role)
     where c.relnamespace = 'public'::regnamespace
       and c.relkind = 'S'
       and (has_sequence_privilege(r.role, c.oid, 'usage')
            or has_sequence_privilege(r.role, c.oid, 'select')
            or has_sequence_privilege(r.role, c.oid, 'update')) $$,
  'nobody uses sequences directly'
);

select results_eq(
  $$ select p.proname::text collate "default" from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and has_function_privilege('authenticated', p.oid, 'execute')
     order by 1 $$,
  $$ values ('create_demo_workspace'), ('is_done') $$,
  'logged-in users can call only these functions'
);

select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and has_function_privilege('anon', p.oid, 'execute') $$,
  'signed-out visitors can call none'
);

select ok(has_schema_privilege('authenticated', 'public', 'usage'), 'logged-in users can use the schema');

-- A table created by a later migration, which runs as this same role.
create table public.new_table_probe (id bigint generated always as identity primary key);
select ok(not has_table_privilege('authenticated', 'public.new_table_probe', 'select, insert, update, delete'),
  'a new table is closed to logged-in users until a migration grants access');
select ok(not has_table_privilege('anon', 'public.new_table_probe', 'select, insert, update, delete'),
  'and to signed-out visitors');

select * from finish();
rollback;
