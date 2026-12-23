-- =============================================================================
-- Can a visitor break the open demo, or reach anything outside it?
--
-- Dee owns the demo organization and Eli owns a normal one. Everything runs in one
-- transaction and ends in ROLLBACK: nothing is saved.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(28);

\set dee '7e570000-0000-4000-8000-0000000000d1'
\set eli '7e570000-0000-4000-8000-0000000000e1'

-- Only one organization can be the demo: the seeded one steps aside for this test.
update public.organizations set is_demo = false where is_demo;

insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values
  (:'dee', 'demo-dee@example.test', 'old-hash', '{"full_name": "Dee", "organization_name": "Demo Org"}'),
  (:'eli', 'demo-eli@example.test', 'old-hash', '{"full_name": "Eli", "organization_name": "Eli Org"}');
select id as demo_org from public.organizations where created_by = :'dee' \gset
select id as eli_org  from public.organizations where created_by = :'eli' \gset

select lives_ok('select private.reset_demo()', 'without a demo organization, the reset does nothing');
select is((select count(*) from public.clients where organization_id = :'demo_org'), 0::bigint,
  'and creates no data');

update public.organizations set is_demo = true where id = :'demo_org';
select throws_ok(format('update public.organizations set is_demo = true where id = %L', :'eli_org'),
  '23505', null, 'there can be only one demo organization');

insert into public.clients (organization_id, name) values (:'eli_org', 'Eli Client');
select private.reset_demo() \g /dev/null

-- -----------------------------------------------------------------------------
-- 1. Signed in as the demo user
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :'dee', 'role', 'authenticated')::text, true) \g /dev/null

select results_eq('select id from public.organizations', format('select %L::uuid', :'demo_org'),
  'the demo user sees only the demo organization');
select is((select count(*) from public.clients), 8::bigint, 'and only its clients');
select is_empty($$ select 1 from public.clients where name = 'Eli Client' $$, 'not the ones of others');
select is_empty(format('select 1 from public.projects where organization_id <> %L', :'demo_org'),
  'no projects of others');
select is_empty(format('select 1 from public.tasks where organization_id <> %L', :'demo_org'),
  'no tasks of others');
select is_empty(format('select 1 from public.activity_logs where organization_id <> %L', :'demo_org'),
  'no activity of others');
select throws_ok(format('insert into public.clients (organization_id, name) values (%L, %L)', :'eli_org', 'x'),
  '42501', null, 'the demo user cannot create data in another organization');

select throws_ok('delete from public.organizations', '42501', 'The demo organization cannot be deleted.',
  'the demo organization cannot be deleted');
select throws_ok($$ update public.organizations set name = 'x' $$, '42501',
  'The demo organization cannot be renamed.', 'nor renamed');
select throws_ok('update public.organizations set is_demo = false', '42501', null, 'nor unmarked');
select throws_ok('select private.reset_demo()', '42501', null, 'a user cannot run the reset');

-- What a visitor may leave behind.
delete from public.tasks;
delete from public.clients where name = 'Tom Alvarez';
insert into public.clients (organization_id, name) values (:'demo_org', 'Left by a visitor');
update public.profiles set full_name = 'Rude name' where id = :'dee';

-- -----------------------------------------------------------------------------
-- 2. Signed in as the owner of a normal organization
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', :'eli', 'role', 'authenticated')::text, true) \g /dev/null

select throws_ok('update public.organizations set is_demo = true', '42501', null,
  'an owner cannot turn their organization into the demo');
select lives_ok($$ update public.organizations set name = 'Eli Studio' $$, 'an owner can still rename theirs');
select is((select name from public.organizations), 'Eli Studio', 'and the new name is saved');

-- -----------------------------------------------------------------------------
-- 3. Login, as the Auth service would change it
-- -----------------------------------------------------------------------------
reset role;

select throws_ok(format('update auth.users set encrypted_password = %L where id = %L', 'new-hash', :'dee'),
  '42501', 'The login of a demo account cannot be changed.', 'the demo password cannot be changed');
select throws_ok(format('update auth.users set email_change = %L where id = %L', 'x@example.test', :'dee'),
  '42501', null, 'an email change cannot be requested');
select lives_ok(format('update auth.users set last_sign_in_at = now() where id = %L', :'dee'),
  'signing in still works');
select lives_ok(format('update auth.users set encrypted_password = %L where id = %L', 'new-hash', :'eli'),
  'other users can change their password');

-- -----------------------------------------------------------------------------
-- 4. The reset undoes everything, and running it twice changes nothing
-- -----------------------------------------------------------------------------
create function pg_temp.demo_data() returns table (line text) language sql as $$
  select concat_ws('|', 'client', name, email, status, created_at) from public.clients
    where organization_id = (select id from public.organizations where is_demo)
  union all
  select concat_ws('|', 'project', name, status, due_date, budget) from public.projects
    where organization_id = (select id from public.organizations where is_demo)
  union all
  select concat_ws('|', 'task', title, status, priority, due_date) from public.tasks
    where organization_id = (select id from public.organizations where is_demo)
  union all
  select concat_ws('|', 'log', entity_type, action, created_at) from public.activity_logs
    where organization_id = (select id from public.organizations where is_demo)
$$;

select private.reset_demo() \g /dev/null
create temp table first_run as select line from pg_temp.demo_data();
select is((select count(*) from first_run), 89::bigint,
  '8 clients, 8 projects, 26 tasks and 47 log entries');
select is_empty($$ select 1 from first_run where line like '%Left by a visitor%' $$, 'the visitor''s data is gone');
select isnt_empty($$ select 1 from first_run where line like 'client|Tom Alvarez%' $$, 'the deleted client is back');
select is((select full_name from public.profiles where id = :'dee'), 'Emma Carter', 'the profile name is restored');

select private.reset_demo() \g /dev/null
select bag_eq('select line from pg_temp.demo_data()', 'select line from first_run', 'a second reset gives the same data');
select is((select count(*) from public.clients where organization_id = :'eli_org'), 1::bigint,
  'the reset leaves other organizations alone');

-- -----------------------------------------------------------------------------
-- 5. A normal organization can still be deleted
-- -----------------------------------------------------------------------------
set local role authenticated;
select lives_ok('delete from public.organizations', 'an owner can still delete their organization');

select * from finish();
rollback;
