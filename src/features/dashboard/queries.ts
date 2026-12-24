import "server-only";

import { listMembers } from "@/features/members/queries";
import { CLOSED_PROJECTS_FILTER } from "@/features/projects/schema";
import { onlyOpenTasks } from "@/features/tasks/open-tasks";
import { TASK_STATUSES } from "@/features/tasks/schema";
import { getCurrentOrg, requireUser } from "@/lib/auth";
import { daysFromTodayUtc, todayUtc } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

const LIST_LIMIT = 8;
/** Enough for a busy week; the page says so when there are more. */
const WEEK_LIMIT = 50;

type CountResult = { count: number | null; error: { message: string } | null };

function countOf({ count, error }: CountResult) {
  if (error || count === null) throw new Error("Could not load the dashboard.", { cause: error });
  return count;
}

/** Numbers come from count queries, never from the length of a (limited) list. */
export async function getDashboardCounts() {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const countRows = (table: "clients" | "projects") =>
    supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("organization_id", org.id);

  const countTasks = () =>
    supabase
      .from("tasks")
      .select("id, projects!inner ( status )", { count: "exact", head: true })
      .eq("organization_id", org.id);

  const [
    allClients,
    activeClients,
    leadClients,
    openProjects,
    projectsOnHold,
    plannedProjects,
    overdueTasks,
    ...tasksByStatus
  ] = await Promise.all([
    countRows("clients"),
    countRows("clients").eq("status", "active"),
    countRows("clients").eq("status", "lead"),
    countRows("projects").not("status", "in", CLOSED_PROJECTS_FILTER),
    countRows("projects").eq("status", "on_hold"),
    countRows("projects").eq("status", "planned"),
    onlyOpenTasks(countTasks()).lt("due_date", todayUtc()),
    // Unfinished tasks of closed projects are left out, so the chart adds up to "Open tasks".
    ...TASK_STATUSES.map((status) =>
      status === "done"
        ? countTasks().eq("status", status)
        : onlyOpenTasks(countTasks()).eq("status", status),
    ),
  ]);

  const taskCounts = TASK_STATUSES.map((status, index) => ({
    status,
    count: countOf(tasksByStatus[index]),
  }));

  return {
    hasClients: countOf(allClients) > 0,
    activeClients: countOf(activeClients),
    leadClients: countOf(leadClients),
    openProjects: countOf(openProjects),
    projectsOnHold: countOf(projectsOnHold),
    plannedProjects: countOf(plannedProjects),
    openTasks: taskCounts
      .filter(({ status }) => status !== "done")
      .reduce((sum, { count }) => sum + count, 0),
    overdueTasks: countOf(overdueTasks),
    taskCounts,
  };
}

/** The due date of the task that is late for the longest time, or null when none is late. */
export async function getOldestOverdueDate() {
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, error } = await onlyOpenTasks(
    supabase
      .from("tasks")
      .select("due_date, projects!inner ( status )")
      .eq("organization_id", org.id),
  )
    .lt("due_date", todayUtc())
    .order("due_date")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Could not load overdue tasks.", { cause: error });
  return data?.due_date ?? null;
}

/** Open tasks and projects due from today to 7 days from now, the earliest first. */
export async function listUpcomingDeadlines() {
  const user = await requireUser();
  const org = await getCurrentOrg();
  const supabase = await createClient();
  const from = todayUtc();
  const to = daysFromTodayUtc(7);

  const [tasks, projects, members] = await Promise.all([
    onlyOpenTasks(
      supabase
        .from("tasks")
        .select("id, title, due_date, assignee_id, projects!inner ( status )", { count: "exact" })
        .eq("organization_id", org.id),
    )
      .gte("due_date", from)
      .lte("due_date", to)
      .order("due_date")
      .order("id")
      .limit(WEEK_LIMIT),
    supabase
      .from("projects")
      .select("id, name, due_date", { count: "exact" })
      .eq("organization_id", org.id)
      .not("status", "in", CLOSED_PROJECTS_FILTER)
      .gte("due_date", from)
      .lte("due_date", to)
      .order("due_date")
      .order("id")
      .limit(WEEK_LIMIT),
    listMembers(),
  ]);

  const error = tasks.error ?? projects.error;
  if (error) throw new Error("Could not load deadlines.", { cause: error });

  const memberNames = new Map(members.map(({ id, name }) => [id, name]));

  const items = [
    ...(projects.data ?? []).map(({ id, name, due_date }) => ({
      id,
      label: name,
      due_date,
      isProject: true,
      detail: "Project due",
      href: `/projects/${id}`,
    })),
    ...(tasks.data ?? []).map(({ id, title, due_date, assignee_id }) => ({
      id,
      label: title,
      due_date,
      isProject: false,
      detail:
        assignee_id === user.id
          ? "You"
          : ((assignee_id && memberNames.get(assignee_id)) ?? "Unassigned"),
      href: `/tasks/${id}`,
    })),
  ].sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));

  return {
    items: items.slice(0, WEEK_LIMIT),
    total: (tasks.count ?? 0) + (projects.count ?? 0),
  };
}

/** Open tasks assigned to the signed-in user: the earliest due date first, no date last. */
export async function listMyOpenTasks() {
  const user = await requireUser();
  const org = await getCurrentOrg();
  const supabase = await createClient();

  const { data, count, error } = await onlyOpenTasks(
    supabase
      .from("tasks")
      .select("id, title, due_date, projects!inner ( name, status )", { count: "exact" })
      .eq("organization_id", org.id)
      .eq("assignee_id", user.id),
  )
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("id")
    .limit(LIST_LIMIT);

  if (error) throw new Error("Could not load your tasks.", { cause: error });
  return { items: data, total: count ?? 0 };
}
