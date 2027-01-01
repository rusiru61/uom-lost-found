import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renewItem } from "../api/items";
import { renderWithProviders } from "../test/render";
import RenewNotice from "./RenewNotice";

vi.mock("../api/items", () => ({ renewItem: vi.fn() }));

function renderNotice(item, onRenewed = () => {}) {
  renderWithProviders(<RenewNotice item={item} onRenewed={onRenewed} />);
}

describe("RenewNotice", () => {
  it("renews an item that is about to be archived", async () => {
    renewItem.mockResolvedValue({ id: "i1" });
    const onRenewed = vi.fn();
    const user = userEvent.setup();
    renderNotice({ id: "i1", archive_on: "2026-03-05T10:00:00+00:00" }, onRenewed);

    expect(screen.getByText(/Will be archived on/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Renew" }));

    expect(renewItem).toHaveBeenCalledWith("i1");
    expect(onRenewed).toHaveBeenCalledWith({ id: "i1" });
  });

  it("explains what archived means", () => {
    renderNotice({ id: "i1", archived: true });

    expect(screen.getByText(/no longer appears in Browse/)).toBeInTheDocument();
  });

  it("stays out of the way otherwise", () => {
    renderNotice({ id: "i1", archived: false, archive_on: null });

    expect(screen.queryByRole("button", { name: "Renew" })).not.toBeInTheDocument();
  });
});