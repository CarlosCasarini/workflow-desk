import { type Browser, expect, test } from "@playwright/test";

import { createClient } from "./helpers";

/** Opens the demo in a new browser session, as a new visitor would. */
async function openDemo(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL("/dashboard");
  return page;
}

test("the home page is public and leads to sign in and sign up", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create account" }).first()).toBeVisible();
  // Only the name: no link or contact.
  await expect(page.getByRole("contentinfo")).toHaveText("Built by Carlos Casarini");
  await expect(page.getByRole("contentinfo").getByRole("link")).toHaveCount(0);
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/login");
});

test("each demo visitor gets a separate workspace with sample data", async ({ browser }) => {
  const first = await openDemo(browser);
  await expect(first.getByText("Demo visitor").first()).toBeVisible();
  await expect(first.getByRole("link", { name: "Book product photo shoot" })).toBeVisible();
  // The home page now leads to the workspace.
  await first.goto("/");
  await expect(first).toHaveURL("/dashboard");

  const second = await openDemo(browser);
  const path = await createClient(first, "Only for the first visitor");

  await second.goto("/clients");
  await expect(second.getByRole("link", { name: "Olivia Grant" })).toBeVisible();
  await expect(second.getByText("Only for the first visitor")).toHaveCount(0);
  expect((await second.goto(path))?.status()).toBe(404);

  // Signing out of one demo does not affect the other.
  await second.goto("/dashboard");
  await second.getByRole("button", { name: "Account menu" }).click();
  await second.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(second).toHaveURL("/login");
  await first.goto("/dashboard");
  await expect(first).toHaveURL("/dashboard");

  await first.context().close();
  await second.context().close();
});
