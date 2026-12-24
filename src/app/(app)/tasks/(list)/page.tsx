import { cn } from "cn";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { NativeSelect } from "@/components/form/field";
import { Pagination } from "@/components/pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listMembers } from "@/features/members/queries";
import { listProjectOptions } from "@/features/projects/queries";
import { TaskTable } from "@/features/tasks/components/task-table";
import { listTasks } from "@/features/tasks/queries";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  taskPrioritySchema,
  taskStatusFilterSchema,
} from "@/features/tasks/schema";
import { requireUser } from "@/lib/auth";
import { parsePage } from "@/lib/pagination";
import { textParam } from "@/lib/search-params";
import { idSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Tasks" };

const QUICK_VIEWS = [
  { label: "All tasks", query: "" },
  { label: "My tasks", query: "assignee=me" },
  { label: "Overdue", query: "overdue=1" },
];

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const params = await searchParams;
  const q = textParam(params.q);
  // Unknown values in the URL are ignored.
  const projectId = idSchema.safeParse(params.project).data;
  const status = taskStatusFilterSchema.safeParse(params.status).data;
  const priority = taskPrioritySchema.safeParse(params.priority).data;
  const overdue = params.overdue === "1";
  const assignee =
    params.assignee === "me" || params.assignee === "none"
      ? params.assignee
      : idSchema.safeParse(params.assignee).data;
  const assigneeId = assignee === "me" ? user.id : assignee === "none" ? null : assignee;

  const filters = {
    q,
    project: projectId,
    status,
    priority,
    assignee,
    overdue: overdue ? "1" : undefined,
  };
  const hasFilters = Object.values(filters).some(Boolean);
  // A quick view is active only when its filter is the only one applied.
  const activeQuery = Object.entries(filters)
    .flatMap(([key, value]) => (value ? [`${key}=${value}`] : []))
    .join("&");

  const [{ rows: tasks, total, page }, projects, members] = await Promise.all([
    listTasks({
      q,
      projectId,
      status,
      priority,
      assigneeId,
      overdue,
      page: parsePage(params.page),
    }),
    listProjectOptions(),
    listMembers(),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <Link href="/tasks/new" className={cn(buttonVariants())}>
          New task
        </Link>
      </div>

      <nav aria-label="Quick views" className="flex flex-wrap gap-2">
        {QUICK_VIEWS.map(({ label, query }) => (
          <Link
            key={label}
            href={query ? `/tasks?${query}` : "/tasks"}
            aria-current={query === activeQuery ? "page" : undefined}
            className={cn(
              buttonVariants({
                variant: query === activeQuery ? "default" : "secondary",
                size: "sm",
              }),
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* The key resets the inputs when the filters in the URL change. */}
      <Form
        key={JSON.stringify(filters)}
        action="/tasks"
        role="search"
        className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap"
      >
        <Input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by title"
          aria-label="Search tasks"
          className="max-sm:col-span-2 sm:max-w-xs"
        />
        <NativeSelect
          name="project"
          defaultValue={projectId ?? ""}
          aria-label="Filter by project"
          className="sm:w-auto sm:max-w-48"
        >
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="status"
          defaultValue={status ?? ""}
          aria-label="Filter by status"
          className="sm:w-auto"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          {TASK_STATUSES.map((option) => (
            <option key={option} value={option}>
              {TASK_STATUS_LABELS[option]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="priority"
          defaultValue={priority ?? ""}
          aria-label="Filter by priority"
          className="sm:w-auto"
        >
          <option value="">All priorities</option>
          {TASK_PRIORITIES.map((option) => (
            <option key={option} value={option}>
              {TASK_PRIORITY_LABELS[option]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="assignee"
          defaultValue={assignee ?? ""}
          aria-label="Filter by assignee"
          className="sm:w-auto sm:max-w-48"
        >
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </NativeSelect>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="overdue" value="1" defaultChecked={overdue} />
          Overdue only
        </label>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {hasFilters && (
          <Link href="/tasks" className={cn(buttonVariants({ variant: "ghost" }))}>
            Clear
          </Link>
        )}
      </Form>

      {tasks.length === 0 ? (
        <p className="text-muted-foreground">
          {hasFilters ? "No tasks match your filters." : "No tasks yet."}
        </p>
      ) : (
        <>
          <TaskTable tasks={tasks} />
          <Pagination page={page} total={total} pathname="/tasks" params={filters} />
        </>
      )}
    </div>
  );
}
