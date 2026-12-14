import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PushSubscriptionsPage from "./PushSubscriptionsPage";

const api = vi.hoisted(() => ({ listPushSubscriptions: vi.fn(), deletePushSubscription: vi.fn() }));
vi.mock("../api/pushSubscriptionsApi", () => api);
const companiesApi = vi.hoisted(() => ({ listCompanies: vi.fn() }));
vi.mock("../../companies/api/companiesApi", () => companiesApi);
vi.mock("../../../hooks/useNotifSnack", () => ({
  default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PushSubscriptionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const subscription = {
  id: "s1",
  label: "Téléphone de Marie",
  browser: "Chrome",
  os: "Android",
  eventTypes: ["ProblemReported"],
  companyIds: ["c1"],
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
  lastSuccessAt: null,
};

describe("PushSubscriptionsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.listPushSubscriptions.mockResolvedValue([subscription]);
    companiesApi.listCompanies.mockResolvedValue([{ id: "c1", name: "Société Nord", isActive: true }]);
  });

  it("liste les appareils avec navigateur, filtres et dernier envoi", async () => {
    renderPage();
    expect(await screen.findByText("Téléphone de Marie")).toBeInTheDocument();
    expect(screen.getByText("Chrome sur Android")).toBeInTheDocument();
    expect(screen.getByText("Jamais")).toBeInTheDocument();
    expect(await screen.findByText("Problème signalé — Société Nord")).toBeInTheDocument();
  });

  it("supprime après confirmation nommant l'appareil", async () => {
    api.deletePushSubscription.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer Téléphone de Marie" }));
    expect(screen.getByText(/Supprimer l'appareil « Téléphone de Marie » \?/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    await waitFor(() => expect(api.deletePushSubscription).toHaveBeenCalledWith("s1"));
    await waitFor(() => expect(api.listPushSubscriptions).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("affiche une erreur quand le chargement des appareils échoue", async () => {
    api.listPushSubscriptions.mockRejectedValue(new Error("boom"));
    renderPage();
    expect(await screen.findAllByRole("alert")).not.toHaveLength(0);
    expect(screen.queryByText("Téléphone de Marie")).not.toBeInTheDocument();
  });

  it("affiche une erreur quand le chargement des sociétés échoue", async () => {
    companiesApi.listCompanies.mockRejectedValue(new Error("boom"));
    renderPage();
    expect(await screen.findByText(/sociétés n'ont pas pu être chargées/)).toBeInTheDocument();
  });

  it("indique la liste vide", async () => {
    api.listPushSubscriptions.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("Aucun appareil abonné.")).toBeInTheDocument();
  });
});
