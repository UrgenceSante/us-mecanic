import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { adminNavItems } from "../../../pages/layout/navigationConfig";
import AdminHomePage from "./AdminHomePage";

describe("AdminHomePage", () => {
  it("propose une carte-lien par page d'administration, avec sa description", () => {
    render(
      <MemoryRouter>
        <AdminHomePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Administration" })).toBeInTheDocument();
    for (const item of adminNavItems) {
      const link = screen.getByRole("link", { name: new RegExp(`^${item.label}`) });
      expect(link).toHaveAttribute("href", item.to);
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(adminNavItems.length);
  });
});
