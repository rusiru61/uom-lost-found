import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getMyData } from "../api/profile";
import { renderWithProviders } from "../test/render";
import DataExport from "./DataExport";

vi.mock("../api/profile", () => ({ getMyData: vi.fn() }));

describe("DataExport", () => {
  it("saves the data as a file", async () => {
    getMyData.mockResolvedValue({ profile: { name: "Nimal" } });
    URL.createObjectURL = vi.fn(() => "blob:data");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const user = userEvent.setup();
    renderWithProviders(<DataExport />);

    await user.click(screen.getByRole("button", { name: "Download my data" }));

    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:data");
    click.mockRestore();
  });
});