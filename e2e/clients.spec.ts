import { expect, test } from "@playwright/test";

import { createClient, newUser, signUp } from "./helpers";

test("create, edit and delete a client", async ({ page }) => {
  await signUp(page, newUser());

  await createClient(page, "Acme Bakery");
  await expect(page.getByRole("heading", { name: "Acme Bakery" })).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Acme Bistro");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Client saved")).toBeVisible();
  await expect(page.getByRole("link", { name: "Acme Bakery" })).toHaveCount(0);

  await page.getByRole("link", { name: "Acme Bistro" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete client" }).click();
  await expect(page.getByText("Client deleted")).toBeVisible();
  await expect(page.getByRole("link", { name: "Acme Bistro" })).toHaveCount(0);
});

test("a missing name shows an error and moves the focus to the field", async ({ page }) => {
  await signUp(page, newUser());
  await page.goto("/clients/new");
  const name = page.getByLabel("Name", { exact: true });
  // Spaces get past the browser's own check, so the server has to answer.
  await name.fill("   ");
  await page.locator("main form button[type=submit]").click();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toBeFocused();
  await expect(page).toHaveURL("/clients/new");
});
