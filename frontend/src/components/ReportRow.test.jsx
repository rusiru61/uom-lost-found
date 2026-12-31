import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  banUser,
  dismissReport,
  removeItem,
  restoreContent,
  removeMessage,
} from "../api/admin";
import { renderWithProviders } from "../test/render";
import ReportRow from "./ReportRow";

vi.mock("../api/admin", () => ({
  dismissReport: vi.fn(),
  removeItem: vi.fn(),
  removeComment: vi.fn(),
  removeListing: vi.fn(),
  restoreContent: vi.fn(),
  banUser: vi.fn(),
  removeMessage: vi.fn(),
}));

const report = {
  id: "r1",
  target_type: "item",
  target_id: "i1",
  item_id: "i1",
  reason: "scam",
  details: "Looks fake",
  status: "open",
  created_at: "2026-01-05T10:00:00+00:00",
  reporter_name: "Nimal",
  target: { title: "Free iPhone", text: null, image_url: null, item_status: "found" },
};

describe("ReportRow", () => {
  it("shows what was reported and why", () => {
    renderWithProviders(<ReportRow report={report} onChanged={() => {}} />);

    expect(screen.getByText("Looks like a scam")).toBeInTheDocument();
    expect(screen.getByText("Free iPhone")).toBeInTheDocument();
    expect(screen.getByText("Looks fake")).toBeInTheDocument();
    expect(screen.getByText(/Nimal/)).toBeInTheDocument();
  });

  it("dismisses a report and tells the page to refresh", async () => {
    dismissReport.mockResolvedValue({});
    const onChanged = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<ReportRow report={report} onChanged={onChanged} />);

    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(dismissReport).toHaveBeenCalledWith("r1");
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("asks for confirmation before removing an item", async () => {
    removeItem.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ReportRow report={report} onChanged={() => {}} />);

    await user.click(screen.getByRole("button", { name: "Remove item" }));
    expect(removeItem).not.toHaveBeenCalled();
    expect(screen.getByText(/can't be undone/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Yes, remove" }));

    expect(removeItem).toHaveBeenCalledWith("i1");
  });

  it("offers no actions on a report that was already handled", () => {
    renderWithProviders(
      <ReportRow report={{ ...report, status: "dismissed" }} onChanged={() => {}} />
    );

    expect(screen.queryByRole("button", { name: "Dismiss" })).not.toBeInTheDocument();
  });

  it("only offers dismissing when the content is already gone", () => {
    renderWithProviders(
      <ReportRow report={{ ...report, target: null }} onChanged={() => {}} />
    );

    expect(screen.getByText("This content was already removed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove item" })
    ).not.toBeInTheDocument();
  });

  it("restores content that reports have hidden", async () => {
    restoreContent.mockResolvedValue({});
    const user = userEvent.setup();
    const hidden = { ...report, target: { ...report.target, hidden: true } };
    renderWithProviders(<ReportRow report={hidden} onChanged={() => {}} />);

    await user.click(screen.getByRole("button", { name: "Restore" }));

    expect(restoreContent).toHaveBeenCalledWith("item", "i1");
  });

  it("can ban the author of the reported content", async () => {
    banUser.mockResolvedValue({});
    const user = userEvent.setup();
    const owned = { ...report, target: { ...report.target, owner_id: "u9" } };
    renderWithProviders(<ReportRow report={owned} onChanged={() => {}} />);

    await user.click(screen.getByRole("button", { name: "Ban author" }));
    await user.type(screen.getByLabelText("Reason for the ban"), "Scam posts");
    await user.click(screen.getByRole("button", { name: "Confirm ban" }));

    expect(banUser).toHaveBeenCalledWith("u9", "Scam posts");
  });

  it("removes a reported chat message without linking to the chat", async () => {
    removeMessage.mockResolvedValue({});
    const user = userEvent.setup();
    const reported = {
      ...report,
      target_type: "message",
      target_id: "m1",
      target: { text: "Pay me first", owner_id: "u9" },
    };
    renderWithProviders(<ReportRow report={reported} onChanged={() => {}} />);

    expect(screen.getByText("Pay me first")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove message" }));
    await user.click(screen.getByRole("button", { name: "Yes, remove" }));

    expect(removeMessage).toHaveBeenCalledWith("m1");
  });
});