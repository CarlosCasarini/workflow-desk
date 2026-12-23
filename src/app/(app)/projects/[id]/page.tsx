import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/delete-button";
import { listClientOptions } from "@/features/clients/queries";
import { deleteProjectAction, updateProjectAction } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/components/project-form";
import { getProjectById } from "@/features/projects/queries";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();

  const clients = await listClientOptions();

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
    </div>
  );
}
