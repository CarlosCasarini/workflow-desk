import "server-only";

import { getCurrentOrg } from "@/lib/auth";
import { fetchPage } from "@/lib/pagination";
import { containsPattern } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";

import { CLOSED_PROJECTS_FILTER, type ProjectStatusFilter } from "./schema";

type ProjectFilters = {
  q?: string;
  clientId?: string;
  status?: ProjectStatusFilter;
  page?: number;
};

/** One page of projects, with the client name. */
export async function listProjects({ q, clientId, status, page = 1 }: ProjectFilters = {}) {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  return fetchPage(page, (from, to) => {
    let query = supabase
      .from("projects")
      .select("id, name, status, due_date, budget, clients ( name )", { count: "exact" })
      .eq("organization_id", org.id);

    if (clientId) query = query.eq("client_id", clientId);
    if (status === "open") query = query.not("status", "in", CLOSED_PROJECTS_FILTER);
    else if (status) query = query.eq("status", status);
    if (q) query = query.ilike("name", containsPattern(q));

    return query.order("name").order("id").range(from, to);
  });
}

export type ProjectListItem = Awaited<ReturnType<typeof listProjects>>["rows"][number];

/**
 * Every project of the organization as "Project · Client", for select fields. The API returns at most 1000 rows
 * (`max_rows` in supabase/config.jsonc); beyond that, this needs a search field instead.
 */
export async function listProjectOptions() {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("id, name, clients ( name )")
    .eq("organization_id", org.id)
    .order("name")
    .order("id");

  if (error) throw new Error("Could not load projects.", { cause: error });
  return data.map((project) => ({
    id: project.id,
    label: `${project.name} · ${project.clients.name}`,
  }));
}

/** Returns null when the project does not exist or belongs to another organization. */
export async function getProjectById(id: string) {
  if (!idSchema.safeParse(id).success) return null;

  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("id, name, client_id, description, status, start_date, due_date, budget")
    .eq("organization_id", org.id)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load the project.", { cause: error });
  return data;
}
