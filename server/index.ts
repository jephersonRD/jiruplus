/**
 * Servidor JIRUHUB.
 *
 *   npm run server      -> http://localhost:8787
 *   npm run dev         -> Vite en 5173, /api se proxya a 8787
 *
 * CORS cerrado: solo se permite el/los orígenes de ALLOWED_ORIGINS.
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { cacheStats } from "./cache.js";
import { config } from "./config.js";
import { closeBrowser, ExtractionError } from "./extract/common.js";
import { resolveSource } from "./extract/registry.js";
import { extractEpisode } from "./extract/service.js";
import { isPublicHttpUrl, proxyHandler } from "./proxy.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const allowedOrigins = new Set(config.allowedOrigins);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!allowedOrigins.has(origin)) {
      res.status(403).json({
        error: "Origen no permitido",
        level: 0,
        detail: `Añade ${origin} a ALLOWED_ORIGINS si es tu dominio.`,
      });
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Range, Content-Type");
    res.setHeader(
      "Access-Control-Expose-Headers",
      "Content-Type, Content-Length, Content-Range, Accept-Ranges",
    );
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    cache: cacheStats(),
    now: new Date().toISOString(),
  });
});

app.get("/api/extract", async (req, res) => {
  const source = String(req.query.source ?? "").trim();
  const pageUrl = String(req.query.url ?? "").trim();

  if (!source || !pageUrl) {
    res.status(400).json({
      error: "Faltan parámetros",
      level: 0,
      detail: "Uso: /api/extract?source=jiruplus|jiruLatino&url=<pagina_episodio>",
    });
    return;
  }
  if (!resolveSource(source)) {
    res.status(400).json({
      error: "Fuente desconocida",
      level: 0,
      detail: "source debe ser jiruplus o jiruLatino",
    });
    return;
  }
  if (!isPublicHttpUrl(pageUrl)) {
    res.status(400).json({
      error: "URL inválida",
      level: 0,
      detail: "url debe ser una página http/https pública",
    });
    return;
  }

  try {
    const { result } = await extractEpisode(source, pageUrl);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ExtractionError) {
      res.status(502).json({
        error: error.message,
        level: error.level,
        detail: error.detail,
      });
      return;
    }
    res.status(502).json({
      error: "No se pudo extraer el vídeo",
      level: 1,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

app.get("/api/proxy", proxyHandler);

// En producción también puede servir el build de Vite desde el mismo puerto.
const dist = path.resolve(__dirname, "..", "dist");
if (existsSync(path.join(dist, "index.html"))) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/") || path.extname(req.path)) {
      next();
      return;
    }
    res.sendFile(path.join(dist, "index.html"));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada", level: 0, detail: "" });
});

const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`[jiruhub] servidor en http://0.0.0.0:${config.port}`);
  console.log(`[jiruhub] CORS permitido: ${[...allowedOrigins].join(", ")}`);
  console.log(
    `[jiruhub] caché TTL=${config.cacheTtlMs}ms max=${config.cacheMaxEntries} · playwright=${config.playwrightMaxConcurrency} · extracción=${config.extractTimeoutMs}ms`,
  );
});

async function shutdown(signal: string) {
  console.log(`[jiruhub] cerrando (${signal})`);
  server.close();
  await closeBrowser();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
