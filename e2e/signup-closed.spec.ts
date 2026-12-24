import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import { signUpErrorState } from "../src/features/auth/sign-up-error";

// No browser and no server here: the local Supabase never refuses an address, so the answer of
// the hosted one is simulated. supabase-js still reads it, as in the app.
async function signUpRefusedWith(code: string, status: number) {
  const supabase = createClient("http://supabase.test", "test-key", {
    auth: { persistSession: false },
    global: {
      fetch: async () =>
        Response.json(
          { code, message: "Provider text that must never be shown" },
          { status, headers: { "x-supabase-api-version": "2024-01-01" } },
        ),
    },
  });
  const { error } = await supabase.auth.signUp({ email: "a@example.test", password: "12345678" });
  return signUpErrorState(error?.code);
}

test("an address that Supabase cannot write to is told that sign-up is closed", async () => {
  expect(await signUpRefusedWith("email_address_not_authorized", 400)).toEqual({
    error: "Sign-up is not open to everyone yet. Try the demo instead, no account needed.",
    signUpClosed: true,
  });
});

test("other refusals keep the generic message, also for an existing email", async () => {
  const generic = {
    error: "We couldn't create your account. Check your details and try again.",
  };
  for (const code of ["user_already_exists", "email_exists", "email_address_invalid", "signup_disabled"]) {
    expect(await signUpRefusedWith(code, 422), code).toEqual(generic);
  }
});
