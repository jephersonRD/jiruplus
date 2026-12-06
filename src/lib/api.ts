/**
 * Base del servidor de extracción/proxy.
 *
 * En local y en el despliegue que sirve `dist/` y la API desde el mismo host,
 * VITE_API_BASE se deja vacío. En GitHub Pages (estático) hay que apuntar a un
 * servidor Node externo; si no se configura, la reproducción no puede funcionar.
 */
const raw = (import.meta.env.VITE_API_BASE ?? "").trim();

export const API_BASE = raw
  ? raw.replace(/\/+$/, "")
  : import.meta.env.DEV
    ? "http://localhost:8787"
    : "";

export const apiUrl = (path: string) =>
  path.startsWith("/") ? `${API_BASE}${path}` : `${API_BASE}/${path}`;

export const proxyUrl = (streamUrl: string, referer: string) =>
  apiUrl(
    `/api/proxy?u=${encodeURIComponent(streamUrl)}&r=${encodeURIComponent(referer)}`,
  );
