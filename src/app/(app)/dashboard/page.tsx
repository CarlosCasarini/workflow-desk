import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { DueDate } from "@/components/due-date";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { TaskStatusChart } from "@/features/dashboard/components/task-status-chart";
import {
  getDashboardCounts,
  listMyOpenTasks,
  listUpcomingDeadlines,
} from "@/features/dashboard/queries";
import { TASK_STATUS_LABELS } from "@/features/tasks/schema";
import { getCurrentOrg } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [org, counts, deadlines, myTasks] = await Promise.all([
    getCurrentOrg(),
    getDashboardCounts(),
    listUpcomingDeadlines(),
    listMyOpenTasks(),
  ]);

  const totalTasks = counts.taskCounts.reduce((sum, { count }) => sum + count, 0);

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground">{org.name}</p>
      </div>

      {!counts.hasClients && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <p>Add a client, then create projects and tasks for it. The numbers show up here.</p>
            <Link href="/clients/new" className={cn(buttonVariants())}>
              New client
            </Link>
          </CardContent>
        </Card>
      )}

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Active clients" value={counts.activeClients} href="/clients?status=active" />
        <Kpi label="Open projects" value={counts.openProjects} href="/projects?status=open" />
        <Kpi label="Open tasks" value={counts.openTasks} href="/tasks?status=open" />
        <Kpi label="Overdue tasks" value={counts.overdueTasks} href="/tasks?overdue=1" />
      </dl>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid gap-4">
          <Section title="Tasks by status">
            {totalTasks === 0 ? (
              <p className="text-muted-foreground">No tasks to show.</p>
            ) : (
              <TaskStatusChart
                data={counts.taskCounts.map(({ status, count }) => ({
                  label: TASK_STATUS_LABELS[status],
                  count,
                }))}
              />
            )}
          </Section>

          <Section
            title="My open tasks"
            note={shownOf(myTasks)}
            action={
              <Link href="/tasks?assignee=me&status=open" className="text-sm underline underline-offset-4">
                View all
              </Link>
            }
          >
            {myTasks.items.length === 0 ? (
              <p className="text-muted-foreground">You have no open tasks.</p>
            ) : (
              <ul className="divide-y">
                {myTasks.items.map((task) => (
                  <Row
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    label={task.title}
                    detail={task.projects.name}
                    date={task.due_date}
                  />
                ))}
              </ul>
            )}
          </Section>
        </div>

        <Section title="Upcoming deadlines" note={shownOf(deadlines)}>
          {deadlines.items.length === 0 ? (
            <p className="text-muted-foreground">Nothing is due in the next 7 days.</p>
          ) : (
            <ul className="divide-y">
              {deadlines.items.map((item) => (
                <Row
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  detail={item.kind}
                  date={item.due_date}
                />
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function shownOf({ items, total }: { items: unknown[]; total: number }) {
  return total > items.length ? `First ${items.length} of ${total}` : undefined;
}

/** The whole card is the link: its ::after covers the card. */
function Kpi({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Card className="relative hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <CardContent className="grid gap-1">
        <dt className="text-muted-foreground">
          <Link href={href} className="outline-none after:absolute after:inset-0">
            {label}
          </Link>
        </dt>
        <dd className="text-3xl font-semibold">{value.toLocaleString("en-US")}</dd>
      </CardContent>
    </Card>
  );
}

type SectionProps = { title: string; note?: string; action?: ReactNode; children: ReactNode };

function Section({ title, note, action, children }: SectionProps) {
  return (
    <Card>
      <CardHeader className="flex items-baseline justify-between gap-4">
        <h2 className="text-base font-medium">
          {title}
          {note && <span className="ml-2 text-sm font-normal text-muted-foreground">{note}</span>}
        </h2>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

type RowProps = { href: string; label: string; detail: string; date: string | null };

function Row({ href, label, detail, date }: RowProps) {
  return (
    <li className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <Link href={href} className="block truncate font-medium hover:underline">
          {label}
        </Link>
        <p className="truncate text-muted-foreground">{detail}</p>
      </div>
      <span className="shrink-0">
        <DueDate date={date} isOpen />
      </span>
    </li>
  );
}
