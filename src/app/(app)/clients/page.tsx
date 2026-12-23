import type { Metadata } from "next";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Clients</h1>
      <p className="text-muted-foreground">No clients yet.</p>
    </div>
  );
}
