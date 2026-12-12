import { describe, expect, it } from "vitest";
import { dashboardOrigin, originFromState, vehicleOrigin } from "./problemOrigin";

describe("originFromState", () => {
  it("relit l'origine transmise par le lien", () => {
    expect(originFromState({ origin: vehicleOrigin("v1") })).toEqual({ to: "/vehicles/v1", label: "Fiche du véhicule" });
  });

  it("retombe sur le tableau de bord sans état ou avec un état inattendu", () => {
    expect(originFromState(null)).toEqual(dashboardOrigin);
    expect(originFromState({ origin: { to: 3 } })).toEqual(dashboardOrigin);
  });
});
