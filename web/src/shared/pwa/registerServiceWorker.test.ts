import { afterEach, describe, expect, it, vi } from "vitest";
import { registerServiceWorker, SERVICE_WORKER_URL } from "./registerServiceWorker";

afterEach(() => {
  vi.unstubAllEnvs();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

function stubServiceWorker(register: () => Promise<unknown>) {
  Object.defineProperty(navigator, "serviceWorker", { value: { register }, configurable: true });
}

describe("registerServiceWorker", () => {
  it("ne fait rien en test", async () => {
    const register = vi.fn();
    stubServiceWorker(register);
    expect(await registerServiceWorker()).toBeNull();
    expect(register).not.toHaveBeenCalled();
  });

  it("ne fait rien sans support du navigateur", async () => {
    vi.stubEnv("MODE", "production");
    expect(await registerServiceWorker()).toBeNull();
  });

  it("enregistre le service worker quand il est supporté", async () => {
    vi.stubEnv("MODE", "production");
    const registration = { scope: "/" };
    const register = vi.fn().mockResolvedValue(registration);
    stubServiceWorker(register);
    expect(await registerServiceWorker()).toBe(registration);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL, { scope: "/" });
  });

  it("absorbe un échec d'enregistrement", async () => {
    vi.stubEnv("MODE", "production");
    stubServiceWorker(() => Promise.reject(new Error("refusé")));
    expect(await registerServiceWorker()).toBeNull();
  });
});
