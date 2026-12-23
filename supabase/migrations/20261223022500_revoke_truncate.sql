-- =============================================================================
-- Remove the TRUNCATE privilege from logged-in users
-- TRUNCATE empties a whole table and is not filtered by RLS. Supabase grants it
-- by default, but the app never uses it.
-- =============================================================================

-- Tables that already exist.
revoke truncate on all tables in schema public from anon, authenticated;

-- Tables created by future migrations.
alter default privileges in schema public
  revoke truncate on tables from anon, authenticated;
