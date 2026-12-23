import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { updateClientAction } from "@/features/clients/actions";
import { ClientForm } from "@/features/clients/components/client-form";
import { DeleteClientButton } from "@/features/clients/components/delete-client-button";
import { getClientById } from "@/features/clients/queries";

export const metadata: Metadata = { title: "Edit client" };

export default async function EditClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const client = await getClientById(id);
  if (!client) notFound();

  return (
    <div className="grid gap-6">
      <div className="flex max-w-xl items-center justify-between gap-4">
        <h1 className="truncate text-2xl font-semibold">{client.name}</h1>
        <DeleteClientButton id={client.id} name={client.name} />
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
    </div>
  );
}
