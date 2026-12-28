import { expect } from "@playwright/test";

export const API = process.env.E2E_API_URL || "http://127.0.0.1:8100";

let counter = 0;

/** A short word that's different every time, so tests never collide with older data. */
export function unique(prefix = "x") {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`;
}

export function newUser(name = "E2E User") {
  return { name, email: `${unique("user")}@example.com`, password: "Password123" };
}

/** Creates an account through the API and logs it in. */
export async function createAccount(request, user = newUser()) {
  const signUp = await request.post(`${API}/auth/register`, { data: user });
  expect(signUp.ok(), await signUp.text()).toBeTruthy();

  const login = await request.post(`${API}/auth/login`, {
    data: { email: user.email, password: user.password },
  });
  expect(login.ok(), await login.text()).toBeTruthy();

  return { user, tokens: await login.json() };
}

export const authHeader = (account) => ({
  Authorization: `Bearer ${account.tokens.access_token}`,
});

/** A separate browser window that is already logged in as this account. */
export async function openAs(browser, account) {
  const context = await browser.newContext();

  await context.addInitScript(({ access, refresh }) => {
    if (!localStorage.getItem("access_token")) {
      localStorage.setItem("access_token", access);
      localStorage.setItem("refresh_token", refresh);
    }
  }, { access: account.tokens.access_token, refresh: account.tokens.refresh_token });

  return { context, page: await context.newPage() };
}