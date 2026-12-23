import "server-only";

import { getCurrentOrg } from "@/lib/auth";
import { fetchPage } from "@/lib/pagination";
import { containsPattern, quoteOrValue } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";

import type { ClientStatus } from "./schema";

type ClientFilters = { q?: string; status?: ClientStatus; page?: number };

/** One page of clients. `page` in the result is the page actually returned. */
export async function listClients({ q, status, page = 1 }: ClientFilters = {}) {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  return fetchPage(page, (from, to) => {
    let query = supabase
      .from("clients")
      .select("id, name, company, email, status, updated_at", { count: "exact" })
      .eq("organization_id", org.id);

    if (status) query = query.eq("status", status);
    if (q) {
      const pattern = quoteOrValue(containsPattern(q));
      query = query.or(
        `name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern}`,
      );
    }

    // Names can repeat: `id` keeps the order stable between pages.
    return query.order("name").order("id").range(from, to);
  });
}

/**
 * Every client of the organization, for select fields. The API returns at most 1000 rows
 * (`max_rows` in supabase/config.jsonc); beyond that, this needs a search field instead.
 */
export async function listClientOptions() {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("clients")
    .select("id, name")
    .eq("organization_id", org.id)
    .order("name")
    .order("id");

  if (error) throw new Error("Could not load clients.", { cause: error });
  return data;
}

/** Returns null when the client does not exist or belongs to another organization. */
export async function getClientById(id: string) {
  if (!idSchema.safeParse(id).success) return null;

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
