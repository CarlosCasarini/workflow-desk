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
import { listMembers } from "@/features/members/queries";

import { isOpenTask } from "../open-tasks";
import type { TaskListItem } from "../queries";
import { TASK_PRIORITY_LABELS } from "../schema";
import { TaskStatusSelect } from "./task-status-select";

const PRIORITY_VARIANTS = {
  low: "outline",
  medium: "secondary",
  high: "default",
  urgent: "destructive",
} as const;

type TaskTableProps = {
  tasks: TaskListItem[];
  /** Hidden on the project page, where every task has the same project. */
  showProject?: boolean;
};

export async function TaskTable({ tasks, showProject = true }: TaskTableProps) {
  const members = await listMembers();
  const memberNames = new Map(members.map((member) => [member.id, member.name]));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          {showProject && <TableHead>Project</TableHead>}
          <TableHead>Assignee</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Due date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.id}>
            <TableCell className="max-w-52 truncate font-medium" title={task.title}>
              <Link href={`/tasks/${task.id}`} className="underline-offset-4 hover:underline">
                {task.title}
              </Link>
            </TableCell>
            {showProject && (
              <TableCell className="max-w-40 truncate" title={task.projects.name}>
                <Link
                  href={`/projects/${task.projects.id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {task.projects.name}
                </Link>
              </TableCell>
            )}
            <TableCell>
              {(task.assignee_id && memberNames.get(task.assignee_id)) ?? "Unassigned"}
            </TableCell>
            <TableCell>
              <Badge variant={PRIORITY_VARIANTS[task.priority]}>
                {TASK_PRIORITY_LABELS[task.priority]}
              </Badge>
            </TableCell>
            <TableCell>
              <TaskStatusSelect id={task.id} title={task.title} status={task.status} />
            </TableCell>
            <TableCell className={cn(!task.due_date && "max-md:hidden")}>
              <DueDate date={task.due_date} isOpen={isOpenTask(task)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
