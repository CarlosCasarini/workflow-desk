import { expect, test } from "@playwright/test";

import { newUser, signUp } from "./helpers";

test("signing up creates the organization and opens the dashboard", async ({ page }) => {
  const user = newUser();
  await signUp(page, user);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("main").getByText(user.organization).first()).toBeVisible();
});

test("a wrong password and an unknown email show the same message", async ({ page, browser }) => {
  const user = newUser();
  const other = await browser.newContext();
  await signUp(await other.newPage(), user);
  await other.close();

  for (const email of [user.email, newUser().email]) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Invalid email or password.")).toBeVisible();
    await expect(page).toHaveURL("/login");
  }
});

for (const path of ["/dashboard", "/clients", "/projects", "/tasks", "/activity"]) {
  test(`${path} sends signed-out visitors to the login page`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
  });
}
