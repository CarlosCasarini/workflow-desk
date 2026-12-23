import "server-only";

import { getCurrentOrg } from "@/lib/auth";
import { todayUtc } from "@/lib/dates";
import { fetchPage } from "@/lib/pagination";
import { containsPattern } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";

import { onlyOpenTasks } from "./open-tasks";
import type { TaskPriority, TaskStatusFilter } from "./schema";

type TaskFilters = {
  q?: string;
  projectId?: string;
  status?: TaskStatusFilter;
  priority?: TaskPriority;
  /** A user id, or null for unassigned tasks. */
  assigneeId?: string | null;
  overdue?: boolean;
  page?: number;
};

/**
 * One page of tasks: unfinished ones first, then by due date (tasks without a date last)
 * and title.
 */
export async function listTasks({
  q,
  projectId,
  status,
  priority,
  assigneeId,
  overdue,
  page = 1,
}: TaskFilters = {}) {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  return fetchPage(page, (from, to) => {
    let query = supabase
      .from("tasks")
      .select(
        "id, title, status, priority, due_date, assignee_id, projects!inner ( id, name, status )",
        { count: "exact" },
      )
      .eq("organization_id", org.id);

    if (projectId) query = query.eq("project_id", projectId);
    if (status === "open") query = onlyOpenTasks(query);
    else if (status) query = query.eq("status", status);
    if (priority) query = query.eq("priority", priority);
    if (assigneeId === null) query = query.is("assignee_id", null);
    if (assigneeId) query = query.eq("assignee_id", assigneeId);
    if (overdue) query = onlyOpenTasks(query).lt("due_date", todayUtc());
    if (q) query = query.ilike("title", containsPattern(q));

    return query
      .order("is_done") // computed in the database: false sorts before true
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("title")
      .order("id")
      .range(from, to);
  });
}

export type TaskListItem = Awaited<ReturnType<typeof listTasks>>["rows"][number];

/** Returns null when the task does not exist or belongs to another organization. */
export async function getTaskById(id: string) {
  if (!idSchema.safeParse(id).success) return null;

  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, project_id, description, status, priority, assignee_id, due_date")
    .eq("organization_id", org.id)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load the task.", { cause: error });
  return data;
}
