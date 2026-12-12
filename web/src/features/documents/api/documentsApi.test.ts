import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { documentErrorMessage } from "./documentErrors";
import { fetchDocumentContent } from "./documentsApi";

const client = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../../../api/client", () => ({ apiClient: client }));

beforeEach(() => vi.resetAllMocks());

describe("fetchDocumentContent", () => {
  it("relit le ProblemDetails reçu en Blob", async () => {
    const body = new Blob([JSON.stringify({ code: "document.not_found", title: "Not Found" })]);
    const response = { status: 404, data: body } as AxiosResponse;
    client.get.mockRejectedValue(new AxiosError("Not Found", "ERR_BAD_REQUEST", {} as InternalAxiosRequestConfig, null, response));
    const error = await fetchDocumentContent("v1", "d1").catch((e: unknown) => e);
    expect(documentErrorMessage(error)).toBe("Ce document n'existe plus.");
  });

  it("relance l'erreur telle quelle si le corps n'est pas du JSON", async () => {
    const response = { status: 500, data: new Blob(["<html>"]) } as AxiosResponse;
    client.get.mockRejectedValue(new AxiosError("KO", "ERR_BAD_RESPONSE", {} as InternalAxiosRequestConfig, null, response));
    const error = await fetchDocumentContent("v1", "d1").catch((e: unknown) => e);
    expect(documentErrorMessage(error)).toBe("Une erreur est survenue, réessayez.");
  });
});
