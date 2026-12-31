import { expect, test } from "@playwright/test";

import { API, authHeader, createAccount, newUser, openAs, unique } from "./helpers";

// Must match ADMIN_EMAILS in playwright.config.js
const ADMIN = { name: "E2E Admin", email: "e2e.admin@example.com", password: "Password123" };

/** The admin account stays in the database between runs, so it may already exist. */
async function logInAdmin(request) {
  await request.post(`${API}/auth/register`, { data: ADMIN });
  const login = await request.post(`${API}/auth/login`, {
    data: { email: ADMIN.email, password: ADMIN.password },
  });
  expect(login.ok(), await login.text()).toBeTruthy();
  return { user: ADMIN, tokens: await login.json() };
}

test("reports hide an item and an admin restores it", async ({ browser, page, request }) => {
  const owner = await createAccount(request);
  const title = `Umbrella ${unique("u")}`;

  const posted = await request.post(`${API}/items`, {
    headers: authHeader(owner),
    data: {
      title,
      description: "Blue, left near the gate",
      category: "Other",
      location: "Library",
      status: "found",
    },
  });
  expect(posted.ok(), await posted.text()).toBeTruthy();
  const { item_id: itemId } = await posted.json();

  for (let i = 0; i < 3; i += 1) {
    const reporter = await createAccount(request, newUser(`Reporter ${i}`));
    const report = await request.post(`${API}/items/${itemId}/report`, {
      headers: authHeader(reporter),
      data: { reason: "spam" },
    });
    expect(report.ok(), await report.text()).toBeTruthy();
  }

  // A visitor can't see it, but its owner can and is told why
  await page.goto(`/items/${itemId}`);
  await expect(page.getByRole("heading", { name: "Item not found" })).toBeVisible();

  const ownerWindow = await openAs(browser, owner);
  await ownerWindow.page.goto(`/items/${itemId}`);
  await expect(ownerWindow.page.getByText(/Hidden while an admin checks it/)).toBeVisible();

  const adminWindow = await openAs(browser, await logInAdmin(request));
  await adminWindow.page.goto("/admin");
  const row = adminWindow.page.getByRole("listitem").filter({ hasText: title }).first();
  await row.getByRole("button", { name: "Restore" }).click();
  await expect(adminWindow.page.getByText("Content restored")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await ownerWindow.context.close();
  await adminWindow.context.close();
});

test("an admin bans someone, who is told why at login", async ({ browser, page, request }) => {
  const troll = await createAccount(request, newUser(unique("Troll")));

  const adminWindow = await openAs(browser, await logInAdmin(request));
  const admin = adminWindow.page;
  await admin.goto("/admin");
  await admin.getByRole("button", { name: "Users" }).click();
  await admin.getByLabel("Search by name or email").fill(troll.user.email);
  await admin.getByRole("button", { name: "Search", exact: true }).click();

  const row = admin.getByRole("listitem").filter({ hasText: troll.user.email });
  await row.getByRole("button", { name: "Ban" }).click();
  await row.getByLabel("Reason for the ban").fill("Posting scam listings");
  await row.getByRole("button", { name: "Confirm ban" }).click();
  await expect(row.getByRole("button", { name: "Unban" })).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(troll.user.email);
  await page.getByLabel("Password", { exact: true }).fill(troll.user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toContainText("Posting scam listings");

  await adminWindow.context.close();
});

test("a chat message is reported and removed", async ({ browser, request }) => {
  const seller = await createAccount(request);
  const buyer = await createAccount(request);
  const text = `Send money first ${unique("m")}`;

  const listed = await request.post(`${API}/listings`, {
    headers: authHeader(seller),
    data: {
      title: `Lamp ${unique("l")}`,
      description: "Desk lamp in good shape",
      location: "Hostel",
      price: 500,
      category: "Other",
      condition: "good",
    },
  });
  expect(listed.ok(), await listed.text()).toBeTruthy();
  const { listing_id: listingId } = await listed.json();

  const started = await request.post(`${API}/listings/${listingId}/conversations`, {
    headers: authHeader(buyer),
    data: { text },
  });
  expect(started.ok(), await started.text()).toBeTruthy();
  const { conversation_id: conversationId } = await started.json();

  const sellerWindow = await openAs(browser, seller);
  const sellerPage = sellerWindow.page;
  await sellerPage.goto(`/messages/${conversationId}`);
  await sellerPage.getByText(text).hover();
  await sellerPage.getByRole("button", { name: "Message options" }).click();
  await sellerPage.getByRole("button", { name: "Report", exact: true }).click();
  await sellerPage.getByRole("button", { name: "Send report" }).click();
  await expect(sellerPage.getByText("Thanks, your report was sent.")).toBeVisible();

  const adminWindow = await openAs(browser, await logInAdmin(request));
  await adminWindow.page.goto("/admin");
  const row = adminWindow.page.getByRole("listitem").filter({ hasText: text });
  await row.getByRole("button", { name: "Remove message" }).click();
  await row.getByRole("button", { name: "Yes, remove" }).click();

  // The open chat changes without a reload
  await expect(sellerPage.getByText("Message removed", { exact: true })).toBeVisible();

  await sellerWindow.context.close();
  await adminWindow.context.close();
});