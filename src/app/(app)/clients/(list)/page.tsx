import { cn } from "cn";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { NativeSelect } from "@/components/form/field";
import { Pagination } from "@/components/pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClientStatusBadge } from "@/features/clients/components/client-status-badge";
import { listClients } from "@/features/clients/queries";
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  clientStatusSchema,
} from "@/features/clients/schema";
import { formatDate } from "@/lib/dates";
import { parsePage } from "@/lib/pagination";
import { textParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const params = await searchParams;
  const q = textParam(params.q);
  // An unknown status in the URL is ignored.
  const status = clientStatusSchema.safeParse(params.status).data;
  const hasFilters = Boolean(q || status);

  const { rows: clients, total, page } = await listClients({
    q,
    status,
    page: parsePage(params.page),
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Clients</h1>
        <Link href="/clients/new" className={cn(buttonVariants())}>
          New client
        </Link>
      </div>

      {/* The key resets the inputs when the filters in the URL change. */}
      <Form
        key={`${status ?? ""}:${q}`}
        action="/clients"
        role="search"
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        <Input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, company or email"
          aria-label="Search clients"
          className="max-sm:col-span-2 sm:max-w-xs"
        />
        <NativeSelect
          name="status"
          defaultValue={status ?? ""}
          aria-label="Filter by status"
          className="sm:w-auto"
        >
          <option value="">All statuses</option>
          {CLIENT_STATUSES.map((option) => (
            <option key={option} value={option}>
              {CLIENT_STATUS_LABELS[option]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {hasFilters && (
          <Link href="/clients" className={cn(buttonVariants({ variant: "ghost" }))}>
            Clear
          </Link>
        )}
      </Form>

      {clients.length === 0 ? (
        <p className="text-muted-foreground">
          {hasFilters ? "No clients match your filters." : "No clients yet."}
        </p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="font-medium">
                    <Link href={`/clients/${client.id}`} className="underline-offset-4 hover:underline">
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell className={cn(!client.company && "max-md:hidden")}>
                    {client.company ?? "—"}
                  </TableCell>
                  <TableCell className={cn(!client.email && "max-md:hidden")}>
                    {client.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    <ClientStatusBadge status={client.status} />
                  </TableCell>
                  <TableCell className="max-md:hidden">{formatDate(client.updated_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} total={total} pathname="/clients" params={{ q, status }} />
        </>
      )}
    </div>
  );
}
