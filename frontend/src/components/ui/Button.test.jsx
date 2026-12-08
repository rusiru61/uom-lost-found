import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import Button from "./Button";

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("Button", () => {
  it("renders a button that doesn't submit forms by default", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "type",
      "button"
    );
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does nothing when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>
    );

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders a router link when given `to`", () => {
    inRouter(<Button to="/browse">Browse</Button>);

    expect(screen.getByRole("link", { name: "Browse" })).toHaveAttribute(
      "href",
      "/browse"
    );
  });

  it("renders a plain link when given `href`", () => {
    render(<Button href="tel:0771234567">Call</Button>);

    expect(screen.getByRole("link", { name: "Call" })).toHaveAttribute(
      "href",
      "tel:0771234567"
    );
  });
});