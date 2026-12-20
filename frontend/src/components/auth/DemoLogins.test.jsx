import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { login } from "../../api/auth";
import { makeToken } from "../../test/helpers";
import { renderWithProviders } from "../../test/render";
import DemoLogins from "./DemoLogins";

vi.mock("../../api/auth", () => ({ login: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("DemoLogins", () => {
  it("is hidden unless demo mode is on", () => {
    vi.stubEnv("VITE_DEMO_LOGINS", "false");
    renderWithProviders(<DemoLogins />);

    expect(screen.queryByText("Just looking around?")).not.toBeInTheDocument();
  });

  it("offers the demo accounts when demo mode is on", () => {
    vi.stubEnv("VITE_DEMO_LOGINS", "true");
    renderWithProviders(<DemoLogins />);

    expect(
      screen.getByRole("button", { name: "Log in as Nimal (finder)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log in as Kasun (owner)" })
    ).toBeInTheDocument();
  });

  it("logs in with one click", async () => {
    vi.stubEnv("VITE_DEMO_LOGINS", "true");
    const token = makeToken("demo-finder");
    login.mockResolvedValue({ access_token: token });
    const user = userEvent.setup();
    renderWithProviders(<DemoLogins />);

    await user.click(screen.getByRole("button", { name: "Log in as Nimal (finder)" }));

    expect(login).toHaveBeenCalledWith({
      email: "demo.finder@example.com",
      password: "DemoPass123",
    });
    expect(localStorage.getItem("access_token")).toBe(token);
  });
});