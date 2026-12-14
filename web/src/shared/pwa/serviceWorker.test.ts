import { describe, expect, it, vi } from "vitest";
import source from "../../../public/sw.js?raw";

type Listener = (event: unknown) => void;

/** Charge public/sw.js dans un faux contexte de service worker. */
function loadWorker(scope = "https://app.test/") {
  const listeners: Record<string, Listener> = {};
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const openWindow = vi.fn().mockResolvedValue(undefined);
  const matchAll = vi.fn().mockResolvedValue([]);
  const self = {
    addEventListener: (type: string, l: Listener) => (listeners[type] = l),
    registration: { scope, showNotification },
    clients: { matchAll, openWindow, claim: vi.fn() },
    skipWaiting: vi.fn(),
  };
  const fns = new Function("self", `${source}\nreturn { parsePushPayload, resolveTargetUrl, pickClient };`)(self);
  return { listeners, showNotification, openWindow, matchAll, fns };
}

describe("service worker", () => {
  it("lit titre, corps, tag et url de la charge utile", () => {
    const { fns } = loadWorker();
    const r = fns.parsePushPayload(JSON.stringify({ title: "T", body: "B", tag: "g", url: "#/vehicles/1" }));
    expect(r.title).toBe("T");
    expect(r.options).toMatchObject({ body: "B", tag: "g", data: { url: "#/vehicles/1" } });
  });

  it("tolère une charge utile vide ou invalide", () => {
    const { fns } = loadWorker();
    expect(fns.parsePushPayload("").title).toBe("US Mécanic");
    expect(fns.parsePushPayload("pas du json").options.body).toBe("");
    expect(fns.parsePushPayload("null").title).toBe("US Mécanic");
  });

  it("résout l'URL dans la portée et refuse une autre origine", () => {
    const { fns } = loadWorker();
    expect(fns.resolveTargetUrl("#/vehicles/7", "https://app.test/")).toBe("https://app.test/#/vehicles/7");
    expect(fns.resolveTargetUrl("https://evil.test/x", "https://app.test/")).toBe("https://app.test/");
    expect(fns.resolveTargetUrl("", "https://app.test/")).toBe("https://app.test/");
  });

  it("affiche la notification au push", () => {
    const { listeners, showNotification } = loadWorker();
    const waitUntil = vi.fn();
    listeners.push({ data: { text: () => JSON.stringify({ title: "Alerte", tag: "x" }) }, waitUntil });
    expect(showNotification).toHaveBeenCalledWith("Alerte", expect.objectContaining({ tag: "x" }));
    expect(waitUntil).toHaveBeenCalled();
  });

  it("ouvre une fenêtre au clic si l'application n'est pas ouverte", async () => {
    const { listeners, openWindow } = loadWorker();
    const close = vi.fn();
    let pending: Promise<unknown> = Promise.resolve();
    listeners.notificationclick({
      notification: { close, data: { url: "#/vehicles/3" } },
      waitUntil: (p: Promise<unknown>) => (pending = p),
    });
    await pending;
    expect(close).toHaveBeenCalled();
    expect(openWindow).toHaveBeenCalledWith("https://app.test/#/vehicles/3");
  });

  it("met au premier plan la fenêtre existante au clic", async () => {
    const { listeners, matchAll, openWindow } = loadWorker();
    const focus = vi.fn().mockResolvedValue(undefined);
    const navigate = vi.fn().mockResolvedValue({ focus });
    matchAll.mockResolvedValue([{ url: "https://app.test/#/vehicles", navigate, focus }]);
    let pending: Promise<unknown> = Promise.resolve();
    listeners.notificationclick({
      notification: { close: vi.fn(), data: { url: "#/vehicles/3" } },
      waitUntil: (p: Promise<unknown>) => (pending = p),
    });
    await pending;
    expect(navigate).toHaveBeenCalledWith("https://app.test/#/vehicles/3");
    expect(focus).toHaveBeenCalled();
    expect(openWindow).not.toHaveBeenCalled();
  });
});
