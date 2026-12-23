import "server-only";

import { listMembers } from "@/features/members/queries";
import { getCurrentOrg } from "@/lib/auth";
import { fetchPage } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";

import { type EntityType, entityTypeSchema } from "./schema";

const VERBS: Record<string, string> = { insert: "created", update: "updated", delete: "deleted" };

/** `changes` as an object; it is null or any JSON as far as the types know. */
function toRecord(changes: unknown): Record<string, unknown> {
  return changes && typeof changes === "object" && !Array.isArray(changes)
    ? (changes as Record<string, unknown>)
    : {};
}

/** The name stored in "insert" and "delete" entries. Older entries hold the whole row. */
function storedLabel(changes: unknown) {
  const { label, name, title } = toRecord(changes);
  const value = label ?? name ?? title;
  return typeof value === "string" ? value : null;
}

/** One page of the activity log, the newest entry first. */
export async function listActivity({ type, page = 1 }: { type?: EntityType; page?: number } = {}) {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const [log, members] = await Promise.all([
    fetchPage(page, (from, to) => {
      let query = supabase
        .from("activity_logs")
        .select("id, actor_id, entity_type, entity_id, action, changes, created_at", {
          count: "exact",
        })
        .eq("organization_id", org.id);
      if (type) query = query.eq("entity_type", type);
      return query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to);
    }),
    listMembers(),
  ]);

  // "update" entries hold only the changed fields, so names are looked up: the current name
  // of what still exists, and the name in the "delete" entry of what does not.
  const idsOf = (entity: EntityType) => [
    ...new Set(log.rows.filter((r) => r.entity_type === entity).map((r) => r.entity_id)),
  ];
  const [clients, projects, tasks, deletions] = await Promise.all([
    supabase
      .from("clients")
      .select("id, name")
      .eq("organization_id", org.id)
      .in("id", idsOf("clients")),
    supabase
      .from("projects")
      .select("id, name")
      .eq("organization_id", org.id)
      .in("id", idsOf("projects")),
    supabase
      .from("tasks")
      .select("id, name:title")
      .eq("organization_id", org.id)
      .in("id", idsOf("tasks")),
    supabase
      .from("activity_logs")
      .select("entity_id, changes")
      .eq("organization_id", org.id)
      .eq("action", "delete")
      .in("entity_id", [...new Set(log.rows.map((r) => r.entity_id))]),
  ]);
  const error = clients.error ?? projects.error ?? tasks.error ?? deletions.error;
  if (error) throw new Error("Could not load activity.", { cause: error });

  const currentNames = new Map(
    [...(clients.data ?? []), ...(projects.data ?? []), ...(tasks.data ?? [])].map((row) => [
      row.id,
      row.name,
    ]),
  );
  const deletedNames = new Map(
    (deletions.data ?? []).map((row) => [row.entity_id, storedLabel(row.changes)]),
  );
  const memberNames = new Map(members.map((member) => [member.id, member.name]));

  const rows = log.rows.map((row) => {
    const currentName = currentNames.get(row.entity_id);
    return {
      id: row.id,
      // No actor: a change made outside the app, or by an account that was deleted.
      actor: row.actor_id ? (memberNames.get(row.actor_id) ?? "Former member") : "System",
      verb: VERBS[row.action] ?? row.action,
      entityType: entityTypeSchema.safeParse(row.entity_type).data,
      label:
        currentName ??
        deletedNames.get(row.entity_id) ??
        storedLabel(row.changes) ??
        "(unknown)",
      href: currentName === undefined ? null : `/${row.entity_type}/${row.entity_id}`,
      changedFields:
        row.action === "update"
          ? Object.keys(toRecord(row.changes)).map((key) =>
              key.replace(/_id$/, "").replaceAll("_", " "),
            )
          : [],
      createdAt: row.created_at,
    };
  });

  return { ...log, rows };
}
