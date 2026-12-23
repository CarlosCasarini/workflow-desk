import "server-only";

import { getCurrentOrg } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { clientIdSchema, type ClientStatus } from "./schema";

type ClientFilters = { q?: string; status?: ClientStatus };

/**
 * Turns user input into a quoted "contains" pattern for PostgREST's or() filter.
 * 1. `%`, `_` and `\` are LIKE wildcards/escapes: escape them to match literally.
 * 2. PostgREST reads `*` as `%` and has no escape for it: use `_` (any one character).
 * 3. Double quotes keep `,` and parentheses from being read as filter syntax;
 *    inside them, `\` and `"` must be escaped.
 */
function containsPattern(input: string) {
  const like = input.replace(/[\\%_]/g, "\\$&").replaceAll("*", "_");
  return `"%${like.replace(/[\\"]/g, "\\$&")}%"`;
}

export async function listClients({ q, status }: ClientFilters = {}) {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  let query = supabase
    .from("clients")
    .select("id, name, company, email, status, updated_at")
    .eq("organization_id", org.id);

  if (status) query = query.eq("status", status);
  if (q) {
    const pattern = containsPattern(q);
    query = query.or(
      `name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern}`,
    );
  }

  const { data, error } = await query.order("name");
  if (error) throw new Error("Could not load clients.", { cause: error });
  return data;
}

/** Returns null when the client does not exist or belongs to another organization. */
export async function getClientById(id: string) {
  if (!clientIdSchema.safeParse(id).success) return null;

  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("clients")
    .select("id, name, email, phone, company, status, notes")
    .eq("organization_id", org.id)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load the client.", { cause: error });
  return data;
}
