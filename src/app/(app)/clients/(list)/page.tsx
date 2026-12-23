import { cn } from "cn";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { NativeSelect } from "@/components/form/field";
import { Pagination } from "@/components/pagination";
import { UrlToast } from "@/components/url-toast";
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
import { parsePage } from "@/lib/pagination";

export const metadata: Metadata = { title: "Clients" };

// Fixed time zone: otherwise the date shown would depend on where the server runs.
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

// Set by the redirects in the client actions. Only these texts can be shown.
const TOASTS = new Map([
  ["created", "Client created"],
  ["saved", "Client saved"],
  ["deleted", "Client deleted"],
]);

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  // An unknown status in the URL is ignored.
  const status = clientStatusSchema.safeParse(params.status).data;
  const hasFilters = Boolean(q || status);

  const { rows: clients, total, page } = await listClients({
    q,
    status,
    page: parsePage(params.page),
  });
  const toastMessage = typeof params.toast === "string" ? TOASTS.get(params.toast) : undefined;

  return (
    <div className="grid gap-6">
      {toastMessage && <UrlToast message={toastMessage} />}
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
        className="flex flex-wrap gap-2"
      >
        <Input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, company or email"
          aria-label="Search clients"
          className="max-w-xs"
        />
        <NativeSelect
          name="status"
          defaultValue={status ?? ""}
          aria-label="Filter by status"
          className="w-auto"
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
                  <TableCell>{client.company ?? "—"}</TableCell>
                  <TableCell>{client.email ?? "—"}</TableCell>
                  <TableCell>
                    <ClientStatusBadge status={client.status} />
                  </TableCell>
                  <TableCell>{dateFormat.format(new Date(client.updated_at))}</TableCell>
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
