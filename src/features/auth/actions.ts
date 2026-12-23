"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { getDemoCredentials } from "./demo";
import { signInSchema, signUpSchema, type AuthFormState } from "./schema";

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: { email: input.email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Same message for "no such user" and "wrong password": don't reveal which emails exist.
    return { error: "Invalid email or password.", values: { email: input.email } };
  }

  redirect("/dashboard");
}

/** Signs in with the shared demo account. Its credentials never reach the browser. */
export async function signInToDemo(): Promise<AuthFormState> {
  const credentials = getDemoCredentials();
  if (!credentials) return { error: "The demo is not available right now." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) return { error: "The demo is not available right now. Try again in a few minutes." };

  redirect("/dashboard");
}

/**
 * Our own messages instead of the provider's, which can reveal that an email is
 * already registered. That case falls into the generic message on purpose.
 */
function signUpErrorMessage(code: string | undefined) {
  switch (code) {
    case "weak_password":
      return "Choose a stronger password (at least 8 characters).";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Try again in a few minutes.";
    default:
      return "We couldn't create your account. Check your details and try again.";
  }
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = {
    fullName: String(formData.get("fullName") ?? ""),
    organizationName: String(formData.get("organizationName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  // Values sent back to refill the form. Never send the password back.
  const safeValues = {
    fullName: input.fullName,
    organizationName: input.organizationName,
    email: input.email,
  };
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: safeValues };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Read by the database trigger that creates the profile and organization.
      data: {
        full_name: parsed.data.fullName,
        organization_name: parsed.data.organizationName,
      },
      emailRedirectTo: `${origin}/login`,
    },
  });

  if (error) {
    return { error: signUpErrorMessage(error.code), values: safeValues };
  }

  // With email confirmation off (local default) the user is signed in right away.
  if (data.session) {
    redirect("/dashboard");
  }

  return { message: "Check your email to confirm your account, then sign in." };
}

export async function signOut() {
  const supabase = await createClient();
  // Only this browser. The default would also sign out everyone else using the demo account.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
