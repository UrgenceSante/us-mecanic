import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DeadlineTypeCards from "./DeadlineTypeCards";

const base = {
  defaultIntervalMonths: 12,
  defaultIntervalKm: null,
  dueSoonDays: null,
  dueSoonKm: null,
  isOneOff: false,
};
const active = { ...base, id: "t1", name: "Agrément ARS", isActive: true };
const inactive = { ...base, id: "t2", name: "Ancien contrôle", isActive: false };

function renderCards(reactivating = false, onReactivate = vi.fn()) {
  render(
    <DeadlineTypeCards
      types={[active, inactive]}
      deactivating={false}
      onEdit={vi.fn()}
      onAssign={vi.fn()}
      onDeactivate={vi.fn()}
      reactivating={reactivating}
      onReactivate={onReactivate}
    />,
  );
}

describe("DeadlineTypeCards", () => {
  it("propose « Réactiver » seulement sur les types désactivés", () => {
    const onReactivate = vi.fn();
    renderCards(false, onReactivate);

    expect(screen.queryByRole("button", { name: "Réactiver Agrément ARS" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réactiver Ancien contrôle" }));
    expect(onReactivate).toHaveBeenCalledWith(inactive);
  });

  it("désactive « Réactiver » pendant la mutation", () => {
    renderCards(true);

    expect(screen.getByRole("button", { name: "Réactiver Ancien contrôle" })).toBeDisabled();
  });
});
