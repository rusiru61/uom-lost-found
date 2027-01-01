import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../test/render";
import ChatBox from "./ChatBox";

const chat = {
  access: "allowed",
  messages: [],
  hasMore: false,
  connection: "live",
  loadingOlder: false,
};

describe("ChatBox moderation", () => {
  it("offers no options on a removed message", () => {
    const messages = [
      {
        id: "1",
        sender_id: "them",
        text: "Message removed",
        removed: true,
        created_at: "2026-01-05T10:00:00+00:00",
      },
    ];
    renderWithProviders(<ChatBox chat={{ ...chat, messages }} />);

    expect(screen.getByText("Message removed")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Message options" })
    ).not.toBeInTheDocument();
  });

  it("replaces the message box when the other account is suspended", () => {
    renderWithProviders(<ChatBox chat={{ ...chat, suspended: true }} />);

    expect(screen.getByText(/This account is no longer available/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});