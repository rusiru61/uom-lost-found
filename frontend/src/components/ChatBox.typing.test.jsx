import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "../test/render";
import ChatBox from "./ChatBox";

const chat = {
  access: "allowed",
  messages: [],
  hasMore: false,
  connection: "live",
  loadingOlder: false,
};

describe("ChatBox typing", () => {
  it("says who is typing", () => {
    renderWithProviders(<ChatBox chat={{ ...chat, typingName: "Kasun" }} />);

    expect(screen.getByText("Kasun is typing...")).toBeInTheDocument();
  });

  it("reports that you are typing", async () => {
    const notifyTyping = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<ChatBox chat={{ ...chat, notifyTyping }} />);

    await user.type(screen.getByRole("textbox", { name: "Write a message" }), "Hi");

    expect(notifyTyping).toHaveBeenCalled();
  });
});