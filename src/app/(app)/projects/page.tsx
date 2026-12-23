import type { Metadata } from "next";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Projects</h1>
      <p className="text-muted-foreground">No projects yet.</p>
    </div>
  );
}
