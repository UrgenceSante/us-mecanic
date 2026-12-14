import { act, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ResponsiveSnackbarProvider from "./ResponsiveSnackbarProvider";
import { theme } from "../theme";

function Notify() {
  const { enqueueSnackbar } = useSnackbar();
  useEffect(() => {
    enqueueSnackbar("Enregistré", { variant: "success" });
  }, [enqueueSnackbar]);
  return null;
}

function renderWith(mobile: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: mobile, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  }));
  render(
    <ThemeProvider theme={theme}>
      <ResponsiveSnackbarProvider>
        <Notify />
      </ResponsiveSnackbarProvider>
    </ThemeProvider>,
  );
}

function anchor() {
  const style = getComputedStyle(document.querySelector(".notistack-SnackbarContainer")!);
  return { top: style.top, bottom: style.bottom };
}

afterEach(() => vi.unstubAllGlobals());

describe("ResponsiveSnackbarProvider", () => {
  it("annonce le message avec le rôle status", async () => {
    await act(async () => renderWith(false));
    expect(screen.getByRole("status").textContent).toContain("Enregistré");
  });

  it("ancre le message en haut sur mobile", async () => {
    await act(async () => renderWith(true));
    expect(anchor().top).not.toMatch(/^(auto)?$/);
    expect(anchor().bottom).toMatch(/^(auto)?$/);
  });

  it("ancre le message en bas sur grand écran", async () => {
    await act(async () => renderWith(false));
    expect(anchor().bottom).not.toMatch(/^(auto)?$/);
    expect(anchor().top).toMatch(/^(auto)?$/);
  });
});
