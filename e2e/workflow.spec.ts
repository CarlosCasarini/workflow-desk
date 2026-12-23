import { expect, type Page, test } from "@playwright/test";

import { createClient, createProject, createTask, newUser, signUp } from "./helpers";

/** The number in a dashboard card. */
async function expectKpi(page: Page, label: string, value: number) {
  const card = page.locator("dl > *").filter({ hasText: label });
  await expect(card.locator("dd")).toHaveText(String(value));
}

test("client, project and task, and the dashboard follows", async ({ page }) => {
  await signUp(page, newUser());
  await expectKpi(page, "Open tasks", 0);

  await createClient(page, "Harbor Cafe");
  await createProject(page, "New menu");
  await createTask(page, "Take photos");

  await page.goto("/dashboard");
  await expectKpi(page, "Active clients", 1);
  await expectKpi(page, "Open projects", 1);
  await expectKpi(page, "Open tasks", 1);

  // Mark it done in the list. The confirmation shows the change was saved.
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await page.getByRole("row", { name: /Take photos/ }).getByRole("combobox").selectOption("done");
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();

  await page.goto("/dashboard");
  await expectKpi(page, "Open tasks", 0);
});
