import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/delete-button";
import { buttonVariants } from "@/components/ui/button";
import { deleteClientAction, updateClientAction } from "@/features/clients/actions";
import { ClientForm } from "@/features/clients/components/client-form";
import { getClientById } from "@/features/clients/queries";
import { ProjectTable } from "@/features/projects/components/project-table";
import { listProjects } from "@/features/projects/queries";

export const metadata: Metadata = { title: "Edit client" };

export default async function EditClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const client = await getClientById(id);
  if (!client) notFound();

  const { rows: projects, total } = await listProjects({ clientId: client.id });

  return (
    <div className="grid gap-6">
      <div className="flex max-w-xl items-center justify-between gap-4">
        <h1 className="truncate text-2xl font-semibold">{client.name}</h1>
        <DeleteButton
          entity="client"
          description={`${client.name} will be permanently deleted. This cannot be undone.`}
          action={deleteClientAction.bind(null, client.id)}
        />
      </div>
      <ClientForm
        action={updateClientAction.bind(null, client.id)}
        initialValues={{
          name: client.name,
          email: client.email ?? "",
          phone: client.phone ?? "",
          company: client.company ?? "",
          status: client.status,
          notes: client.notes ?? "",
        }}
        submitLabel="Save changes"
      />

      <section aria-labelledby="projects-heading" className="grid gap-4 border-t pt-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="projects-heading" className="text-lg font-semibold">
            Projects
          </h2>
          <Link
            href={`/projects/new?clientId=${client.id}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            New project
          </Link>
        </div>
        {projects.length === 0 ? (
          <p className="text-muted-foreground">No projects for this client yet.</p>
        ) : (
          <ProjectTable projects={projects} showClient={false} />
        )}
        {total > projects.length && (
          <Link
            href={`/projects?client=${client.id}`}
            className="text-sm underline underline-offset-4"
          >
            View all {total} projects
          </Link>
        )}
      </section>
    </div>
  );
}
