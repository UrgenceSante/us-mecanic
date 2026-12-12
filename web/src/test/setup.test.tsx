import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import FrenchDateField from "../shared/components/FrenchDateField";

describe("render de test", () => {
  it("garde le provider de dates quand le test fournit son propre wrapper", () => {
    const Custom = ({ children }: { children: ReactNode }) => <section aria-label="perso">{children}</section>;
    render(<FrenchDateField label="Jour" value="2026-05-01" onChange={() => undefined} />, { wrapper: Custom });
    expect(screen.getByRole("region", { name: "perso" })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Jour").length).toBeGreaterThan(0);
  });
});
