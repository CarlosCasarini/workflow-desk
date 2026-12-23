import { expect, test } from "@playwright/test";

import { createClient, createProject, createTask, newUser, signUp } from "./helpers";

test("an organization cannot see or open another one's records", async ({ page, browser }) => {
  await signUp(page, newUser());
  const paths = [
    await createClient(page, "Private Client"),
    await createProject(page, "Private Project"),
    await createTask(page, "Private Task"),
  ];
  // The owner gets the pages, so the 404s below are about access, not a wrong address.
  for (const path of paths) expect((await page.goto(path))?.status()).toBe(200);

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signUp(otherPage, newUser());

  for (const path of paths) expect((await otherPage.goto(path))?.status()).toBe(404);

  for (const [path, empty] of [
    ["/clients", "No clients yet."],
    ["/projects", "No projects yet."],
    ["/tasks", "No tasks yet."],
    ["/activity", "No activity yet."],
  ]) {
    await otherPage.goto(path);
    await expect(otherPage.getByText(empty)).toBeVisible();
    await expect(otherPage.getByText("Private")).toHaveCount(0);
  }
  await other.close();
});
