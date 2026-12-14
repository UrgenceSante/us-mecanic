import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehicleDocuments from "./VehicleDocuments";

const api = vi.hoisted(() => ({ listDocuments: vi.fn() }));
const cats = vi.hoisted(() => ({ listDocumentCategories: vi.fn() }));
vi.mock("../api/documentsApi", () => api);
vi.mock("../../document-categories/api/documentCategoriesApi", () => cats);
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }) }));

const base = {
  vehicleId: "v1", interventionId: null, expenseId: null, label: null, contentType: "application/pdf", sizeBytes: 2048,
  addedAt: "2026-05-10T10:00:00Z",
};
const invoice = {
  ...base, id: "d1", categoryId: null, interventionId: "i1", fileName: "facture.pdf",
  attachmentLabel: "Facture — intervention du 12/03/2026", attachmentDate: "2026-03-12",
};
const registration = { ...base, id: "d2", categoryId: "c1", fileName: "carte.pdf" };

function renderSection() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <VehicleDocuments vehicleId="v1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  api.listDocuments.mockResolvedValue([invoice, registration]);
  cats.listDocumentCategories.mockResolvedValue([{ id: "c1", name: "Carte grise", isActive: true }]);
});

describe("factures dans la section Documents", () => {
  it("affiche le rattachement à la place de la catégorie", async () => {
    renderSection();
    expect(await screen.findByText("Facture — intervention du 12/03/2026")).toBeTruthy();
    expect(screen.getByText("Carte grise", { selector: "td" })).toBeTruthy();
  });

  it("filtre sur les factures sans catégorie", async () => {
    renderSection();
    await screen.findByText("facture.pdf");
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Catégorie" }));
    fireEvent.click(await screen.findByRole("option", { name: "Factures" }));
    await waitFor(() => expect(api.listDocuments).toHaveBeenLastCalledWith("v1", null, true));
  });

  it("ne combine jamais Factures et catégorie", async () => {
    renderSection();
    await screen.findByText("facture.pdf");
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Catégorie" }));
    fireEvent.click(await screen.findByRole("option", { name: "Carte grise" }));
    await waitFor(() => expect(api.listDocuments).toHaveBeenLastCalledWith("v1", "c1", false));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Catégorie" }));
    fireEvent.click(await screen.findByRole("option", { name: "Factures" }));
    await waitFor(() => expect(api.listDocuments).toHaveBeenLastCalledWith("v1", null, true));
  });
});
