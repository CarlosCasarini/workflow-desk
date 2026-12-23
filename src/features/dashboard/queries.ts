import "server-only";

import { CLOSED_PROJECT_STATUSES } from "@/features/projects/schema";
import { TASK_STATUSES } from "@/features/tasks/schema";
import { getCurrentOrg, requireUser } from "@/lib/auth";
import { daysFromTodayUtc, todayUtc } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

const LIST_LIMIT = 8;
const CLOSED_PROJECTS = `(${CLOSED_PROJECT_STATUSES.join(",")})`;

type CountResult = { count: number | null; error: { message: string } | null };

function countOf({ count, error }: CountResult) {
  if (error || count === null) throw new Error("Could not load the dashboard.", { cause: error });
  return count;
}

/** Numbers come from count queries, never from the length of a (limited) list. */
export async function getDashboardCounts() {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const countRows = (table: "clients" | "projects" | "tasks") =>
    supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("organization_id", org.id);

  const [activeClients, openProjects, overdueTasks, ...tasksByStatus] = await Promise.all([
    countRows("clients").eq("status", "active"),
    countRows("projects").not("status", "in", CLOSED_PROJECTS),
    countRows("tasks").lt("due_date", todayUtc()).neq("status", "done"),
    ...TASK_STATUSES.map((status) => countRows("tasks").eq("status", status)),
  ]);

  const taskCounts = TASK_STATUSES.map((status, index) => ({
    status,
    count: countOf(tasksByStatus[index]),
  }));

  return {
    activeClients: countOf(activeClients),
    openProjects: countOf(openProjects),
    openTasks: taskCounts
      .filter(({ status }) => status !== "done")
      .reduce((sum, { count }) => sum + count, 0),
    overdueTasks: countOf(overdueTasks),
    taskCounts,
  };
}

/** Open tasks and projects due from today to 7 days from now, the earliest first. */
export async function listUpcomingDeadlines() {
  const org = await getCurrentOrg();
  const supabase = await createClient();
  const from = todayUtc();
  const to = daysFromTodayUtc(7);

  const [tasks, projects] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_date", { count: "exact" })
      .eq("organization_id", org.id)
      .neq("status", "done")
      .gte("due_date", from)
      .lte("due_date", to)
      .order("due_date")
      .order("id")
      .limit(LIST_LIMIT),
    supabase
      .from("projects")
      .select("id, name, due_date", { count: "exact" })
      .eq("organization_id", org.id)
      .not("status", "in", CLOSED_PROJECTS)
      .gte("due_date", from)
      .lte("due_date", to)
      .order("due_date")
      .order("id")
      .limit(LIST_LIMIT),
  ]);

  const error = tasks.error ?? projects.error;
  if (error) throw new Error("Could not load deadlines.", { cause: error });

  const items = [
    ...(projects.data ?? []).map(({ id, name, due_date }) => ({
      id,
      label: name,
      due_date,
      kind: "Project",
      href: `/projects/${id}`,
    })),
    ...(tasks.data ?? []).map(({ id, title, due_date }) => ({
      id,
      label: title,
      due_date,
      kind: "Task",
      href: `/tasks/${id}`,
    })),
  ].sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));

  return {
    items: items.slice(0, LIST_LIMIT),
    total: (tasks.count ?? 0) + (projects.count ?? 0),
  };
}

/** Open tasks assigned to the signed-in user: the earliest due date first, no date last. */
export async function listMyOpenTasks() {
  const user = await requireUser();
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, count, error } = await supabase
    .from("tasks")
    .select("id, title, due_date, projects ( name )", { count: "exact" })
    .eq("organization_id", org.id)
    .eq("assignee_id", user.id)
    .neq("status", "done")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("id")
    .limit(LIST_LIMIT);

  if (error) throw new Error("Could not load your tasks.", { cause: error });
  return { items: data, total: count ?? 0 };
}
