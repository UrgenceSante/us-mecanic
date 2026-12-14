/** Chemin du service worker (servi à la racine : sa portée couvre tout le site, géoloc et embed compris). */
export const SERVICE_WORKER_URL = "/sw.js";

/**
 * Enregistre le service worker de notifications. Sans effet si le navigateur ne le supporte pas
 * ou en test. Un échec n'empêche jamais l'application de démarrer.
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (import.meta.env.MODE === "test") return null;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register(SERVICE_WORKER_URL, { scope: "/" });
  } catch {
    return null;
  }
}
