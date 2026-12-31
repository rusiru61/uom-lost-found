import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { login } from "../../api/auth";
import { renderWithProviders } from "../../test/render";
import LoginForm from "./LoginForm";

vi.mock("../../api/auth", () => ({ login: vi.fn(), resendVerification: vi.fn() }));

async function submitAndGet403(detail) {
  login.mockRejectedValue({ response: { status: 403, data: { detail } } });
  const user = userEvent.setup();
  renderWithProviders(<LoginForm active onSwitch={() => {}} />);

  await user.type(screen.getByLabelText("Email"), "someone@example.com");
  await user.type(screen.getByLabelText("Password"), "Password123");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(detail);
}

const resendButton = () =>
  screen.queryByRole("button", { name: "Resend verification email" });

describe("LoginForm", () => {
  it("offers a new link to an unverified account", async () => {
    await submitAndGet403("Verify your email first. Check your inbox for the link.");

    expect(resendButton()).toBeInTheDocument();
  });

  it("does not offer a new link to a suspended account", async () => {
    await submitAndGet403("This account is suspended. Reason: Spam");

    expect(resendButton()).not.toBeInTheDocument();
  });
});