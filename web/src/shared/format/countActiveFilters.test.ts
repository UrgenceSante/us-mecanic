import { describe, expect, it } from "vitest";
import { countActiveFilters } from "./countActiveFilters";

describe("countActiveFilters", () => {
  it("ne compte que les valeurs renseignées", () => {
    expect(countActiveFilters({ a: "", b: "x", c: undefined, d: "y" })).toBe(2);
    expect(countActiveFilters({})).toBe(0);
  });
});
