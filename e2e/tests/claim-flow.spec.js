import { expect, test } from "@playwright/test";

import { createAccount, openAs, unique } from "./helpers";

test("a claim is approved, then both people arrange the handover and chat live", async ({
  browser,
  request,
}) => {
  const finder = await createAccount(request);
  const owner = await createAccount(request);
  const title = `Black wallet ${unique("w")}`;
  const question = "Which store's card is in the front slot?";

  const finderWindow = await openAs(browser, finder);
  const ownerWindow = await openAs(browser, owner);
  const finderPage = finderWindow.page;
  const ownerPage = ownerWindow.page;

  // The finder posts a found item with a private question
  await finderPage.goto("/create-item");
  await finderPage.getByRole("button", { name: "I found something" }).click();
  await finderPage.getByLabel("Title", { exact: true }).fill(title);
  await finderPage.getByLabel("Description", { exact: true }).fill("Found near the E1 entrance");
  await finderPage.getByLabel("Verification question (optional)").fill(question);
  await finderPage.getByRole("button", { name: "Post item" }).click();
  await expect(finderPage.getByRole("heading", { name: title })).toBeVisible();
  const itemUrl = finderPage.url();

  // The owner proves it's theirs
  await ownerPage.goto(itemUrl);
  await ownerPage.getByLabel("Proof of ownership").fill("It has a store card and a bus ticket inside");
  await ownerPage.getByLabel(question).fill("Keells");
  await ownerPage.getByRole("button", { name: "Send claim" }).click();
  await expect(ownerPage.getByRole("heading", { name: "Claim sent" })).toBeVisible();

  // The finder sees the claim and the answer, and approves it
  await finderPage.reload();
  await expect(finderPage.getByText("Keells")).toBeVisible();
  await finderPage.getByRole("button", { name: "Approve" }).click();
  await expect(finderPage.getByRole("heading", { name: "Arrange the handover" })).toBeVisible();

  // The owner now gets the handover card and the chat
  await ownerPage.reload();
  await expect(ownerPage.getByRole("heading", { name: "Arrange the handover" })).toBeVisible();
  await expect(ownerPage.getByText("Live", { exact: true })).toBeVisible();
  await expect(finderPage.getByText("Live", { exact: true })).toBeVisible();

  // Messages arrive without reloading, in both directions
  await finderPage.getByRole("textbox", { name: "Write a message" }).fill("I'm at the E1 canteen entrance");
  await finderPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(ownerPage.getByText("I'm at the E1 canteen entrance")).toBeVisible();

  await ownerPage.getByRole("textbox", { name: "Write a message" }).fill("On my way, two minutes");
  await ownerPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(finderPage.getByText("On my way, two minutes")).toBeVisible();

  await finderWindow.context.close();
  await ownerWindow.context.close();
});