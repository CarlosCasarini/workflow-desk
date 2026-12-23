"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentOrg, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idSchema, type FormState } from "@/lib/validation";

import { projectSchema } from "./schema";

const NOT_FOUND: FormState = { error: "This project no longer exists." };

function parseProjectForm(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values = {
    name: text("name"),
    client_id: text("client_id"),
    description: text("description"),
    status: text("status"),
    start_date: text("start_date"),
    due_date: text("due_date"),
    budget: text("budget"),
  };
  // An absent status falls back to the schema default.
  const parsed = projectSchema.safeParse({ ...values, status: values.status || undefined });
  return { values, parsed };
}

function saveError(error: { code: string }, values: Record<string, string>): FormState {
  // 23503: foreign key violation. The database only accepts clients of the same organization.
  if (error.code === "23503") {
    return { fieldErrors: { client_id: ["Choose a valid client."] }, values };
  }
  console.error("Saving a project failed:", error.code);
  return { error: "Could not save the project. Try again.", values };
}

/**
 * `returnToClient` is bound by the page. The destination is built from the validated
 * client id, never from a URL sent by the browser.
 */
export async function createProjectAction(
  returnToClient: boolean,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseProjectForm(formData);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .insert({ ...parsed.data, organization_id: org.id });
  if (error) return saveError(error, values);

  revalidatePath("/projects");
  redirect(
    returnToClient
      ? `/clients/${parsed.data.client_id}?toast=project-created`
      : "/projects?toast=project-created",
  );
}

// `id` is bound by the form, so it comes from the browser: never trust it.
export async function updateProjectAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseProjectForm(formData);
  if (!idSchema.safeParse(id).success) return { ...NOT_FOUND, values };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .update(parsed.data)
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return saveError(error, values);
  if (!data) return { ...NOT_FOUND, values };

  revalidatePath("/projects");
  redirect("/projects?toast=project-saved");
}

/** The database deletes the project's tasks together with it. */
export async function deleteProjectAction(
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
    .from("projects")
    .delete()
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("deleteProjectAction failed:", error.code);
    return { error: "Could not delete the project. Try again." };
  }
  if (!data) return NOT_FOUND;

  revalidatePath("/projects");
  redirect("/projects?toast=project-deleted");
}
