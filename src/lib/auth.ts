import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string | null };
export type CurrentOrg = {
  id: string;
  name: string;
  role: "owner" | "member";
  isDemo: boolean;
};

/**
 * The signed-in user, verified with getClaims() (checks the token signature).
 * Never use getSession() on the server to decide access: it trusts the cookie as-is.
 * `cache` dedupes the call within a single request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;
  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * The organization the user works in. The MVP has one organization per user
 * (created at signup); the data model already supports more.
 */
export const getCurrentOrg = cache(async (): Promise<CurrentOrg> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("organization_members")
    .select("role, organizations ( id, name, is_demo )")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (error || !data?.organizations) {
    throw new Error("No organization found for the current user.");
  }

  return {
    id: data.organizations.id,
    name: data.organizations.name,
    role: data.role,
    isDemo: data.organizations.is_demo,
  };
});
