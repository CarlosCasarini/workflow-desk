import { z } from "zod";

import { optionalDate, optionalText } from "@/lib/validation";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const taskStatusSchema = z.enum(TASK_STATUSES, "Choose a valid status.");
/** The status filter of the list also accepts "open": see `onlyOpenTasks`. */
export const taskStatusFilterSchema = z.enum(["open", ...TASK_STATUSES]);
export type TaskStatusFilter = z.infer<typeof taskStatusFilterSchema>;

export const taskPrioritySchema = z.enum(TASK_PRIORITIES, "Choose a valid priority.");

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter the task title.").max(200, "Use at most 200 characters."),
  project_id: z.uuid("Choose a project."),
  description: optionalText(5000),
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  // An empty value means "Unassigned".
  assignee_id: z
    .literal("")
    .transform(() => null)
    .or(z.uuid("Choose a valid assignee.")),
  due_date: optionalDate,
});
