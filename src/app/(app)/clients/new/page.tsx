import type { Metadata } from "next";

import { createClientAction } from "@/features/clients/actions";
import { ClientForm } from "@/features/clients/components/client-form";

export const metadata: Metadata = { title: "New client" };

export default function NewClientPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">New client</h1>
      <ClientForm action={createClientAction} submitLabel="Create client" />
    </div>
  );
}
