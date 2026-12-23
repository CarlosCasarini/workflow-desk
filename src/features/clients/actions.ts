"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentOrg, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { clientIdSchema, clientSchema, type ClientFormState } from "./schema";

const NOT_FOUND: ClientFormState = { error: "This client no longer exists." };

function parseClientForm(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values = {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    company: text("company"),
    status: text("status"),
    notes: text("notes"),
  };
  // An absent status falls back to the schema default.
  const parsed = clientSchema.safeParse({ ...values, status: values.status || undefined });
  return { values, parsed };
}

export async function createClientAction(
  _prev: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseClientForm(formData);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .insert({ ...parsed.data, organization_id: org.id });
  if (error) {
    console.error("createClientAction failed:", error.code);
    return { error: "Could not create the client. Try again.", values };
  }

  revalidatePath("/clients");
  redirect("/clients?toast=created");
}

// `id` is bound by the form, so it comes from the browser: never trust it.
export async function updateClientAction(
  id: string,
  _prev: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  await requireUser();
  const org = await getCurrentOrg();

  const { values, parsed } = parseClientForm(formData);
  if (!clientIdSchema.safeParse(id).success) return { ...NOT_FOUND, values };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .update(parsed.data)
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("updateClientAction failed:", error.code);
    return { error: "Could not save the client. Try again.", values };
  }
  if (!data) return { ...NOT_FOUND, values };

  revalidatePath("/clients");
  redirect("/clients?toast=saved");
}

export async function deleteClientAction(
  id: string,
  // useActionState always passes the previous state, even though it is not needed here.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _prev: ClientFormState,
): Promise<ClientFormState> {
  await requireUser();
  const org = await getCurrentOrg();
  if (!clientIdSchema.safeParse(id).success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .delete()
    .eq("organization_id", org.id)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    // 23503: foreign key violation. The database keeps clients that have projects.
    if (error.code === "23503") {
      return { error: "This client has projects. Delete them first." };
    }
    console.error("deleteClientAction failed:", error.code);
    return { error: "Could not delete the client. Try again." };
  }
  if (!data) return NOT_FOUND;

  revalidatePath("/clients");
  redirect("/clients?toast=deleted");
}
