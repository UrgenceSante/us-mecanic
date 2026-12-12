import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, vi } from "vitest";

// Sans les globals vitest, Testing Library ne démonte pas les rendus entre deux tests.
afterEach(() => cleanup());

// En production, `FrenchLocalizationProvider` est à la racine (main.tsx) : les rendus de test l'emploient aussi.
vi.mock("@testing-library/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@testing-library/react")>();
  const { default: FrenchLocalizationProvider } = await import("../shared/dates/FrenchLocalizationProvider");
  return {
    ...actual,
    render: (ui: Parameters<typeof actual.render>[0], options?: Parameters<typeof actual.render>[1]) => {
      // Un wrapper fourni par le test (ex. QueryClientProvider) s'imbrique dans le provider de dates, il ne le remplace pas.
      const Custom = options?.wrapper;
      const wrapper = Custom
        ? ({ children }: { children?: ReactNode }) =>
            createElement(FrenchLocalizationProvider, null, createElement(Custom, null, children))
        : FrenchLocalizationProvider;
      return actual.render(ui, { ...options, wrapper });
    },
  };
});
