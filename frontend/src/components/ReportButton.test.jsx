import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "../test/render";
import ReportButton from "./ReportButton";

describe("ReportButton", () => {
  it("sends the chosen reason and details, then says thanks", async () => {
    const send = vi.fn().mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ReportButton send={send} label="Report this item" />);

    await user.click(screen.getByRole("button", { name: "Report this item" }));
    await user.selectOptions(screen.getByLabelText("Reason"), "scam");
    await user.type(screen.getByLabelText("Details (optional)"), "Fake listing");
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(send).toHaveBeenCalledWith({ reason: "scam", details: "Fake listing" });
    expect(
      await screen.findByText("Thanks, your report was sent.")
    ).toBeInTheDocument();
  });

  it("sends no details when the box is left empty", async () => {
    const send = vi.fn().mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ReportButton send={send} />);

    await user.click(screen.getByRole("button", { name: "Report" }));
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(send).toHaveBeenCalledWith({ reason: "spam", details: null });
  });

  it("shows the server's reason and keeps the form when sending fails", async () => {
    const send = vi.fn().mockRejectedValue({
      response: { data: { detail: "You already reported this." } },
    });
    const user = userEvent.setup();
    renderWithProviders(<ReportButton send={send} />);

    await user.click(screen.getByRole("button", { name: "Report" }));
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(await screen.findByText("You already reported this.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send report" })).toBeInTheDocument();
  });
});