import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { listMembers } from "@/features/members/queries";
import { listProjectOptions } from "@/features/projects/queries";
import { createTaskAction } from "@/features/tasks/actions";
import { TaskForm } from "@/features/tasks/components/task-form";
import { textParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "New task" };

export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  const { projectId } = await searchParams;
  const [projects, members] = await Promise.all([listProjectOptions(), listMembers()]);
  // Preselects only a project of this organization.
  const preselected = projects.find((project) => project.id === textParam(projectId));

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">New task</h1>
      {projects.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted-foreground">Every task belongs to a project. Add one first.</p>
          <Link href="/projects/new" className={cn(buttonVariants())}>
            New project
          </Link>
        </div>
      ) : (
        <TaskForm
          action={createTaskAction.bind(null, Boolean(preselected))}
          projects={projects}
          members={members}
          initialValues={preselected && { project_id: preselected.id }}
          submitLabel="Create task"
        />
      )}
    </div>
  );
}
