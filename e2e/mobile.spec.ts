import { expect, test } from "@playwright/test";

import { createClient, createProject, createTask, newUser, signUp } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

test("on a phone, the menu opens as a panel and closes after navigating", async ({ page }) => {
  await signUp(page, newUser());
  await expect(page.getByRole("link", { name: "Clients", exact: true })).toBeHidden();

  await page.getByRole("button", { name: "Toggle Sidebar" }).click();
  const menu = page.getByRole("dialog");
  await menu.getByRole("link", { name: "Clients", exact: true }).click();

  await expect(page).toHaveURL("/clients");
  await expect(menu).toBeHidden();
  await expect(page.getByRole("heading", { name: "Clients" })).toBeVisible();
});

test("on a phone, the lists fit the screen without scrolling sideways", async ({ page }) => {
  await signUp(page, newUser());
  await createClient(page, "Harbor Cafe");
  await createProject(page, "New menu");
  await createTask(page, "Take photos");

  for (const path of ["/clients", "/projects", "/tasks"]) {
    await page.goto(path);
    // Only the visible one: while the page streams in, there is also a hidden copy.
    const table = page.locator("[data-slot=table-container]").filter({ visible: true });
    await expect(table).toBeVisible();
    expect(await table.evaluate((el) => el.scrollWidth - el.clientWidth), path).toBe(0);
  }
  await expect(page.getByRole("combobox", { name: "Status of Take photos" })).toBeInViewport({ ratio: 1 });
});
