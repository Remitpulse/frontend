import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Landing from "./Landing.js";
import { ramp, window4 } from "./engine.js";

vi.mock("../api/resources.js", () => ({
  fetchRegistryStatus: vi.fn().mockResolvedValue({ resourceCount: 2 }),
}));

beforeAll(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  // Reduced motion: the still version of the opening is rendered.
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});

describe("Landing", () => {
  it("tells the whole buying story without motion", () => {
    render(<Landing />);
    for (const name of ["Choose a resource.", "Pay the creator.", "It unlocks."]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("button", { name: "Get started" }).length).toBeGreaterThan(1);
    expect(screen.getByText(/not real money/)).toBeInTheDocument();
  });

  it("shows what a price would bring the creator", () => {
    render(<Landing />);
    fireEvent.change(screen.getByRole("slider", { name: "Try a price" }), {
      target: { value: "4" },
    });
    const total = screen.getByText(/20 sales would bring you/);
    expect(within(total).getByText("80.00")).toBeInTheDocument();
  });

  it("switches language", async () => {
    render(<Landing />);
    await userEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(await screen.findByRole("heading", { name: "Un pago lo abre." })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "English" }));
  });
});

describe("timeline helpers", () => {
  it("holds outside its range", () => {
    expect(ramp(0, 1, 2)).toBe(0);
    expect(ramp(3, 1, 2)).toBe(1);
    expect(window4(1.5, 0, 1, 2, 3)).toBe(1);
    expect(window4(4, 0, 1, 2, 3)).toBe(0);
  });
});
