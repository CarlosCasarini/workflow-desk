import { cn } from "cn";
import Link from "next/link";

import { DueDate } from "@/components/due-date";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { ProjectListItem } from "../queries";
import { CLOSED_PROJECT_STATUSES, PROJECT_STATUS_LABELS } from "../schema";

const STATUS_VARIANTS = {
  planned: "outline",
  in_progress: "default",
  on_hold: "outline",
  completed: "secondary",
  cancelled: "secondary",
} as const;

const budgetFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type ProjectTableProps = {
  projects: ProjectListItem[];
  /** Hidden on the client page, where every project has the same client. */
  showClient?: boolean;
};

export function ProjectTable({ projects, showClient = true }: ProjectTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          {showClient && <TableHead>Client</TableHead>}
          <TableHead>Status</TableHead>
          <TableHead>Due date</TableHead>
          <TableHead className="text-right">Budget</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((project) => (
          <TableRow key={project.id}>
            <TableCell className="font-medium">
              <Link href={`/projects/${project.id}`} className="underline-offset-4 hover:underline">
                {project.name}
              </Link>
            </TableCell>
            {showClient && <TableCell>{project.clients.name}</TableCell>}
            <TableCell>
              <Badge variant={STATUS_VARIANTS[project.status]}>
                {PROJECT_STATUS_LABELS[project.status]}
              </Badge>
            </TableCell>
            <TableCell className={cn(!project.due_date && "max-md:hidden")}>
              <span className="text-muted-foreground md:hidden">Due </span>
              <DueDate
                date={project.due_date}
                isOpen={!CLOSED_PROJECT_STATUSES.includes(project.status)}
              />
            </TableCell>
            <TableCell
              className={cn("text-right tabular-nums", project.budget === null && "max-md:hidden")}
            >
              {project.budget === null ? "—" : budgetFormat.format(project.budget)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
