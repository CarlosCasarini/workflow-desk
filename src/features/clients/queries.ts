import "server-only";

import { getCurrentOrg } from "@/lib/auth";
import { isPageOutOfRange, pageRange } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

import { clientIdSchema, type ClientStatus } from "./schema";

type ClientFilters = { q?: string; status?: ClientStatus; page?: number };

type ClientPage = {
  clients: Pick<
    Tables<"clients">,
    "id" | "name" | "company" | "email" | "status" | "updated_at"
  >[];
  total: number;
  page: number;
};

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

/** One page of clients. `page` in the result is the page actually returned. */
export async function listClients({
  q,
  status,
  page = 1,
}: ClientFilters = {}): Promise<ClientPage> {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  let query = supabase
    .from("clients")
    .select("id, name, company, email, status, updated_at", { count: "exact" })
    .eq("organization_id", org.id);

  if (status) query = query.eq("status", status);
  if (q) {
    const pattern = containsPattern(q);
    query = query.or(
      `name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern}`,
    );
  }

  // Names can repeat: `id` keeps the order stable between pages.
  const { data, count, error } = await query
    .order("name")
    .order("id")
    .range(...pageRange(page));

  // The page no longer exists (old link, or rows were deleted): show the first one.
  if (error && page > 1 && isPageOutOfRange(error)) return listClients({ q, status });
  if (error) throw new Error("Could not load clients.", { cause: error });
  return { clients: data, total: count ?? 0, page };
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
