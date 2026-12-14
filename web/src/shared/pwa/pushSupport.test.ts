import { afterEach, describe, expect, it, vi } from "vitest";
import { detectPushSupport, urlBase64ToUint8Array } from "./pushSupport";

function stubBrowser(opts: {
  ua?: string;
  push?: boolean;
  permission?: string;
  standalone?: boolean;
  touch?: number;
}) {
  vi.stubGlobal("navigator", {
    userAgent: opts.ua ?? "Mozilla/5.0 Chrome",
    maxTouchPoints: opts.touch ?? 0,
    standalone: opts.standalone,
    serviceWorker: {},
  });
  if (opts.push === false) {
    vi.stubGlobal("PushManager", undefined);
    delete (window as unknown as Record<string, unknown>).PushManager;
  } else {
    vi.stubGlobal("PushManager", class {});
  }
  vi.stubGlobal("Notification", { permission: opts.permission ?? "default" });
}

describe("detectPushSupport", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("est disponible sur un navigateur compatible", () => {
    stubBrowser({});
    expect(detectPushSupport()).toBe("available");
  });

  it("signale un navigateur sans Web Push", () => {
    stubBrowser({ push: false });
    expect(detectPushSupport()).toBe("unsupported");
  });

  it("signale une autorisation refusée", () => {
    stubBrowser({ permission: "denied" });
    expect(detectPushSupport()).toBe("denied");
  });

  it("demande d'installer l'application sur iPhone hors écran d'accueil", () => {
    stubBrowser({
      ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
      push: false,
    });
    expect(detectPushSupport()).toBe("ios-install");
  });

  it("reconnaît un iPad qui se présente comme un Mac", () => {
    stubBrowser({
      ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)",
      touch: 5,
    });
    expect(detectPushSupport()).toBe("ios-install");
  });

  it("est disponible sur iPhone une fois installé", () => {
    stubBrowser({
      ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)",
      standalone: true,
    });
    expect(detectPushSupport()).toBe("available");
  });
});

describe("urlBase64ToUint8Array", () => {
  it("décode le base64url", () => {
    expect(Array.from(urlBase64ToUint8Array("-_8"))).toEqual([251, 255]);
  });
});
