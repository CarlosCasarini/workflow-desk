import type { Metadata } from "next";

import { getCurrentOrg } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const org = await getCurrentOrg();

  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">
        You are signed in to <strong>{org.name}</strong> as {org.role}. Metrics arrive in step 8.
      </p>
    </div>
  );
}
