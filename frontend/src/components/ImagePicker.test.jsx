import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ImagePicker from "./ImagePicker";

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

// applyAccept is off, so the picker's own checks are what get tested
const setup = () => userEvent.setup({ applyAccept: false });
const input = () => screen.getByLabelText("Photo (optional)");
const photo = (name, type, size = 1024) =>
  new File([new Uint8Array(size)], name, { type });

describe("ImagePicker", () => {
  it("previews a JPEG and hands it to the form", async () => {
    const onChange = vi.fn();
    const user = setup();
    render(<ImagePicker onChange={onChange} />);
    const file = photo("wallet.jpg", "image/jpeg");

    await user.upload(input(), file);

    expect(onChange).toHaveBeenCalledWith(file);
    expect(screen.getByRole("img", { name: "Item photo" })).toHaveAttribute(
      "src",
      "blob:preview"
    );
  });

  it("rejects files that aren't photos", async () => {
    const onChange = vi.fn();
    const user = setup();
    render(<ImagePicker onChange={onChange} />);

    await user.upload(input(), photo("notes.txt", "text/plain"));

    expect(screen.getByText("Use a JPEG, PNG, WebP or HEIC photo.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("rejects photos over the size limit", async () => {
    const onChange = vi.fn();
    const user = setup();
    render(<ImagePicker onChange={onChange} />);

    await user.upload(input(), photo("big.jpg", "image/jpeg", 5 * 1024 * 1024 + 1));

    expect(screen.getByText("Image must be smaller than 5 MB.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("accepts an iPhone photo even when the system reports no file type", async () => {
    const onChange = vi.fn();
    const user = setup();
    render(<ImagePicker onChange={onChange} />);
    const file = photo("IMG_0001.HEIC", "");

    await user.upload(input(), file);

    expect(onChange).toHaveBeenCalledWith(file);
    expect(screen.getByText(/HEIC photo selected/)).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("lets you take the photo back out", async () => {
    const onChange = vi.fn();
    const user = setup();
    render(<ImagePicker onChange={onChange} />);

    await user.upload(input(), photo("wallet.jpg", "image/jpeg"));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});