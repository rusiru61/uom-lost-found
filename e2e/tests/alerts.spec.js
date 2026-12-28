import { expect, test } from "@playwright/test";

import { API, authHeader, createAccount, openAs, unique } from "./helpers";

test("a saved search alerts its owner when a matching item is posted", async ({
  browser,
  request,
}) => {
  const watcher = await createAccount(request);
  const poster = await createAccount(request);
  const token = unique("charger");

  const { context, page } = await openAs(browser, watcher);

  // The watcher saves a search from Browse
  await page.goto("/browse");
  await page.getByLabel("Search items").fill(token);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: "Save this search" }).click();
  await expect(page.getByText(/Search saved/)).toBeVisible();

  // Someone else posts a matching item
  const posted = await request.post(`${API}/items`, {
    headers: authHeader(poster),
    data: {
      title: `Black ${token}`,
      description: "Dell 65W laptop charger",
      category: "Charger",
      location: "Library",
      status: "found",
    },
  });
  expect(posted.ok(), await posted.text()).toBeTruthy();

  // The alert appears in the watcher's Activity page
  await expect(async () => {
    await page.goto("/my-activity");
    await page.getByRole("button", { name: /^Alerts/ }).click();
    await expect(page.getByText(`Black ${token}`)).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });

  await expect(page.getByText("New", { exact: true })).toBeVisible();

  await context.close();
});