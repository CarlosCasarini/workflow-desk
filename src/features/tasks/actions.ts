"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentOrg, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idSchema, type FormState } from "@/lib/validation";

import { taskSchema, taskStatusSchema } from "./schema";

const NOT_FOUND: FormState = { error: "This task no longer exists." };

function parseTaskForm(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values = {
    title: text("title"),
    project_id: text("project_id"),
    description: text("description"),
    status: text("status"),
    priority: text("priority"),
    assignee_id: text("assignee_id"),
    due_date: text("due_date"),
  };
  // An absent status or priority falls back to the schema default.
  const parsed = taskSchema.safeParse({
    ...values,
    status: values.status || undefined,
    priority: values.priority || undefined,
  });
  return { values, parsed };
}

function saveError(
  error: { code: string; message: string },
  values: Record<string, string>,
): FormState {
  // 23503: foreign key violation. The database only accepts projects and members of the
  // same organization; the message names the constraint that failed.
  if (error.code === "23503") {
    if (error.message.includes("tasks_project_id_organization_id_fkey")) {
      return { fieldErrors: { project_id: ["Choose a valid project."] }, values };
    }
    if (error.message.includes("tasks_organization_id_assignee_id_fkey")) {
      return { fieldErrors: { assignee_id: ["Choose a valid assignee."] }, values };
    }
  }
  console.error("Saving a task failed:", error.code);
  return { error: "Could not save the task. Try again.", values };
}

/**
 * `returnToProject` is bound by the page. The destination is built from the validated
 * project id, never from a URL sent by the browser.
 */
export async function createTaskAction(
  returnToProject: boolean,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseTaskForm(formData);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .insert({ ...parsed.data, organization_id: org.id });
  if (error) return saveError(error, values);

  revalidatePath("/tasks");
  redirect(
    returnToProject
      ? `/projects/${parsed.data.project_id}?toast=task-created`
      : "/tasks?toast=task-created",
  );
}

// `id` is bound by the form, so it comes from the browser: never trust it.
export async function updateTaskAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseTaskForm(formData);
  if (!idSchema.safeParse(id).success) return { ...NOT_FOUND, values };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(parsed.data)
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return saveError(error, values);
  if (!data) return { ...NOT_FOUND, values };

  revalidatePath("/tasks");
  redirect("/tasks?toast=task-saved");
}

/** Changes only the status, from a list. Stays on the page and refreshes it. */
export async function updateTaskStatusAction(
  id: string,
  status: string,
): Promise<{ error?: string }> {
  await requireUser();
  const org = await getCurrentOrg();

  const parsedStatus = taskStatusSchema.safeParse(status);
  if (!parsedStatus.success) return { error: "Choose a valid status." };
  if (!idSchema.safeParse(id).success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status: parsedStatus.data })
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("updateTaskStatusAction failed:", error.code);
    return { error: "Could not update the task. Try again." };
  }
  if (!data) return NOT_FOUND;

  refresh();
  return {};
}

export async function deleteTaskAction(
  id: string,
  // useActionState always passes the previous state, even though it is not needed here.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _prev: FormState,
): Promise<FormState> {
  await requireUser();
  const org = await getCurrentOrg();
  if (!idSchema.safeParse(id).success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .delete()
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("deleteTaskAction failed:", error.code);
    return { error: "Could not delete the task. Try again." };
  }
  if (!data) return NOT_FOUND;

  revalidatePath("/tasks");
  redirect("/tasks?toast=task-deleted");
}
