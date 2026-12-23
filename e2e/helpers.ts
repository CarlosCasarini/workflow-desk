import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

/** A new user, with its own organization, for each call. */
export function newUser() {
  const id = randomUUID();
  return {
    name: "E2E User",
    organization: `E2E ${id.slice(0, 8)}`,
    email: `e2e-${id}@example.test`,
    password: randomUUID(),
  };
}

export type TestUser = ReturnType<typeof newUser>;

/** Signs up through the form and ends on the dashboard. */
export async function signUp(page: Page, user: TestUser) {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(user.name);
  await page.getByLabel("Company name").fill(user.organization);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/dashboard");
}

const submit = (page: Page) => page.locator("main form button[type=submit]").click();

/** Creates a client, opens it from the list and returns its path. */
export async function createClient(page: Page, name: string) {
  await page.goto("/clients/new");
  await page.getByLabel("Name", { exact: true }).fill(name);
  await submit(page);
  await expect(page.getByText("Client created")).toBeVisible();
  return openFromList(page, name, /\/clients\/[0-9a-f-]{36}$/);
}

/** Creates a project from the open client page, opens it and returns its path. */
export async function createProject(page: Page, name: string) {
  await page.getByRole("link", { name: "New project" }).click();
  // The client form has a "Name" field too: wait for the right page before typing.
  await expect(page).toHaveURL(/\/projects\/new/);
  await page.getByLabel("Name", { exact: true }).fill(name);
  await submit(page);
  await expect(page.getByText("Project created")).toBeVisible();
  return openFromList(page, name, /\/projects\/[0-9a-f-]{36}$/);
}

/** Creates a task from the open project page, opens it and returns its path. */
export async function createTask(page: Page, title: string) {
  await page.getByRole("link", { name: "New task" }).click();
  await expect(page).toHaveURL(/\/tasks\/new/);
  await page.getByLabel("Title", { exact: true }).fill(title);
  await submit(page);
  await expect(page.getByText("Task created")).toBeVisible();
  return openFromList(page, title, /\/tasks\/[0-9a-f-]{36}$/);
}

async function openFromList(page: Page, name: string, url: RegExp) {
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page).toHaveURL(url);
  return new URL(page.url()).pathname;
}
