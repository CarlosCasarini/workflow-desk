-- =============================================================================
-- Can one organization see or change another one's data?
--
-- Cast (each signup creates its own organization through the signup trigger):
--   Ana   owner of organization A
--   Bia   owner of organization B
--   Caio  owner of organization C, and also a plain member of A
--
-- How a test "logs in": the Supabase API runs each request as the role
-- `authenticated`, with the user id in `request.jwt.claims`. We set both by hand.
-- `reset role` goes back to the admin, who ignores RLS and sees what really
-- happened in the tables.
--
-- RLS blocks in two different ways:
--   INSERT, or moving a row to another org -> error 42501
--   SELECT / UPDATE / DELETE               -> no error, the rows just don't exist
--
-- Everything runs in one transaction and ends in ROLLBACK: nothing is saved, and
-- the tests do not depend on seed.sql.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(68);

-- -----------------------------------------------------------------------------
-- Setup (as admin)
-- -----------------------------------------------------------------------------
-- The app grants less than this (see 005_api_grants). Here the grants are wide on purpose, only
-- inside this transaction, so that RLS alone has to stop everything below.
grant select, insert, update, delete on all tables in schema public to authenticated;

\set ana  '7e570000-0000-4000-8000-00000000000a'
\set bia  '7e570000-0000-4000-8000-00000000000b'
\set caio '7e570000-0000-4000-8000-00000000000c'

\set client_a  '7e570001-0000-4000-8000-00000000000a'
\set client_b  '7e570001-0000-4000-8000-00000000000b'
\set project_a '7e570002-0000-4000-8000-00000000000a'
\set project_b '7e570002-0000-4000-8000-00000000000b'
\set task_a    '7e570003-0000-4000-8000-00000000000a'
\set task_b    '7e570003-0000-4000-8000-00000000000b'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'ana',  'rls-ana@example.test',  '{"full_name": "Ana",  "organization_name": "Org A"}'),
  (:'bia',  'rls-bia@example.test',  '{"full_name": "Bia",  "organization_name": "Org B"}'),
  (:'caio', 'rls-caio@example.test', '{"full_name": "Caio", "organization_name": "Org C"}');

select id as org_a from public.organizations where created_by = :'ana'  \gset
select id as org_b from public.organizations where created_by = :'bia'  \gset
select id as org_c from public.organizations where created_by = :'caio' \gset

insert into public.organization_members (organization_id, user_id, role)
values (:'org_a', :'caio', 'member');

insert into public.clients (id, organization_id, name) values
  (:'client_a', :'org_a', 'Client A'),
  (:'client_b', :'org_b', 'Client B');
insert into public.projects (id, organization_id, client_id, name) values
  (:'project_a', :'org_a', :'client_a', 'Project A'),
  (:'project_b', :'org_b', :'client_b', 'Project B');
insert into public.tasks (id, organization_id, project_id, title) values
  (:'task_a', :'org_a', :'project_a', 'Task A'),
  (:'task_b', :'org_b', :'project_b', 'Task B');

-- Without this, "Ana sees no log from B" could pass just because B has none.
select is(
  (select count(*) from public.activity_logs where organization_id = :'org_b'), 3::bigint,
  'setup: B has activity log rows to hide'
);

-- -----------------------------------------------------------------------------
-- 1. Reading: Ana sees all of A and nothing of B
--    Exact lists prove both halves: her data shows up, and only hers.
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :'ana', 'role', 'authenticated')::text, true) \g /dev/null

select is(auth.uid(), :'ana'::uuid, 'logged in as Ana');

select results_eq('select name from public.organizations', array['Org A'],
  'Ana reads only organization A');
select results_eq('select full_name from public.profiles order by 1', array['Ana', 'Caio'],
  'Ana reads only her profile and her colleague''s');
select results_eq('select distinct organization_id from public.organization_members', array[:'org_a'::uuid],
  'Ana reads only the member list of A');
select results_eq('select name from public.clients', array['Client A'],
  'Ana reads only clients of A');
select results_eq('select name from public.projects', array['Project A'],
  'Ana reads only projects of A');
select results_eq('select title from public.tasks', array['Task A'],
  'Ana reads only tasks of A');
select results_eq('select distinct organization_id from public.activity_logs', array[:'org_a'::uuid],
  'Ana reads only the activity log of A');

-- Knowing the exact id does not help.
select is_empty(format('select 1 from public.clients where id = %L', :'client_b'),
  'Ana cannot read a client of B by its id');
select is_empty(format('select 1 from public.projects where id = %L', :'project_b'),
  'Ana cannot read a project of B by its id');
select is_empty(format('select 1 from public.tasks where id = %L', :'task_b'),
  'Ana cannot read a task of B by its id');

-- -----------------------------------------------------------------------------
-- 2. Creating: Ana cannot put rows inside B
-- -----------------------------------------------------------------------------
select throws_ok(
  format('insert into public.clients (organization_id, name) values (%L, ''x'')', :'org_b'),
  '42501', null, 'Ana cannot create a client in B');
select throws_ok(
  format('insert into public.projects (organization_id, client_id, name) values (%L, %L, ''x'')', :'org_b', :'client_b'),
  '42501', null, 'Ana cannot create a project in B');
select throws_ok(
  format('insert into public.tasks (organization_id, project_id, title) values (%L, %L, ''x'')', :'org_b', :'project_b'),
  '42501', null, 'Ana cannot create a task in B');
select throws_ok(
  format('insert into public.organization_members (organization_id, user_id, role) values (%L, %L, ''owner'')', :'org_b', :'ana'),
  '42501', null, 'Ana cannot add herself to B');
select throws_ok(
  format('insert into public.activity_logs (organization_id, entity_type, entity_id, action) values (%L, ''clients'', %L, ''delete'')', :'org_b', :'client_b'),
  '42501', null, 'Ana cannot forge a log entry in B');
select throws_ok(
  format('insert into public.activity_logs (organization_id, entity_type, entity_id, action) values (%L, ''clients'', %L, ''delete'')', :'org_a', :'client_a'),
  '42501', null, 'Ana cannot forge a log entry in her own organization either');

-- -----------------------------------------------------------------------------
-- 3. Linking: rows of A cannot point at rows of B
--    Here the composite foreign keys do the blocking (error 23503), not RLS.
-- -----------------------------------------------------------------------------
select throws_ok(
  format('insert into public.projects (organization_id, client_id, name) values (%L, %L, ''x'')', :'org_a', :'client_b'),
  '23503', null, 'a project of A cannot use a client of B');
select throws_ok(
  format('insert into public.tasks (organization_id, project_id, title) values (%L, %L, ''x'')', :'org_a', :'project_b'),
  '23503', null, 'a task of A cannot use a project of B');
select throws_ok(
  format('update public.tasks set assignee_id = %L', :'bia'),
  '23503', null, 'a task of A cannot be assigned to someone outside A');

-- -----------------------------------------------------------------------------
-- 4. Moving: Ana cannot push her rows into B
-- -----------------------------------------------------------------------------
select throws_ok(format('update public.clients set organization_id = %L', :'org_b'),
  '42501', null, 'Ana cannot move a client to B');
select throws_ok(format('update public.projects set organization_id = %L', :'org_b'),
  '42501', null, 'Ana cannot move a project to B');
select throws_ok(format('update public.tasks set organization_id = %L', :'org_b'),
  '42501', null, 'Ana cannot move a task to B');
select throws_ok(format('update public.organizations set id = %L', :'org_b'),
  '42501', null, 'Ana cannot turn her organization into B');
select throws_ok(format('update public.profiles set id = %L', :'bia'),
  '42501', null, 'Ana cannot turn her profile into Bia''s');

-- Memberships: being refused with an error or finding no row to update are both
-- fine, so check the result instead.
select set_config('test.org_b', :'org_b', true) \g /dev/null
do $$ begin
  update public.organization_members set organization_id = current_setting('test.org_b')::uuid;
exception when insufficient_privilege then null;
end $$;
reset role;
select results_eq(
  format('select user_id from public.organization_members where organization_id = %L', :'org_b'),
  array[:'bia'::uuid], 'Ana cannot move a membership to B');
set local role authenticated;

-- -----------------------------------------------------------------------------
-- 5. Changing: UPDATE with no WHERE, on purpose
--    A WHERE clause would make Postgres apply the SELECT policy too, and that one
--    could hide a broken UPDATE policy. This is the harshest version of the test.
-- -----------------------------------------------------------------------------
select lives_ok($$ update public.organizations set name = 'hacked' $$,        'Ana updates every organization she can');
select lives_ok($$ update public.profiles      set full_name = 'hacked' $$,   'Ana updates every profile she can');
select lives_ok($$ update public.organization_members set role = 'owner' $$,  'Ana updates every membership she can');
select lives_ok($$ update public.clients       set name = 'hacked' $$,        'Ana updates every client she can');
select lives_ok($$ update public.projects      set name = 'hacked' $$,        'Ana updates every project she can');
select lives_ok($$ update public.tasks         set title = 'hacked' $$,       'Ana updates every task she can');
select lives_ok($$ update public.activity_logs set entity_type = 'hacked' $$, 'Ana updates every log entry she can');

reset role;
select results_eq(
  format('select name from public.organizations where id in (%L, %L, %L) order by created_by', :'org_a', :'org_b', :'org_c'),
  array['hacked', 'Org B', 'Org C'], 'only organization A was renamed');
select results_eq(
  format('select full_name from public.profiles where id in (%L, %L, %L) order by id', :'ana', :'bia', :'caio'),
  array['hacked', 'Bia', 'Caio'], 'only Ana''s own profile changed');
select results_eq(
  format('select name from public.clients where id in (%L, %L) order by id', :'client_a', :'client_b'),
  array['hacked', 'Client B'], 'the client of B did not change');
select results_eq(
  format('select name from public.projects where id in (%L, %L) order by id', :'project_a', :'project_b'),
  array['hacked', 'Project B'], 'the project of B did not change');
select results_eq(
  format('select title from public.tasks where id in (%L, %L) order by id', :'task_a', :'task_b'),
  array['hacked', 'Task B'], 'the task of B did not change');
select is_empty($$ select 1 from public.activity_logs where entity_type = 'hacked' $$,
  'no log entry can be rewritten, not even in A');

select is(
  (select role::text from public.organization_members where organization_id = :'org_a' and user_id = :'caio'),
  'member', 'not even the owner of A can change Caio''s role');

-- -----------------------------------------------------------------------------
-- 6. Caio: a plain member of A and owner of C
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :'caio', 'role', 'authenticated')::text, true) \g /dev/null

select results_eq('select id from public.organizations order by id',
  format('select unnest(array[%L, %L]::uuid[]) order by 1', :'org_a', :'org_c'),
  'Caio reads his two organizations and not B');
select results_eq('select id from public.clients', array[:'client_a'::uuid],
  'Caio reads the client of A and not the one of B');
select lives_ok(
  format('insert into public.clients (organization_id, name) values (%L, ''From Caio'')', :'org_a'),
  'Caio can create a client in A');
select throws_ok(
  format('insert into public.clients (organization_id, name) values (%L, ''x'')', :'org_b'),
  '42501', null, 'Caio cannot create a client in B');
select throws_ok(
  format('insert into public.organization_members (organization_id, user_id) values (%L, %L)', :'org_a', :'bia'),
  '42501', null, 'a plain member cannot add people to A');

-- Caio owns C, so these touch C only. A must stay as it was.
select lives_ok($$ update public.organizations set name = 'by Caio' $$,      'Caio updates every organization he can');
select lives_ok($$ update public.organization_members set role = 'owner' $$, 'Caio updates every membership he can');
select lives_ok($$ delete from public.organizations $$,                      'Caio deletes every organization he can');

reset role;
select results_eq(
  format('select name from public.organizations where id in (%L, %L, %L) order by created_by', :'org_a', :'org_b', :'org_c'),
  array['hacked', 'Org B'], 'Caio deleted only C; A and B are untouched');
select is(
  (select role::text from public.organization_members where organization_id = :'org_a' and user_id = :'caio'),
  'member', 'Caio cannot promote himself in A');

-- Leaving an organization ends the access immediately.
delete from public.organization_members where organization_id = :'org_a' and user_id = :'caio';
set local role authenticated;
select is_empty('select 1 from public.clients',       'after leaving A, Caio reads no client');
select is_empty('select 1 from public.activity_logs', 'after leaving A, Caio reads no log entry');

-- -----------------------------------------------------------------------------
-- 7. The other direction: Bia sees B and nothing of A
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', :'bia', 'role', 'authenticated')::text, true) \g /dev/null

select results_eq('select name from public.organizations', array['Org B'], 'Bia reads only organization B');
select results_eq('select full_name from public.profiles', array['Bia'],   'Bia reads only her own profile');
select results_eq('select name from public.clients',  array['Client B'],   'Bia reads only clients of B');
select results_eq('select name from public.projects', array['Project B'],  'Bia reads only projects of B');
select results_eq('select title from public.tasks',   array['Task B'],     'Bia reads only tasks of B');

-- -----------------------------------------------------------------------------
-- 8. Deleting: DELETE with no WHERE, for the same reason as section 5
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', :'ana', 'role', 'authenticated')::text, true) \g /dev/null

delete from public.activity_logs;
delete from public.tasks;
delete from public.projects;
delete from public.clients;
delete from public.profiles;
delete from public.organization_members;

reset role;
select results_eq(
  format('select id from public.tasks where id in (%L, %L)', :'task_a', :'task_b'),
  array[:'task_b'::uuid], 'Ana deleted her task, but not the one of B');
select results_eq(
  format('select id from public.projects where id in (%L, %L)', :'project_a', :'project_b'),
  array[:'project_b'::uuid], 'Ana deleted her project, but not the one of B');
select results_eq(
  format('select id from public.clients where id in (%L, %L)', :'client_a', :'client_b'),
  array[:'client_b'::uuid], 'Ana deleted her client, but not the one of B');
select isnt_empty(
  format('select 1 from public.organization_members where organization_id = %L and user_id = %L', :'org_b', :'bia'),
  'Ana could not remove Bia from B');
select is(
  (select count(*) from public.activity_logs where organization_id = :'org_b' and action = 'insert'), 3::bigint,
  'Ana could not erase the activity log of B');
select is(
  (select count(*) from public.profiles where id in (:'ana', :'bia', :'caio')), 3::bigint,
  'nobody can delete profiles');

-- -----------------------------------------------------------------------------
-- 9. A visitor who is not logged in
-- -----------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true) \g /dev/null

select throws_ok('select 1 from public.clients', '42501', null, 'a visitor cannot read clients');
select throws_ok(
  format('insert into public.clients (organization_id, name) values (%L, ''x'')', :'org_b'),
  '42501', null, 'a visitor cannot create a client');

-- -----------------------------------------------------------------------------
-- 10. The member list is read-only for everyone, owners included
--     There are no invites yet. If owners could add any user id, they would read
--     the profile of people who never agreed to join. If they could delete, the
--     only owner could leave and lock everybody out of the organization.
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :'bia', 'role', 'authenticated')::text, true) \g /dev/null

select throws_ok(
  format('insert into public.organization_members (organization_id, user_id) values (%L, %L)', :'org_b', :'ana'),
  '42501', null, 'an owner cannot add a stranger to their organization');
update public.organization_members set role = 'member';
delete from public.organization_members;

reset role;
select results_eq(
  format('select user_id, role::text from public.organization_members where organization_id = %L', :'org_b'),
  format('select %L::uuid, ''owner''', :'bia'),
  'an owner cannot demote or remove themselves');

reset role;
select * from finish();
rollback;
