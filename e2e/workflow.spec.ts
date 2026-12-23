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
  const status = page.getByLabel("Status of Take photos");
  await status.focus();
  await status.selectOption("done");
  await expect(page.getByText('Task marked as "Done"')).toBeVisible();
  // Saving must not take the keyboard focus away.
  await expect(status).toBeFocused();

  await page.goto("/dashboard");
  await expectKpi(page, "Open tasks", 0);
});

test("tasks of a cancelled project are no longer open", async ({ page }) => {
  await signUp(page, newUser());
  await createClient(page, "Harbor Cafe");
  const project = await createProject(page, "New menu");
  await createTask(page, "Take photos");

  await page.goto(project);
  await page.getByLabel("Status", { exact: true }).selectOption("cancelled");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Project saved")).toBeVisible();

  await page.goto("/dashboard");
  await expectKpi(page, "Open projects", 0);
  await expectKpi(page, "Open tasks", 0);
  await page.getByRole("link", { name: "Open tasks" }).click();
  await expect(page).toHaveURL("/tasks?status=open");
  await expect(page.getByText("No tasks match your filters.")).toBeVisible();
});
