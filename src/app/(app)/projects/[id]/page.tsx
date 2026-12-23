import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/delete-button";
import { buttonVariants } from "@/components/ui/button";
import { listClientOptions } from "@/features/clients/queries";
import { deleteProjectAction, updateProjectAction } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/components/project-form";
import { getProjectById } from "@/features/projects/queries";
import { TaskTable } from "@/features/tasks/components/task-table";
import { listTasks } from "@/features/tasks/queries";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();

  const [clients, { rows: tasks, total }] = await Promise.all([
    listClientOptions(),
    listTasks({ projectId: project.id }),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex max-w-xl items-center justify-between gap-4">
        <h1 className="truncate text-2xl font-semibold">{project.name}</h1>
        <DeleteButton
          entity="project"
          description={`${project.name} and all of its tasks will be permanently deleted. This cannot be undone.`}
          action={deleteProjectAction.bind(null, project.id)}
        />
      </div>
      <ProjectForm
        action={updateProjectAction.bind(null, project.id)}
        clients={clients}
        initialValues={{
          name: project.name,
          client_id: project.client_id,
          description: project.description ?? "",
          status: project.status,
          start_date: project.start_date ?? "",
          due_date: project.due_date ?? "",
          budget: project.budget?.toString() ?? "",
        }}
        submitLabel="Save changes"
      />

      <section aria-labelledby="tasks-heading" className="grid gap-4 border-t pt-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="tasks-heading" className="text-lg font-semibold">
            Tasks
          </h2>
          <Link
            href={`/tasks/new?projectId=${project.id}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            New task
          </Link>
        </div>
        {tasks.length === 0 ? (
          <p className="text-muted-foreground">No tasks in this project yet.</p>
        ) : (
          <TaskTable tasks={tasks} showProject={false} />
        )}
        {total > tasks.length && (
          <Link
            href={`/tasks?project=${project.id}`}
            className="text-sm underline underline-offset-4"
          >
            View all {total} tasks
          </Link>
        )}
      </section>
    </div>
  );
}
