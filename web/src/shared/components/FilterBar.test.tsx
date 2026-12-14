import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FilterBar from "./FilterBar";

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe("FilterBar", () => {
  it("affiche les filtres à la suite sur grand écran, sans bouton", () => {
    mockMatchMedia(false);
    render(<FilterBar activeCount={2}><input aria-label="Statut" /></FilterBar>);
    expect(screen.getByLabelText("Statut")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Filtres/ })).not.toBeInTheDocument();
  });

  it("replie les filtres en mobile sous « Filtres (n) » et garde le champ principal visible", () => {
    mockMatchMedia(true);
    render(
      <FilterBar activeCount={2} primary={<input aria-label="Rechercher" />}>
        <input aria-label="Statut" />
      </FilterBar>,
    );
    const toggle = screen.getByRole("button", { name: "Filtres (2)" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByLabelText("Rechercher")).toBeVisible();
    expect(screen.getByLabelText("Statut", { selector: "input" })).not.toBeVisible();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Statut")).toBeVisible();
  });
});
