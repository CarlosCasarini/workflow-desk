-- =============================================================================
-- Restrict member management until invites exist.
--
-- The MVP has no invite flow. With the previous policies an owner could call the
-- API directly to add any user id to the organization, or to remove or demote its
-- only owner. No policy = no access, so memberships are now created only by the
-- signup trigger (private.handle_new_user, security definer).
--
-- "members: members read" stays: members can still see the member list.
-- =============================================================================
drop policy "members: owners insert" on public.organization_members;
drop policy "members: owners update" on public.organization_members;
drop policy "members: owners delete" on public.organization_members;
