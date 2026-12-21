import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ChatBox from "./ChatBox";

function makeChat(overrides = {}) {
  return {
    access: "allowed",
    messages: [],
    hasMore: false,
    connection: "live",
    loadingOlder: false,
    send: vi.fn().mockResolvedValue(undefined),
    loadOlder: vi.fn().mockResolvedValue(undefined),
    reload: vi.fn(),
    ...overrides,
  };
}

describe("ChatBox", () => {
  it("shows nothing to people who aren't in the chat", () => {
    renderWithProviders(<ChatBox chat={makeChat({ access: "denied" })} />);

    expect(screen.queryByRole("heading", { name: "Chat" })).not.toBeInTheDocument();
  });

  it("shows the messages and the connection status", () => {
    localStorage.setItem("access_token", makeToken("me"));
    const messages = [
      { id: "1", sender_id: "me", text: "Is it available?", created_at: "2026-01-05T10:00:00+00:00" },
      { id: "2", sender_id: "them", text: "Yes it is", created_at: "2026-01-05T10:01:00+00:00" },
    ];
    renderWithProviders(<ChatBox chat={makeChat({ messages })} />);

    expect(screen.getByText("Is it available?")).toBeInTheDocument();
    expect(screen.getByText("Yes it is")).toBeInTheDocument();
    expect(screen.getByText("Live")).toBeInTheDocument();
  });

  it("invites you to say hello when the chat is empty", () => {
    renderWithProviders(<ChatBox chat={makeChat()} />);

    expect(screen.getByText(/No messages yet/)).toBeInTheDocument();
  });

  it("sends your message and clears the box", async () => {
    const chat = makeChat();
    const user = userEvent.setup();
    renderWithProviders(<ChatBox chat={chat} />);

    const box = screen.getByRole("textbox", { name: "Write a message" });
    await user.type(box, "Hello there");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(chat.send).toHaveBeenCalledWith("Hello there");
    await waitFor(() => expect(box).toHaveValue(""));
  });

  it("sends on Enter", async () => {
    const chat = makeChat();
    const user = userEvent.setup();
    renderWithProviders(<ChatBox chat={chat} />);

    await user.type(screen.getByRole("textbox", { name: "Write a message" }), "Hi{Enter}");

    expect(chat.send).toHaveBeenCalledWith("Hi");
  });

  it("loads earlier messages on request", async () => {
    const chat = makeChat({
      hasMore: true,
      messages: [
        { id: "1", sender_id: "them", text: "Hi", created_at: "2026-01-05T10:00:00+00:00" },
      ],
    });
    const user = userEvent.setup();
    renderWithProviders(<ChatBox chat={chat} />);

    await user.click(screen.getByRole("button", { name: "Load earlier messages" }));

    expect(chat.loadOlder).toHaveBeenCalledTimes(1);
  });

  it("explains how updates arrive when live delivery is off", () => {
    renderWithProviders(<ChatBox chat={makeChat({ connection: "polling" })} />);

    expect(screen.getByText("Updates every few seconds")).toBeInTheDocument();
  });
});