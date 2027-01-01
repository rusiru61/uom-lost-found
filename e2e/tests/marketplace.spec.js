import { expect, test } from "@playwright/test";

import { createAccount, openAs, unique } from "./helpers";

test("a buyer messages a seller about a listing and they chat", async ({ browser, request }) => {
  const seller = await createAccount(request);
  const buyer = await createAccount(request);
  const token = unique("calc");
  const title = `Calculator ${token}`;

  const sellerWindow = await openAs(browser, seller);
  const buyerWindow = await openAs(browser, buyer);
  const sellerPage = sellerWindow.page;
  const buyerPage = buyerWindow.page;

  // The seller lists a calculator
  await sellerPage.goto("/marketplace/new");
  await sellerPage.getByLabel("Title", { exact: true }).fill(title);
  await sellerPage.getByLabel("Description", { exact: true }).fill("Barely used, includes the cover");
  await sellerPage.getByLabel("Price (Rs)").fill("3200");
  await sellerPage.getByRole("button", { name: "Post listing" }).click();
  await expect(sellerPage.getByRole("heading", { name: title })).toBeVisible();
  await expect(sellerPage.getByText("Rs 3,200")).toBeVisible();

  // The buyer finds it by searching and messages the seller
  await buyerPage.goto("/marketplace");
  await buyerPage.getByLabel("Search listings").fill(token);
  await buyerPage.getByRole("button", { name: "Search", exact: true }).click();
  await buyerPage.getByRole("link", { name: new RegExp(title) }).click();
  await expect(buyerPage.getByRole("heading", { name: "Message the seller" })).toBeVisible();

  await buyerPage.getByLabel(/Message to/).fill("Is the price negotiable?");
  await buyerPage.getByRole("button", { name: "Send message" }).click();
  await expect(buyerPage).toHaveURL(/\/messages\//);
  await expect(buyerPage.getByText("Is the price negotiable?")).toBeVisible();

  // The seller finds the conversation in the inbox and replies
  await sellerPage.goto("/messages");
  await sellerPage.getByRole("link", { name: new RegExp(title) }).click();
  await expect(sellerPage.getByText("Is the price negotiable?")).toBeVisible();
  // The seller has the chat open, so the buyer is told it was seen
  await expect(buyerPage.getByText("Seen", { exact: true })).toBeVisible();
  await expect(sellerPage.getByText("Live", { exact: true })).toBeVisible();
  await expect(buyerPage.getByText("Live", { exact: true })).toBeVisible();

  await sellerPage.getByRole("textbox", { name: "Write a message" }).fill("Yes, Rs 3,000 works");
  await expect(buyerPage.getByText(/is typing/)).toBeVisible();
  await sellerPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(buyerPage.getByText("Yes, Rs 3,000 works")).toBeVisible();

  await sellerWindow.context.close();
  await buyerWindow.context.close();
});