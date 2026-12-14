import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDeleteExpense } from "../../costs/api/expenseQueries";
import { useDeleteIntervention } from "../../maintenance/api/interventionQueries";
import InvoiceActions from "./InvoiceActions";

const api = vi.hoisted(() => ({
  listInvoices: vi.fn(), addInvoice: vi.fn(), deleteDocument: vi.fn(), fetchDocumentContent: vi.fn(),
}));
const cats = vi.hoisted(() => ({ listDocumentCategories: vi.fn() }));
const interventionsApi = vi.hoisted(() => ({ deleteIntervention: vi.fn() }));
const expensesApi = vi.hoisted(() => ({ deleteExpense: vi.fn() }));
vi.mock("../../maintenance/api/interventionsApi", () => interventionsApi);
vi.mock("../../costs/api/expensesApi", () => expensesApi);
vi.mock("../api/documentsApi", () => api);
vi.mock("../../document-categories/api/documentCategoriesApi", () => cats);
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }) }));

const invoice = {
  id: "d1", vehicleId: "v1", categoryId: null, interventionId: "i1", expenseId: null, label: "Facture garage",
  fileName: "f.pdf", contentType: "application/pdf", sizeBytes: 2048, addedAt: "2026-05-10T10:00:00Z",
};
const pdf = new File([new Uint8Array(10)], "facture.pdf", { type: "application/pdf" });

let client: QueryClient;
function renderActions(props: Partial<Parameters<typeof InvoiceActions>[0]> = {}) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <InvoiceActions vehicleId="v1" target={{ kind: "intervention", id: "i1" }} date="10/05/2026" documentCount={0} canAdd {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  cats.listDocumentCategories.mockResolvedValue([]);
  api.listInvoices.mockResolvedValue([invoice]);
});

describe("indicateur", () => {
  it("affiche le nombre de documents avec une étiquette accessible", () => {
    renderActions({ documentCount: 2 });
    expect(screen.getByRole("button", { name: "2 factures" }).textContent).toBe("2");
  });

  it("accorde l'étiquette au singulier", () => {
    renderActions({ documentCount: 1 });
    expect(screen.getByRole("button", { name: "1 facture" })).toBeTruthy();
  });

  it("n'affiche rien sans document", () => {
    renderActions({ documentCount: 0 });
    expect(screen.queryByRole("button", { name: /facture$|factures$/ })).toBeNull();
  });

  it("affiche « Facture non applicable » sans ajout possible ni document", () => {
    renderActions({ documentCount: 0, canAdd: false });
    const note = screen.getByText("Facture non applicable");
    expect(note.getAttribute("tabindex")).toBe("0");
    expect(document.getElementById(note.getAttribute("aria-describedby")!)?.textContent).toMatch(/n.a pas de facture/);
  });

  it("n'affiche pas la mention quand un document existe", () => {
    renderActions({ documentCount: 1, canAdd: false });
    expect(screen.queryByText("Facture non applicable")).toBeNull();
  });

  it("garde le libellé « Facture » visible", () => {
    renderActions({ documentCount: 0 });
    expect(screen.getByText("Facture")).toBeTruthy();
  });

  it("ouvre la liste des factures de la ligne avec ouvrir, télécharger et supprimer", async () => {
    renderActions({ documentCount: 1 });
    fireEvent.click(screen.getByRole("button", { name: "1 facture" }));
    expect(await screen.findByRole("dialog", { name: "Factures de l'intervention du 10/05/2026" })).toBeTruthy();
    expect(api.listInvoices).toHaveBeenCalledWith("v1", { kind: "intervention", id: "i1" });
    expect(await screen.findByRole("button", { name: "Ouvrir Facture garage" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Télécharger Facture garage" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Supprimer Facture garage" })).toBeTruthy();
  });

  it("supprime une facture depuis la liste et invalide documents, carnet et dépenses", async () => {
    api.deleteDocument.mockResolvedValue(undefined);
    renderActions({ documentCount: 1 });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    fireEvent.click(screen.getByRole("button", { name: "1 facture" }));
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer Facture garage" }));
    fireEvent.click(screen.getByRole("button", { name: "Supprimer", description: "" }));
    await waitFor(() => expect(api.deleteDocument).toHaveBeenCalledWith("v1", "d1"));
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(3));
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual([["documents", "v1"], ["interventions", "list", "v1"], ["expenses", "list", "v1"]]);
  });
});

describe("ajout d'une facture", () => {
  async function addInvoice() {
    fireEvent.click(screen.getByRole("button", { name: /^Ajouter une facture à/ }));
    const input = await screen.findByTestId("document-file-input");
    expect(screen.getByRole("dialog", { name: "Ajouter une facture" })).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: /Catégorie/ })).toBeNull();
    fireEvent.change(input, { target: { files: [pdf] } });
    fireEvent.change(screen.getByLabelText(/Libellé/), { target: { value: "Révision" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
  }

  it("rattache la facture à l'intervention, sans catégorie", async () => {
    api.addInvoice.mockResolvedValue(invoice);
    renderActions();
    await addInvoice();
    await waitFor(() => expect(api.addInvoice).toHaveBeenCalled());
    expect(api.addInvoice).toHaveBeenCalledWith("v1", { kind: "intervention", id: "i1" }, { file: pdf, categoryId: null, label: "Révision" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("rattache la facture à la dépense", async () => {
    api.addInvoice.mockResolvedValue(invoice);
    renderActions({ target: { kind: "expense", id: "e1" }, date: "02/05/2026" });
    expect(screen.getByRole("button", { name: "Ajouter une facture à la dépense du 02/05/2026" })).toBeTruthy();
    await addInvoice();
    await waitFor(() => expect(api.addInvoice).toHaveBeenCalledWith("v1", { kind: "expense", id: "e1" }, expect.anything()));
  });

  it("exige le fichier", async () => {
    renderActions();
    fireEvent.click(screen.getByRole("button", { name: /^Ajouter une facture à/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter" }));
    expect(await screen.findByText("Le fichier est obligatoire.")).toBeTruthy();
    expect(api.addInvoice).not.toHaveBeenCalled();
  });

  it("n'offre pas l'ajout quand il est impossible", () => {
    renderActions({ canAdd: false });
    expect(screen.queryByRole("button", { name: /^Ajouter une facture/ })).toBeNull();
  });

  it("bloque la fermeture pendant l'envoi", async () => {
    api.addInvoice.mockReturnValue(new Promise(() => {}));
    renderActions();
    await addInvoice();
    await screen.findByRole("button", { name: "Envoi en cours…" });
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("suppression d'une intervention ou d'une dépense", () => {
  const keysOf = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.map(([filters]) => (filters as { queryKey: unknown }).queryKey);

  function wrapper() {
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  it("invalide les documents du véhicule avec l'intervention", async () => {
    interventionsApi.deleteIntervention.mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeleteIntervention("v1"), { wrapper: wrapper() });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await act(() => result.current.mutateAsync("i1"));
    expect(keysOf(invalidate)).toContainEqual(["documents", "v1"]);
  });

  it("invalide les documents du véhicule avec la dépense", async () => {
    expensesApi.deleteExpense.mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeleteExpense("v1"), { wrapper: wrapper() });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await act(() => result.current.mutateAsync("e1"));
    expect(keysOf(invalidate)).toEqual([["expenses", "list", "v1"], ["documents", "v1"]]);
  });
});
