import { cn } from "cn";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { NativeSelect } from "@/components/form/field";
import { Pagination } from "@/components/pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listClientOptions } from "@/features/clients/queries";
import { ProjectTable } from "@/features/projects/components/project-table";
import { listProjects } from "@/features/projects/queries";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  projectStatusFilterSchema,
} from "@/features/projects/schema";
import { parsePage } from "@/lib/pagination";
import { textParam } from "@/lib/search-params";
import { idSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const q = textParam(params.q);
  // Unknown values in the URL are ignored.
  const clientId = idSchema.safeParse(params.client).data;
  const status = projectStatusFilterSchema.safeParse(params.status).data;
  const hasFilters = Boolean(q || clientId || status);

  const [{ rows: projects, total, page }, clients] = await Promise.all([
    listProjects({ q, clientId, status, page: parsePage(params.page) }),
    listClientOptions(),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <Link href="/projects/new" className={cn(buttonVariants())}>
          New project
        </Link>
      </div>

      {/* The key resets the inputs when the filters in the URL change. */}
      <Form
        key={`${clientId ?? ""}:${status ?? ""}:${q}`}
        action="/projects"
        role="search"
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        <Input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name"
          aria-label="Search projects"
          className="max-sm:col-span-2 sm:max-w-xs"
        />
        <NativeSelect
          name="client"
          defaultValue={clientId ?? ""}
          aria-label="Filter by client"
          className="sm:w-auto sm:max-w-48"
        >
          <option value="">All clients</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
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
          {PROJECT_STATUSES.map((option) => (
            <option key={option} value={option}>
              {PROJECT_STATUS_LABELS[option]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {hasFilters && (
          <Link href="/projects" className={cn(buttonVariants({ variant: "ghost" }))}>
            Clear
          </Link>
        )}
      </Form>

      {projects.length === 0 ? (
        <p className="text-muted-foreground">
          {hasFilters ? "No projects match your filters." : "No projects yet."}
        </p>
      ) : (
        <>
          <ProjectTable projects={projects} />
          <Pagination
            page={page}
            total={total}
            pathname="/projects"
            params={{ q, client: clientId, status }}
          />
        </>
      )}
    </div>
  );
}
