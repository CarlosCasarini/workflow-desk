import { existsSync } from "node:fs";

import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { DEMO_EMAIL, DEMO_PASSWORD } = process.env;

test("the home page is public and leads to sign in and sign up", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create account" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/login");
});

test.describe("open demo", () => {
  test.skip(!DEMO_EMAIL || !DEMO_PASSWORD, "DEMO_EMAIL and DEMO_PASSWORD are not set");

  test("Try the demo opens the dashboard, and the home page then leads there", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Try the demo" }).click();
    await expect(page).toHaveURL("/dashboard");
    await expect(page.getByRole("link", { name: "Book product photo shoot" })).toBeVisible();
    await page.goto("/");
    await expect(page).toHaveURL("/dashboard");
  });

  test("the API refuses to delete the demo or change its login", async () => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } },
    );
    const credentials = { email: DEMO_EMAIL!, password: DEMO_PASSWORD! };
    expect((await supabase.auth.signInWithPassword(credentials)).error).toBeNull();

    const { data: before } = await supabase.from("organizations").select("id, name");
    expect(before).toHaveLength(1);
    const id = before![0].id;

    const deletion = await supabase.from("organizations").delete().eq("id", id);
    expect(deletion.error?.code).toBe("42501");
    const rename = await supabase.from("organizations").update({ name: "x" }).eq("id", id);
    expect(rename.error?.code).toBe("42501");
    expect((await supabase.from("organizations").select("id, name")).data).toEqual(before);

    expect((await supabase.auth.updateUser({ password: "another-password-1" })).error).not.toBeNull();
    expect((await supabase.auth.updateUser({ email: "taken@example.test" })).error).not.toBeNull();
    // The original login still works. "local" keeps other demo sessions signed in.
    await supabase.auth.signOut({ scope: "local" });
    expect((await supabase.auth.signInWithPassword(credentials)).error).toBeNull();
  });
});
