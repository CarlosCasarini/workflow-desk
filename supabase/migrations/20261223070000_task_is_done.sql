-- =============================================================================
-- Computed field `is_done` on tasks, so the API can list unfinished tasks first
-- with `order=is_done`.
--
-- A function and not a stored column: a column would also show up in the activity
-- log each time the status changes.
-- =============================================================================
create function public.is_done(task public.tasks)
returns boolean
language sql immutable set search_path = ''
as $$
  select task.status = 'done'::public.task_status;
$$;

revoke execute on function public.is_done(public.tasks) from public, anon;
grant execute on function public.is_done(public.tasks) to authenticated;
