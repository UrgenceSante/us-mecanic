import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TabPanel from "./TabPanel";
import { tabId, tabPanelId } from "./tabIds";

describe("TabPanel", () => {
  it("relie le panneau actif à son onglet", () => {
    render(
      <TabPanel idPrefix="vues" value="a" current="a">
        Contenu A
      </TabPanel>,
    );
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("id", tabPanelId("vues", "a"));
    expect(panel).toHaveAttribute("aria-labelledby", tabId("vues", "a"));
    expect(panel).toHaveTextContent("Contenu A");
  });

  it("ne rend pas le contenu d'un panneau inactif", () => {
    render(
      <TabPanel idPrefix="vues" value="b" current="a">
        Contenu B
      </TabPanel>,
    );
    expect(screen.queryByText("Contenu B")).not.toBeInTheDocument();
  });
});
