/* Service worker minimal : réception des notifications push et clic vers la fiche véhicule.
 * Pas de cache ni de mode hors ligne. Charge utile attendue : { title, body, tag, url }.
 * Aucune donnée personnelle n'est écrite dans les journaux. */

/** Convertit la charge utile reçue en options d'affichage ; tolère un contenu absent ou invalide. */
function parsePushPayload(raw) {
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }
  if (data === null || typeof data !== "object") data = {};
  const text = (v) => (typeof v === "string" ? v : undefined);
  return {
    title: text(data.title) || "US Mécanic",
    options: {
      body: text(data.body) || "",
      tag: text(data.tag),
      icon: "/icon-192.png",
      data: { url: text(data.url) || "" },
    },
  };
}

/** Résout l'URL cible (ex. « #/vehicles/12 ») dans la portée ; une autre origine est ignorée. */
function resolveTargetUrl(url, scope) {
  try {
    const target = new URL(url || "", scope);
    return target.origin === new URL(scope).origin ? target.href : new URL(scope).href;
  } catch {
    return scope;
  }
}

/** Cherche une fenêtre déjà ouverte de l'application parmi les clients. */
function pickClient(clientList, scope) {
  return clientList.find((c) => typeof c.url === "string" && c.url.startsWith(scope));
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  const { title, options } = parsePushPayload(event.data ? event.data.text() : "");
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const scope = self.registration.scope;
  const target = resolveTargetUrl(event.notification.data && event.notification.data.url, scope);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      const existing = pickClient(list, scope);
      if (existing) {
        // Le routage par hash ne recharge pas la page : on navigue puis on met au premier plan.
        const navigated = typeof existing.navigate === "function" ? await existing.navigate(target).catch(() => existing) : existing;
        return (navigated || existing).focus();
      }
      return self.clients.openWindow(target);
    }),
  );
});
