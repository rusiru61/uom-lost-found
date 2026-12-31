import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ChatBox from "./ChatBox";

const at = "2026-01-05T10:00:00+00:00";
const messages = [
  { id: "a1", sender_id: "me", text: "First", created_at: at },
  { id: "a2", sender_id: "me", text: "Second", created_at: at },
  { id: "a3", sender_id: "them", text: "Reply", created_at: at },
];

function renderChat(extra) {
  const chat = {
    access: "allowed",
    messages,
    hasMore: false,
    connection: "live",
    loadingOlder: false,
    markRead: vi.fn().mockResolvedValue(undefined),
    ...extra,
  };
  renderWithProviders(<ChatBox chat={chat} />);
  return chat;
}

describe("ChatBox read receipts", () => {
  beforeEach(() => localStorage.setItem("access_token", makeToken("me")));

  it("says Seen once, under your last message", () => {
    renderChat({ otherReadId: "a2" });

    expect(screen.getAllByText("Seen")).toHaveLength(1);
    expect(screen.getByText("Second").closest("li")).toHaveTextContent("Seen");
  });

  it("says nothing while your last message is unread", () => {
    renderChat({ otherReadId: "a1" });

    expect(screen.queryByText("Seen")).not.toBeInTheDocument();
  });

  it("marks the other person's latest message as read", () => {
    const chat = renderChat();

    expect(chat.markRead).toHaveBeenCalledWith("a3");
  });

  it("marks nothing while the tab is hidden", () => {
    const hidden = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");

    const chat = renderChat();

    expect(chat.markRead).not.toHaveBeenCalled();
    hidden.mockRestore();
  });
});