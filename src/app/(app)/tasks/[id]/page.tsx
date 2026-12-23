import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/delete-button";
import { listMembers } from "@/features/members/queries";
import { listProjectOptions } from "@/features/projects/queries";
import { deleteTaskAction, updateTaskAction } from "@/features/tasks/actions";
import { TaskForm } from "@/features/tasks/components/task-form";
import { getTaskById } from "@/features/tasks/queries";

export const metadata: Metadata = { title: "Edit task" };

export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  const task = await getTaskById(id);
  if (!task) notFound();

  const [projects, members] = await Promise.all([listProjectOptions(), listMembers()]);

  return (
    <div className="grid gap-6">
      <div className="flex max-w-xl items-center justify-between gap-4">
        <h1 className="truncate text-2xl font-semibold">{task.title}</h1>
        <DeleteButton
          entity="task"
          description={`${task.title} will be permanently deleted. This cannot be undone.`}
          action={deleteTaskAction.bind(null, task.id)}
        />
      </div>
      <TaskForm
        action={updateTaskAction.bind(null, task.id)}
        projects={projects}
        members={members}
        initialValues={{
          title: task.title,
          project_id: task.project_id,
          description: task.description ?? "",
          status: task.status,
          priority: task.priority,
          assignee_id: task.assignee_id ?? "",
          due_date: task.due_date ?? "",
        }}
        submitLabel="Save changes"
      />
    </div>
  );
}
