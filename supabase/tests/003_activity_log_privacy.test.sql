-- =============================================================================
-- Does the activity log keep personal data out?
--
--   insert / delete -> only the id and a label
--   update          -> changed fields; notes, email and phone show "(changed)"
--
-- Everything runs in one transaction and ends in ROLLBACK: nothing is saved, and
-- the tests do not depend on seed.sql.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

\set dora   '7e570000-0000-4000-8000-00000000000d'
\set client '7e570001-0000-4000-8000-00000000000d'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'dora', 'log-dora@example.test', '{"full_name": "Dora", "organization_name": "Org D"}');
select id as org from public.organizations where created_by = :'dora' \gset

insert into public.clients (id, organization_id, name, email, phone, notes)
values (:'client', :'org', 'Client D', 'old@example.test', '111', 'old secret');

select is(
  (select changes from public.activity_logs where entity_id = :'client' and action = 'insert'),
  jsonb_build_object('id', :'client', 'label', 'Client D'),
  'insert stores only the id and the label');

update public.clients
set email = 'new@example.test', phone = '222', notes = 'new secret', status = 'lead'
where id = :'client';

select is(
  (select changes from public.activity_logs where entity_id = :'client' and action = 'update'),
  '{"email": "(changed)", "phone": "(changed)", "notes": "(changed)", "status": "lead"}'::jsonb,
  'update masks email, phone and notes, and keeps the other changed fields');

delete from public.clients where id = :'client';

select is(
  (select changes from public.activity_logs where entity_id = :'client' and action = 'delete'),
  jsonb_build_object('id', :'client', 'label', 'Client D'),
  'delete stores only the id and the label');

select is(
  (select count(*) from public.activity_logs where entity_id = :'client'), 3::bigint,
  'each action is logged once');

select is_empty(
  format($$ select 1 from public.activity_logs
            where entity_id = %L and changes::text ~ 'secret|example\.test|111|222' $$, :'client'),
  'no log entry contains the old or new values');

select * from finish();
rollback;
