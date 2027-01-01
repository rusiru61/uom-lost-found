import { expect, test } from "@playwright/test";

import { createAccount, newUser, openAs, unique } from "./helpers";

test("someone deletes their account and can't log in again", async ({
  browser,
  page,
  request,
}) => {
  const leaving = await createAccount(request, newUser(unique("Leaving")));
  const own = await openAs(browser, leaving);

  await own.page.goto("/profile");
  await own.page.getByRole("button", { name: "Delete my account" }).click();
  await own.page.getByLabel("Your password").fill(leaving.user.password);
  await own.page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(own.page.getByText("Your account was deleted")).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(leaving.user.email);
  await page.getByLabel("Password", { exact: true }).fill(leaving.user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toContainText("Invalid credentials");

  await own.context.close();
});