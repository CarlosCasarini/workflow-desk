-- =============================================================================
-- Demo workspaces: does each visitor get a private one, and is it cleaned up?
--
-- Val and Wes are anonymous visitors, Eli has a normal account. Everything runs in
-- one transaction and ends in ROLLBACK: nothing is saved.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(40);

\set val '7e570000-0000-4000-8000-0000000000d1'
\set wes '7e570000-0000-4000-8000-0000000000d2'
\set eli '7e570000-0000-4000-8000-0000000000e1'

insert into auth.users (id, is_anonymous, created_at) values (:'val', true, now()), (:'wes', true, now());
insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values
  (:'eli', 'demo-eli@example.test', 'old-hash', '{"full_name": "Eli", "organization_name": "Eli Org"}');
select id as eli_org from public.organizations where created_by = :'eli' \gset
insert into public.clients (organization_id, name) values (:'eli_org', 'Eli Client');

select is((select count(*) from public.profiles where id in (:'val', :'wes')), 2::bigint,
  'an anonymous user gets a profile');
select is_empty(format('select 1 from public.organization_members where user_id in (%L, %L)', :'val', :'wes'),
  'but no organization at signup');

-- -----------------------------------------------------------------------------
-- 1. Who can create a workspace
-- -----------------------------------------------------------------------------
set local role anon;
select throws_ok('select public.create_demo_workspace()', '42501', null, 'signed-out: denied');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :'eli', 'role', 'authenticated', 'is_anonymous', false)::text, true) \g /dev/null
select throws_ok('select public.create_demo_workspace()', '42501', null, 'a normal account: denied');
select set_config('request.jwt.claims', json_build_object('sub', :'eli', 'role', 'authenticated')::text, true) \g /dev/null
select throws_ok('select public.create_demo_workspace()', '42501', null, 'without the claim: denied');

select set_config('request.jwt.claims', json_build_object('sub', :'val', 'role', 'authenticated', 'is_anonymous', true)::text, true) \g /dev/null
select public.create_demo_workspace() as val_org \gset
select throws_ok('select public.create_demo_workspace()', '23505', null, 'a second workspace: denied');
select throws_ok(format('select private.fill_demo_data(%L, %L)', :'val_org', :'val'), '42501', null,
  'the function that writes the data is not for users');
select throws_ok('select private.delete_expired_demos()', '42501', null, 'nor is the cleanup');

-- -----------------------------------------------------------------------------
-- 2. What the visitor gets
-- -----------------------------------------------------------------------------
select results_eq('select id, name, is_demo from public.organizations',
  format('select %L::uuid, %L, true', :'val_org', 'Brightside Studio'), 'Val sees one demo organization');
select is((select count(*) from public.clients), 8::bigint, '8 clients');
select is((select count(*) from public.projects), 8::bigint, '8 projects');
select is((select count(*) from public.tasks), 26::bigint, '26 tasks');
select isnt_empty($$ select 1 from public.tasks where due_date < current_date and status <> 'done' $$, 'some tasks are overdue');
select isnt_empty($$ select 1 from public.tasks where due_date between current_date and current_date + 7 and status <> 'done' $$, 'some are due soon');
select isnt_empty(format('select 1 from public.tasks where assignee_id = %L', :'val'), 'some are assigned to Val');
select is_empty(format('select 1 from public.tasks where assignee_id <> %L', :'val'), 'and none to anyone else');
select is_empty(format('select 1 from public.activity_logs where actor_id is distinct from %L', :'val'),
  'every log entry has Val as the author');
select is((select full_name from public.profiles), 'Demo visitor', 'the profile has a name');

-- -----------------------------------------------------------------------------
-- 3. Two visitors do not see each other
-- -----------------------------------------------------------------------------
insert into public.clients (organization_id, name) values (:'val_org', 'Only for Val');

select set_config('request.jwt.claims', json_build_object('sub', :'wes', 'role', 'authenticated', 'is_anonymous', true)::text, true) \g /dev/null
select is_empty('select 1 from public.organizations', 'before creating his, Wes sees no organization');
select public.create_demo_workspace() as wes_org \gset
select isnt(:'wes_org'::text, :'val_org'::text, 'Wes gets another organization');
select is((select count(*) from public.clients), 8::bigint, 'with 8 clients');
select is_empty($$ select 1 from public.clients where name in ('Only for Val', 'Eli Client') $$, 'and none from Val or Eli');
select is_empty(format('select 1 from public.tasks where organization_id <> %L', :'wes_org'), 'no tasks of others');
select is_empty(format('select 1 from public.activity_logs where organization_id <> %L', :'wes_org'), 'no activity of others');
select throws_ok(format('insert into public.clients (organization_id, name) values (%L, %L)', :'val_org', 'x'),
  '42501', null, 'Wes cannot write in the workspace of Val');

-- -----------------------------------------------------------------------------
-- 4. Guards
-- -----------------------------------------------------------------------------
select throws_ok('delete from public.organizations', '42501', 'permission denied for table organizations',
  'a visitor cannot delete the organization');
reset role;
grant delete on public.organizations to authenticated; -- undone by the rollback
set local role authenticated;
select throws_ok('delete from public.organizations', '42501', 'The demo organization cannot be deleted.',
  'not even if deleting organizations is allowed one day');
select throws_ok($$ update public.organizations set name = 'x' $$, '42501',
  'The demo organization cannot be renamed.', 'nor rename it');
select throws_ok('update public.organizations set is_demo = false', '42501', null, 'nor unmark it');

select set_config('request.jwt.claims', json_build_object('sub', :'eli', 'role', 'authenticated')::text, true) \g /dev/null
select throws_ok('update public.organizations set is_demo = true', '42501', null,
  'an owner cannot turn their organization into a demo');
select lives_ok($$ update public.organizations set name = 'Eli Studio' $$, 'an owner can still rename theirs');

-- As the Auth service would do it.
reset role;
select throws_ok(format('update auth.users set email_change = %L where id = %L', 'x@example.test', :'val'),
  '42501', null, 'a visitor cannot add an email');
select throws_ok(format('update auth.users set encrypted_password = %L where id = %L', 'x', :'val'),
  '42501', null, 'nor a password');
select lives_ok(format('update auth.users set encrypted_password = %L where id = %L', 'x', :'eli'),
  'a normal account can change its password');

-- -----------------------------------------------------------------------------
-- 5. Cleanup
-- -----------------------------------------------------------------------------
select isnt_empty($$ select 1 from cron.job where jobname = 'delete-expired-demos' and active $$, 'the job is scheduled');

update auth.users set created_at = now() - interval '25 hours' where id in (:'val', :'eli');
update auth.users set created_at = now() - interval '23 hours' where id = :'wes';
select private.delete_expired_demos() \g /dev/null

select is_empty(format('select 1 from auth.users where id = %L', :'val'), 'after 24 hours the visitor is deleted');
select is_empty(format($$ select 1 from public.organizations where id = %1$L
  union all select 1 from public.clients where organization_id = %1$L
  union all select 1 from public.tasks where organization_id = %1$L
  union all select 1 from public.activity_logs where organization_id = %1$L $$, :'val_org'),
  'with the organization and its data');
select is((select count(*) from public.clients where organization_id = :'wes_org'), 8::bigint, 'a newer demo stays');
select is((select count(*) from public.clients where organization_id = :'eli_org'), 1::bigint, 'an old normal account stays');
select is(private.delete_expired_demos(), 0, 'a second run finds nothing to delete');

select * from finish();
rollback;
