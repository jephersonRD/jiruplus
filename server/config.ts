/**
 * Configuración del servidor. Todo se lee de variables de entorno.
 * No hay URLs de hosts concretos ni secretos en el código.
 */

function integer(name: string, fallback: number, min = 1): number {
  const parsed = Number.parseInt(String(process.env[name] ?? ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, parsed);
}

function list(name: string, fallback: string[]): string[] {
  const raw = process.env[name];
  if (!raw) return fallback;
  return raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

const PRODUCTION_ORIGIN = "https://jephersonrd.github.io";

export const config = {
  port: integer("PORT", 8787),
  allowedOrigins: list("ALLOWED_ORIGINS", [
    PRODUCTION_ORIGIN,
    // Solo para desarrollo local; en producción se define ALLOWED_ORIGINS.
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
  ]),
  cacheTtlMs: integer("CACHE_TTL_MS", 600_000, 1_000),
  cacheMaxEntries: integer("CACHE_MAX_ENTRIES", 500, 10),
  playwrightMaxConcurrency: integer("PLAYWRIGHT_MAX_CONCURRENCY", 1, 1),
  extractTimeoutMs: integer("EXTRACT_TIMEOUT_MS", 25_000, 1_000),
};
