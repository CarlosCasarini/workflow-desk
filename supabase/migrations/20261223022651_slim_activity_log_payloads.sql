-- =============================================================================
-- Store less data in the activity log.
--
-- insert / delete: only the id and a label (name or title), not the whole row.
-- update: still only the changed fields, but the free-text fields `notes` and
--         `description` are recorded as "(changed)" instead of their content.
--
-- Everything else is the same as in the initial schema. Existing log entries are
-- not rewritten.
-- =============================================================================
create or replace function private.log_activity()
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
    select jsonb_object_agg(
      n.key,
      case when n.key in ('notes', 'description') then '"(changed)"'::jsonb else n.value end
    ) into diff
    from jsonb_each(to_jsonb(new)) as n
    where n.key <> 'updated_at'
      and to_jsonb(old) -> n.key is distinct from n.value;

    if diff is null then
      return null; -- nothing really changed
    end if;
  else
    -- Clients and projects have a name; tasks have a title.
    diff := jsonb_build_object(
      'id', row_data ->> 'id',
      'label', coalesce(row_data ->> 'name', row_data ->> 'title')
    );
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
