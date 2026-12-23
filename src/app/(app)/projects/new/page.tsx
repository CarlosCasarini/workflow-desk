import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { listClientOptions } from "@/features/clients/queries";
import { createProjectAction } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/components/project-form";
import { textParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: PageProps<"/projects/new">) {
  const { clientId } = await searchParams;
  const clients = await listClientOptions();
  // Preselects only a client of this organization.
  const preselected = clients.find((client) => client.id === textParam(clientId));

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">New project</h1>
      {clients.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted-foreground">Every project belongs to a client. Add one first.</p>
          <Link href="/clients/new" className={cn(buttonVariants())}>
            New client
          </Link>
        </div>
      ) : (
        <ProjectForm
          action={createProjectAction.bind(null, Boolean(preselected))}
          clients={clients}
          initialValues={preselected && { client_id: preselected.id }}
          submitLabel="Create project"
        />
      )}
    </div>
  );
}
