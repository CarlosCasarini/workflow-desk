import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { listActivity } from "@/features/activity/queries";
import { TaskStatusChart } from "@/features/dashboard/components/task-status-chart";
import { WeekAgenda } from "@/features/dashboard/components/week-agenda";
import {
  getDashboardCounts,
  getOldestOverdueDate,
  listMyOpenTasks,
  listUpcomingDeadlines,
} from "@/features/dashboard/queries";
import { TASK_STATUS_LABELS } from "@/features/tasks/schema";
import { getCurrentOrg } from "@/lib/auth";
import {
  daysUntil,
  formatDate,
  formatDateTime,
  formatLongDate,
  formatRelative,
  formatShortDate,
  todayUtc,
} from "@/lib/dates";

export const metadata: Metadata = { title: "Dashboard" };

const STATUS_COLORS = {
  todo: "var(--chart-1)",
  in_progress: "var(--chart-2)",
  done: "var(--chart-3)",
} as const;

const ACTIVITY_LIMIT = 4;

export default async function DashboardPage() {
  const [org, counts, oldestOverdue, deadlines, myTasks, activity] = await Promise.all([
    getCurrentOrg(),
    getDashboardCounts(),
    getOldestOverdueDate(),
    listUpcomingDeadlines(),
    listMyOpenTasks(),
    listActivity(),
  ]);

  const totalTasks = counts.taskCounts.reduce((sum, { count }) => sum + count, 0);
  const inProgress = counts.taskCounts.find(({ status }) => status === "in_progress")?.count ?? 0;

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <div className="flex flex-wrap gap-x-2 text-muted-foreground">
            <h1 className="font-sans font-medium tracking-normal text-foreground">Dashboard</h1>
            <span className="max-sm:hidden">{org.name}</span>
            <span aria-hidden="true" className="max-sm:hidden">
              ·
            </span>
            <time dateTime={todayUtc()}>{formatLongDate(todayUtc())}</time>
          </div>
          <p className="font-heading text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
            {summary(counts.hasClients, counts.overdueTasks, deadlines.total)}
          </p>
        </div>
        {/* A task needs a project, and a project needs a client. */}
        <Link
          href={counts.hasClients ? "/tasks/new" : "/clients/new"}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          {counts.hasClients ? "New task" : "New client"}
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 border-t-2 border-b border-t-foreground lg:grid-cols-4">
        <Kpi
          label="Active clients"
          value={counts.activeClients}
          note={counts.leadClients > 0 && plural(counts.leadClients, "lead")}
          href="/clients?status=active"
        />
        <Kpi
          label="Open projects"
          value={counts.openProjects}
          note={[
            counts.projectsOnHold > 0 && `${counts.projectsOnHold} on hold`,
            counts.plannedProjects > 0 && `${counts.plannedProjects} planned`,
          ]
            .filter(Boolean)
            .join(", ")}
          href="/projects?status=open"
        />
        <Kpi
          label="Open tasks"
          value={counts.openTasks}
          note={inProgress > 0 && `${inProgress} in progress`}
          href="/tasks?status=open"
        />
        <Kpi
          label="Overdue tasks"
          value={counts.overdueTasks}
          note={oldestOverdue && `Oldest is ${lateBy(oldestOverdue)}`}
          href="/tasks?overdue=1"
          alert={counts.overdueTasks > 0}
        />
      </dl>

      <Section title="Next 7 days" note={shownOf(deadlines)}>
        {deadlines.items.length === 0 ? (
          <p className="text-muted-foreground">Nothing is due in the next 7 days.</p>
        ) : (
          <WeekAgenda items={deadlines.items} />
        )}
      </Section>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Section
          title="My open tasks"
          note={shownOf(myTasks)}
          action={
            <Link href="/tasks?assignee=me&status=open" className={viewAllClass}>
              View all
            </Link>
          }
        >
          {myTasks.items.length === 0 ? (
            <p className="text-muted-foreground">You have no open tasks.</p>
          ) : (
            <ul className="divide-y border-t">
              {myTasks.items.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/tasks/${task.id}`} className="block truncate font-semibold hover:underline">
                      {task.title}
                    </Link>
                    <p className="truncate text-sm text-muted-foreground">{task.projects.name}</p>
                  </div>
                  {task.due_date && <DueLabel date={task.due_date} />}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="grid gap-8">
          <Section title="Tasks by status">
            {totalTasks === 0 ? (
              <p className="text-muted-foreground">No tasks to show.</p>
            ) : (
              <TaskStatusChart
                data={counts.taskCounts.map(({ status, count }) => ({
                  label: TASK_STATUS_LABELS[status],
                  count,
                  color: STATUS_COLORS[status],
                }))}
              />
            )}
          </Section>

          <Section
            title="Recent activity"
            action={
              <Link href="/activity" aria-label="View all activity" className={viewAllClass}>
                View all
              </Link>
            }
          >
            {activity.rows.length === 0 ? (
              <p className="text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="divide-y border-t">
                {activity.rows.slice(0, ACTIVITY_LIMIT).map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-primary"
                    >
                      {row.actor[0].toUpperCase()}
                    </span>
                    <p className="min-w-0 flex-1 break-words">
                      <span className="font-semibold">{row.actor}</span> {row.verb} {row.label}
                    </p>
                    <time
                      dateTime={row.createdAt}
                      title={formatDateTime(row.createdAt)}
                      className="shrink-0 text-muted-foreground"
                    >
                      {formatRelative(row.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

const viewAllClass = "text-sm font-medium text-primary underline underline-offset-4";

function plural(count: number, noun: string) {
  return `${count.toLocaleString("en-US")} ${noun}${count === 1 ? "" : "s"}`;
}

/** The headline: what needs attention first. */
function summary(hasClients: boolean, overdue: number, upcoming: number) {
  if (!hasClients) return "Add your first client to get started";
  const late = `${plural(overdue, "task")} ${overdue === 1 ? "is" : "are"} late`;
  const next = `${plural(upcoming, "deadline")} ${upcoming === 1 ? "is" : "are"} coming up`;
  if (overdue > 0 && upcoming > 0) return `${late} and ${next}`;
  if (overdue > 0) return late;
  if (upcoming > 0) return `Nothing is late, and ${next}`;
  return "Nothing is late or due this week";
}

function lateBy(date: string) {
  return `${plural(-daysUntil(date), "day")} late`;
}

function shownOf({ items, total }: { items: unknown[]; total: number }) {
  return total > items.length ? `First ${items.length} of ${total}` : undefined;
}

type KpiProps = {
  label: string;
  value: number;
  note?: ReactNode;
  href: string;
  alert?: boolean;
};

/** The whole cell is the link: its ::after covers it. `contents` lets the note go below the number. */
function Kpi({ label, value, note, href, alert = false }: KpiProps) {
  return (
    <div className="relative flex flex-col rounded-md py-3.5 hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <dt className="contents">
        <Link href={href} className="font-medium outline-none after:absolute after:inset-0">
          {label}
        </Link>
        {note && <span className="order-last text-sm text-muted-foreground">{note}</span>}
      </dt>
      <dd
        className={cn(
          "font-heading text-5xl leading-tight font-semibold tracking-tight",
          alert && "text-destructive",
        )}
      >
        {value.toLocaleString("en-US")}
      </dd>
    </div>
  );
}

function DueLabel({ date }: { date: string }) {
  const isLate = date < todayUtc();
  return (
    <time
      dateTime={date}
      title={formatDate(date)}
      className={cn(
        "shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold",
        isLate ? "bg-destructive/10 text-destructive" : "bg-secondary",
      )}
    >
      {isLate ? lateBy(date) : date === todayUtc() ? "Today" : formatShortDate(date)}
    </time>
  );
}

type SectionProps = { title: string; note?: string; action?: ReactNode; children: ReactNode };

function Section({ title, note, action, children }: SectionProps) {
  return (
    <section className="grid min-w-0 content-start gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {title}
          {note && (
            <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">{note}</span>
          )}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
