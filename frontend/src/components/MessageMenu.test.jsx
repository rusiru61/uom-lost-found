import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { reportMessage } from "../api/chat";
import { renderWithProviders } from "../test/render";
import MessageMenu from "./MessageMenu";

vi.mock("../api/chat", () => ({ reportMessage: vi.fn() }));

const message = { id: "m1", text: "Meet at the gate" };

async function openMenu(mine) {
  const user = userEvent.setup();
  renderWithProviders(<MessageMenu message={message} mine={mine} />);
  await user.click(screen.getByRole("button", { name: "Message options" }));
  return user;
}

describe("MessageMenu", () => {
  it("copies the message", async () => {
    const user = await openMenu(true);
    const write = vi.spyOn(navigator.clipboard, "writeText");

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(write).toHaveBeenCalledWith("Meet at the gate");
  });

  it("offers no report on your own message", async () => {
    await openMenu(true);

    expect(screen.queryByRole("button", { name: "Report" })).not.toBeInTheDocument();
  });

  it("reports the other person's message", async () => {
    reportMessage.mockResolvedValue({});
    const user = await openMenu(false);

    await user.click(screen.getByRole("button", { name: "Report" }));
    expect(screen.getByText(/Admins see only this message/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(reportMessage).toHaveBeenCalledWith("m1", expect.objectContaining({ details: null }));
  });
});