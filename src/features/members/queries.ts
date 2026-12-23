import "server-only";

import { cache } from "react";

import { getCurrentOrg } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Members of the current organization with their names, sorted by name. The API returns at most 1000 rows
 * (`max_rows` in supabase/config.jsonc); beyond that, this needs a search field instead.
 */
export const listMembers = cache(async () => {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data: members, error } = await supabase
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", org.id);
  if (error) throw new Error("Could not load members.", { cause: error });

  // A second query: members and profiles both point to auth.users, not to each other,
  // so the API cannot join them.
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", members.map((member) => member.user_id));
  if (profilesError) throw new Error("Could not load members.", { cause: profilesError });

  return profiles
    .map((profile) => ({ id: profile.id, name: profile.full_name || "Unnamed member" }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
});
