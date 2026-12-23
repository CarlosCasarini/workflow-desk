import {
  CLOSED_PROJECT_STATUSES,
  CLOSED_PROJECTS_FILTER,
  type ProjectStatus,
} from "@/features/projects/schema";

import type { TaskStatus } from "./schema";

/**
 * The one rule for "open" work, used by every count, list and "Overdue" badge: a task is open
 * while it is not done and its project is not completed or cancelled.
 */
export function isOpenTask(task: { status: TaskStatus; projects: { status: ProjectStatus } }) {
  return task.status !== "done" && !CLOSED_PROJECT_STATUSES.includes(task.projects.status);
}

type TaskFilters<Query> = {
  neq(column: "status", value: "done"): Query;
  not(column: "projects.status", operator: "in", value: string): Query;
};

/** The same rule for a query on `tasks`, which must select `projects!inner ( status )`. */
export function onlyOpenTasks<Query extends TaskFilters<Query>>(query: Query): Query {
  return query.neq("status", "done").not("projects.status", "in", CLOSED_PROJECTS_FILTER);
}
