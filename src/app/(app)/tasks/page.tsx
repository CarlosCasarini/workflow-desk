import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Tasks</h1>
      <p className="text-muted-foreground">No tasks yet.</p>
    </div>
  );
}
