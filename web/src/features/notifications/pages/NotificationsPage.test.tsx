import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationsPage from "./NotificationsPage";

const api = vi.hoisted(() => ({
  getVapidPublicKey: vi.fn(),
  getCurrentSubscription: vi.fn(),
  saveSubscription: vi.fn(),
  deleteCurrentSubscription: vi.fn(),
  sendTestNotification: vi.fn(),
}));
vi.mock("../api/pushApi", () => api);
vi.mock("../../companies/api/companiesApi", () => ({
  listCompanies: vi
    .fn()
    .mockResolvedValue([{ id: "c1", name: "Société PSL", isActive: true }]),
}));
const snack = vi.hoisted(() => ({
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
}));
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => snack }));

const pushSub = {
  endpoint: "https://push.example/abc",
  toJSON: () => ({ keys: { p256dh: "p", auth: "a" } }),
  unsubscribe: vi.fn().mockResolvedValue(true),
};

function stubBrowser(existing: boolean, permission = "default") {
  const manager = {
    getSubscription: vi.fn().mockResolvedValue(existing ? pushSub : null),
    subscribe: vi.fn().mockResolvedValue(pushSub),
  };
  vi.stubGlobal("navigator", {
    userAgent: "Chrome",
    maxTouchPoints: 0,
    serviceWorker: { ready: Promise.resolve({ pushManager: manager }) },
  });
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", {
    permission,
    requestPermission: vi.fn().mockResolvedValue("granted"),
  });
  return manager;
}

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <NotificationsPage />
    </QueryClientProvider>,
  );
}

const info = {
  id: "s1",
  label: "iPad atelier",
  eventTypes: ["ProblemReported"],
  companyIds: [],
};

function httpError(status: number, code: string) {
  return Object.assign(new Error("http"), {
    isAxiosError: true,
    response: { status, data: { code } },
  });
}

describe("NotificationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getVapidPublicKey.mockResolvedValue({
      enabled: true,
      publicKey: "AQAB",
    });
    api.saveSubscription.mockResolvedValue(info);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("active les notifications avec libellé et filtres", async () => {
    const manager = stubBrowser(false);
    renderPage();
    fireEvent.change(await screen.findByLabelText(/Libellé de l'appareil/), {
      target: { value: "iPad atelier" },
    });
    fireEvent.click(screen.getByLabelText("Échéance proche"));
    fireEvent.click(
      screen.getByRole("button", { name: "Activer sur cet appareil" }),
    );
    await waitFor(() => expect(api.saveSubscription).toHaveBeenCalled());
    expect(manager.subscribe).toHaveBeenCalled();
    const [sub, settings] = api.saveSubscription.mock.calls[0];
    expect(sub).toEqual({
      endpoint: pushSub.endpoint,
      keys: { p256dh: "p", auth: "a" },
    });
    expect(settings).toMatchObject({ label: "iPad atelier", companyIds: [] });
    expect(settings.eventTypes).not.toContain("DeadlineApproaching");
  });

  it("empêche l'activation sans type d'alerte", async () => {
    stubBrowser(false);
    renderPage();
    await screen.findByText("Types d'alerte");
    for (const name of [
      "Échéance proche",
      "Échéance dépassée",
      "Problème signalé",
      "Problème immobilisant",
      "Action en retard",
    ]) {
      fireEvent.click(screen.getByLabelText(name));
    }
    expect(
      screen.getByText("Cochez au moins un type d'alerte."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Activer sur cet appareil" }),
    ).toBeDisabled();
  });

  it("envoie un test et désactive un appareil déjà abonné", async () => {
    stubBrowser(true);
    api.getCurrentSubscription.mockResolvedValue(info);
    api.sendTestNotification.mockResolvedValue(undefined);
    api.deleteCurrentSubscription.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Envoyer une notification de test",
      }),
    );
    await waitFor(() =>
      expect(api.sendTestNotification).toHaveBeenCalledWith(pushSub.endpoint),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Désactiver sur cet appareil" }),
    );
    await waitFor(() =>
      expect(api.deleteCurrentSubscription).toHaveBeenCalledWith(
        pushSub.endpoint,
      ),
    );
    expect(pushSub.unsubscribe).toHaveBeenCalled();
  });

  it("explique quand les notifications sont bloquées par le navigateur", async () => {
    stubBrowser(false, "denied");
    renderPage();
    expect(
      await screen.findByText("Notifications bloquées par le navigateur"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Activer sur cet appareil" }),
    ).toBeNull();
  });

  it("explique quand le serveur n'a pas de clé", async () => {
    stubBrowser(false);
    api.getVapidPublicKey.mockResolvedValue({
      enabled: false,
      publicKey: null,
    });
    renderPage();
    expect(
      await screen.findByText("Notifications désactivées sur le serveur"),
    ).toBeInTheDocument();
  });

  it("revient à « Activer » quand le test révèle un abonnement expiré", async () => {
    stubBrowser(true);
    api.getCurrentSubscription
      .mockResolvedValueOnce(info)
      .mockResolvedValue(null);
    api.sendTestNotification.mockRejectedValue(
      httpError(404, "push_subscription.expired"),
    );
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Envoyer une notification de test",
      }),
    );
    expect(
      await screen.findByRole("button", { name: "Activer sur cet appareil" }),
    ).toBeInTheDocument();
    expect(snack.notifyError).toHaveBeenCalled();
  });

  it("désactive l'appareil même si l'API répond 404", async () => {
    stubBrowser(true);
    api.getCurrentSubscription.mockResolvedValue(info);
    api.deleteCurrentSubscription.mockRejectedValue(
      httpError(404, "push_subscription.not_found"),
    );
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Désactiver sur cet appareil",
      }),
    );
    await waitFor(() => expect(pushSub.unsubscribe).toHaveBeenCalled());
    expect(snack.notifyError).not.toHaveBeenCalled();
  });
});
