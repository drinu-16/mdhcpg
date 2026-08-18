// Recovers from stale hashed asset URLs after a new deploy: the browser still
// holds the old HTML/module graph, so a lazy route chunk 404s and the page goes
// blank with "Importing a module script failed". Reload once to fetch the new build.

const RELOAD_FLAG = "lovable:chunk-reloaded";

const CHUNK_ERROR_PATTERNS = [
  "importing a module script failed",
  "failed to fetch dynamically imported module",
  "error loading dynamically imported module",
  "'text/html' is not a valid javascript mime type",
];

export function isChunkLoadError(error: unknown): boolean {
  const message = (
    error instanceof Error ? error.message : typeof error === "string" ? error : ""
  ).toLowerCase();
  if (!message) return false;
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
}

export function recoverFromChunkError(error: unknown): boolean {
  if (typeof window === "undefined" || !isChunkLoadError(error)) return false;
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return false;
    sessionStorage.setItem(RELOAD_FLAG, "1");
  } catch {
    // sessionStorage unavailable — fall through and reload anyway.
  }
  window.location.reload();
  return true;
}

export function clearChunkReloadFlag() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => recoverFromChunkError(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => recoverFromChunkError(event.reason));
}
