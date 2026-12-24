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

test("a confirmation link waits for a click and reports an invalid token", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=not-a-real-token&type=email");
  const button = page.getByRole("button", { name: "Confirm my email" });
  await expect(button).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/confirm/);
  await button.click();
  await expect(page).toHaveURL("/login?error=confirmation");
  await expect(page.getByText("This confirmation link is invalid or has expired.")).toBeVisible();

  // Any other type is refused before the button.
  await page.goto("/auth/confirm?token_hash=not-a-real-token&type=recovery");
  await expect(page).toHaveURL("/login?error=confirmation");
});

test("the confirmation button works before JavaScript loads", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/auth/confirm?token_hash=not-a-real-token&type=email");
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page).toHaveURL("/login?error=confirmation");
  await context.close();
});

test("the sign-in page handles the links of the default confirmation email", async ({ page }) => {
  // A code from another browser cannot sign in, so the page asks for the password.
  await page.goto("/login?code=00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL("/login?notice=confirmed");
  await expect(page.getByRole("status")).toContainText("Sign in to continue.");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

  // An expired link. The text in the address is never shown.
  await page.goto("/login?error=access_denied&error_code=otp_expired&error_description=Injected");
  await expect(page.getByText("This confirmation link is invalid or has expired.")).toBeVisible();
  await expect(page.getByText("Injected")).toHaveCount(0);
});
