import { expect, test } from "@playwright/test";

import { newUser, signUp } from "./helpers";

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
