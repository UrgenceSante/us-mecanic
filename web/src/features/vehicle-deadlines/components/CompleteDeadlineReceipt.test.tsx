import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehicleDeadlines from "./VehicleDeadlines";

const api = vi.hoisted(() => ({ listVehicleDeadlines: vi.fn(), completeVehicleDeadline: vi.fn(), addVehicleDeadline: vi.fn() }));
const documentsApi = vi.hoisted(() => ({ addInvoice: vi.fn(), listDocuments: vi.fn() }));
const garagesApi = vi.hoisted(() => ({ listGarages: vi.fn(), createGarage: vi.fn() }));
const typesApi = vi.hoisted(() => ({ listDeadlineTypes: vi.fn() }));
const notif = vi.hoisted(() => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), notifyWarning: vi.fn() }));
vi.mock("../api/vehicleDeadlinesApi", () => api);
vi.mock("../../documents/api/documentsApi", () => documentsApi);
vi.mock("../../garages/api/garagesApi", () => garagesApi);
vi.mock("../../deadline-types/api/deadlineTypesApi", () => typesApi);
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => notif }));

const deadline = {
  id: "d1", vehicleId: "v1", deadlineTypeId: "t1", typeName: "Contrôle technique", intervalMonths: 12, intervalKm: null,
  lastDoneDate: null, lastDoneKm: null, dueDate: "2026-12-01", dueKm: null, isClosed: false, status: "DueSoon",
};
const pdf = () => new File(["%PDF"], "pv.pdf", { type: "application/pdf" });

async function openAndSubmit(file: File | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <VehicleDeadlines vehicleId="v1" status="Active" currentMileage={null} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Marquer réalisée : Contrôle technique" }));
  expect(screen.getByRole("group", { name: "Justificatif (facultatif)" })).toBeInTheDocument();
  if (file) fireEvent.change(screen.getByTestId("document-file-input"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
}

describe("Marquer réalisée avec justificatif", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listVehicleDeadlines.mockResolvedValue([deadline]);
    typesApi.listDeadlineTypes.mockResolvedValue([]);
    garagesApi.listGarages.mockResolvedValue([]);
    documentsApi.listDocuments.mockResolvedValue([]);
    api.completeVehicleDeadline.mockResolvedValue({ ...deadline, interventionId: "i1" });
  });

  it("sans fichier : aucun envoi, message de succès", async () => {
    await openAndSubmit(null);

    await waitFor(() => expect(notif.notifySuccess).toHaveBeenCalledWith("Échéance réalisée"));
    expect(documentsApi.addInvoice).not.toHaveBeenCalled();
  });

  it("avec fichier : envoyé comme facture de l'intervention créée", async () => {
    documentsApi.addInvoice.mockResolvedValue({ id: "doc1" });
    const file = pdf();
    await openAndSubmit(file);

    await waitFor(() => expect(notif.notifySuccess).toHaveBeenCalledWith("Échéance réalisée"));
    expect(documentsApi.addInvoice).toHaveBeenCalledWith("v1", { kind: "intervention", id: "i1" }, { file, categoryId: null, label: "" });
  });

  it("échec de l'envoi : réalisation conservée, avertissement, dialogue fermé", async () => {
    documentsApi.addInvoice.mockRejectedValue(new Error("réseau"));
    await openAndSubmit(pdf());

    await waitFor(() =>
      expect(notif.notifyWarning).toHaveBeenCalledWith(
        "Échéance réalisée ; le document n'a pas pu être joint, ajoutez-le depuis le carnet d'entretien.",
        10000,
      ),
    );
    expect(notif.notifySuccess).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Enregistrer" })).not.toBeInTheDocument();
  });

  it("refuse un format non accepté avant l'enregistrement", async () => {
    await openAndSubmit(new File(["x"], "a.exe", { type: "application/x-msdownload" }));

    expect(await screen.findByText(/Format non accepté/)).toBeInTheDocument();
    expect(api.completeVehicleDeadline).not.toHaveBeenCalled();
  });

  it("fichier trop volumineux : refusé, et « Retirer » permet d'enregistrer sans fichier", async () => {
    const big = new File(["x"], "gros.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 11 * 1024 * 1024 });
    await openAndSubmit(big);

    expect(await screen.findByText(/trop volumineux/)).toBeInTheDocument();
    expect(api.completeVehicleDeadline).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Retirer" }));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() => expect(notif.notifySuccess).toHaveBeenCalledWith("Échéance réalisée"));
    expect(documentsApi.addInvoice).not.toHaveBeenCalled();
  });
});
