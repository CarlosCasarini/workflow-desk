import type { Metadata } from "next";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage() {
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Activity</h1>
      <p className="text-muted-foreground">No activity yet.</p>
    </div>
  );
}
