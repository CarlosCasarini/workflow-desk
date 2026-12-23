import { z } from "zod";

import { optionalDate, optionalText } from "@/lib/validation";

export const PROJECT_STATUSES = [
  "planned",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planned: "Planned",
  in_progress: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Closed projects are never overdue. */
export const CLOSED_PROJECT_STATUSES: readonly ProjectStatus[] = ["completed", "cancelled"];
/** The same list, as the API expects it in `.not("status", "in", ...)`. */
export const CLOSED_PROJECTS_FILTER = `(${CLOSED_PROJECT_STATUSES.join(",")})`;

/** The status filter of the list also accepts "open": every status that is not closed. */
export const projectStatusFilterSchema = z.enum(["open", ...PROJECT_STATUSES]);
export type ProjectStatusFilter = z.infer<typeof projectStatusFilterSchema>;

export const projectStatusSchema = z.enum(PROJECT_STATUSES, "Choose a valid status.");

// The database column is numeric(12, 2): up to 10 digits before the decimal point.
const optionalBudget = z
  .string()
  .trim()
  .regex(/^(\d{1,10}(\.\d{1,2})?)?$/, "Enter an amount like 1500 or 1500.50.")
  .transform((value) => (value ? Number(value) : null));

export const projectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter the project name.")
      .max(200, "Use at most 200 characters."),
    client_id: z.uuid("Choose a client."),
    description: optionalText(5000),
    status: projectStatusSchema.default("planned"),
    start_date: optionalDate,
    due_date: optionalDate,
    budget: optionalBudget,
  })
  // "YYYY-MM-DD" strings compare in date order.
  .refine(
    ({ start_date, due_date }) => !start_date || !due_date || due_date >= start_date,
    { path: ["due_date"], error: "The due date cannot be before the start date." },
  );
