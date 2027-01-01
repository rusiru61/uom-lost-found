import { expect, test } from "@playwright/test";

import { API, authHeader, createAccount, newUser, openAs, unique } from "./helpers";

test("something is borrowed and returned", async ({ browser, request }) => {
  const owner = await createAccount(request);
  const borrower = await createAccount(request, newUser("Borrower"));

  const listed = await request.post(`${API}/listings`, {
    headers: authHeader(owner),
    data: {
      title: `Calculator ${unique("c")}`,
      description: "Casio, works well",
      category: "Calculators",
      condition: "good",
      price: 0,
      location: "Library",
      kind: "lend",
    },
  });
  expect(listed.ok(), await listed.text()).toBeTruthy();
  const { listing_id: listingId } = await listed.json();
  const path = `/marketplace/${listingId}`;

  const borrowing = await openAs(browser, borrower);
  await borrowing.page.goto(path);
  await borrowing.page.getByRole("button", { name: "Ask to borrow" }).click();
  await expect(borrowing.page.getByText("Waiting for the owner")).toBeVisible();

  const lending = await openAs(browser, owner);
  await lending.page.goto(path);
  await lending.page.getByRole("button", { name: "Approve" }).click();
  await lending.page.getByRole("button", { name: "Mark as handed over" }).click();
  await expect(lending.page.getByRole("button", { name: "Confirm return" })).toBeVisible();

  await borrowing.page.reload();
  await borrowing.page.getByRole("button", { name: "I've returned it" }).click();
  await expect(borrowing.page.getByText("Waiting for the owner to confirm")).toBeVisible();

  await lending.page.reload();
  await lending.page.getByRole("button", { name: "Confirm return" }).click();
  await expect(lending.page.getByText("No requests yet.")).toBeVisible();

  await borrowing.context.close();
  await lending.context.close();
});