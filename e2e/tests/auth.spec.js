import { expect, test } from "@playwright/test";

import { newUser } from "./helpers";

test("a visitor can sign up, log in, see their profile and log out", async ({ page }) => {
  const user = newUser("Nimal Perera");

  await page.goto("/register");
  await page.getByLabel("Name", { exact: true }).fill(user.name);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();

  // Signing up sends you to the login form
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/browse$/);
  await page.getByRole("link", { name: "Your profile" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(user.name);

  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page.getByRole("button", { name: "Log in" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Your profile" })).toHaveCount(0);
});