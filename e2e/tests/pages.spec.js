import { expect, test } from "@playwright/test";

test("the landing page greets visitors and leads to Browse", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Lost something on campus/ })).toBeVisible();

  await page.getByRole("link", { name: "Browse items" }).click();

  await expect(page).toHaveURL(/\/browse$/);
  await expect(page.getByRole("heading", { name: "Browse items" })).toBeVisible();
});

test("visitors who aren't logged in are sent to log in before posting", async ({ page }) => {
  await page.goto("/create-item");

  await expect(page).toHaveURL(/\/login$/);
});

test("an unknown address shows the not-found page", async ({ page }) => {
  await page.goto("/definitely-not-a-page");

  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});