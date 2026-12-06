/**
 * Proxy de bytes y reescritura de playlists HLS.
 *
 * El navegador nunca habla con el CDN: pide `/api/proxy?u=<stream>&r=<referer>`
 * y el servidor reenvía Referer/Origin/User-Agent, conserva Range y reescribe
 * los segmentos y las claves para que también pasen por aquí.
 */

import { Readable } from "node:stream";
import type { Request, Response } from "express";
import { invalidateExtraction, extractEpisode } from "./extract/service.js";
import {
  deleteStreamContext,
  getStreamContext,
  type StreamContext,
} from "./streamContext.js";
import { DESKTOP_UA, originOf } from "./extract/common.js";

const DEFAULT_UA = DESKTOP_UA;

function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (/^0\./.test(host)) return true;
  return false;
}

export function isPublicHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return !isPrivateHostname(url.hostname);
  } catch {
    return false;
  }
}

function buildUpstreamHeaders(
  context: StreamContext | undefined,
  referer: string,
  range: string | undefined,
): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": context?.headers["User-Agent"] || DEFAULT_UA,
    Accept: "*/*",
    "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
  };
  if (context?.headers) {
    for (const [name, value] of Object.entries(context.headers)) {
      const lower = name.toLowerCase();
      if (lower === "range" || lower === "host" || lower === "content-length") continue;
      if (lower === "referer" || lower === "origin") continue;
      headers[name] = value;
    }
  }
  if (referer) {
    headers.Referer = referer;
    const origin = originOf(referer);
    if (origin) headers.Origin = origin;
  }
  if (range) headers.Range = range;
  return headers;
}

function proxyUrlFor(target: string, referer: string, publicOrigin: string): string {
  const query = `?u=${encodeURIComponent(target)}&r=${encodeURIComponent(referer)}`;
  return publicOrigin ? `${publicOrigin}/api/proxy${query}` : `/api/proxy${query}`;
}

function rewritePlaylist(
  text: string,
  baseUrl: string,
  referer: string,
  publicOrigin: string,
): string {
  const lines = text.split(/\r?\n/);
  const output: string[] = [];

  const rewriteTarget = (raw: string): string => {
    if (!raw) return raw;
    if (/^(?:data|blob|skd|urn):/i.test(raw)) return raw;
    let absolute: string;
    try {
      absolute = new URL(raw, baseUrl).toString();
    } catch {
      return raw;
    }
    return proxyUrlFor(absolute, referer, publicOrigin);
  };

  for (const line of lines) {
    if (!line) {
      output.push(line);
      continue;
    }
    if (line.startsWith("#")) {
      output.push(
        line.replace(/URI=(?:"([^"]*)"|'([^']*)')/gi, (_match, double, single) => {
          const value = double ?? single ?? "";
          return `URI="${rewriteTarget(value)}"`;
        }),
      );
      continue;
    }
    output.push(rewriteTarget(line.trim()));
  }
  return output.join("\n");
}

async function fetchUpstream(
  streamUrl: string,
  context: StreamContext | undefined,
  referer: string,
  range: string | undefined,
  method: string,
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const connectTimer = setTimeout(() => {
    controller.abort(new Error("Tiempo de conexión agotado"));
  }, 30_000);
  try {
    return await fetch(streamUrl, {
      method: method === "HEAD" ? "HEAD" : "GET",
      headers: buildUpstreamHeaders(context, referer, range),
      redirect: "follow",
      signal: controller.signal,
    });
  } finally {
    // El timeout solo cubre la conexión/cabeceras. El cuerpo de un vídeo puede
    // tardar más y se cancela cuando el navegador cierra la respuesta.
    clearTimeout(connectTimer);
  }
}

function copyStreamHeaders(upstream: globalThis.Response, res: Response): void {
  const copy = [
    "content-type",
    "content-length",
    "content-range",
    "accept-ranges",
    "last-modified",
    "etag",
  ];
  for (const name of copy) {
    const value = upstream.headers.get(name);
    if (value) res.setHeader(name, value);
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=0, no-store");
}

export async function proxyHandler(req: Request, res: Response): Promise<void> {
  const streamUrl = String(req.query.u ?? "").trim();
  const referer = String(req.query.r ?? "").trim();

  if (!streamUrl || !isPublicHttpUrl(streamUrl)) {
    res.status(400).json({
      error: "Parámetro u inválido",
      level: 0,
      detail: "Se espera una URL http/https pública en ?u=",
    });
    return;
  }

  let context = getStreamContext(streamUrl);
  let effectiveUrl = streamUrl;
  let effectiveReferer = referer || context?.referer || "";

  let upstream: globalThis.Response;
  try {
    upstream = await fetchUpstream(
      effectiveUrl,
      context,
      effectiveReferer,
      req.headers.range,
      req.method,
    );
  } catch (error) {
    res.status(502).json({
      error: "No se pudo contactar con el CDN",
      level: context ? 1 : 0,
      detail: error instanceof Error ? error.message : String(error),
    });
    return;
  }

  // 403: una sola reintento con extracción fresca.
  if (upstream.status === 403 && context) {
    await upstream.body?.cancel().catch(() => undefined);
    try {
      invalidateExtraction(context.source, context.pageUrl);
      deleteStreamContext(streamUrl);
      const fresh = await extractEpisode(context.source, context.pageUrl, { force: true });
      effectiveUrl = fresh.result.streamUrl;
      effectiveReferer = fresh.result.referer || effectiveReferer;
      context = getStreamContext(effectiveUrl);
      upstream = await fetchUpstream(
        effectiveUrl,
        context,
        effectiveReferer,
        req.headers.range,
        req.method,
      );
    } catch (error) {
      res.status(502).json({
        error: "El CDN devolvió 403 y la reextracción falló",
        level: 1,
        detail: error instanceof Error ? error.message : String(error),
      });
      return;
    }
    if (upstream.status === 403) {
      await upstream.body?.cancel().catch(() => undefined);
      res.status(502).json({
        error: "El CDN sigue devolviendo 403 tras reextraer",
        level: 1,
        detail: `URL: ${effectiveUrl}`,
      });
      return;
    }
  }

  if (upstream.status >= 400 && upstream.status !== 416) {
    const detail = await upstream.text().catch(() => "");
    res.status(upstream.status === 403 ? 502 : upstream.status).json({
      error: `El CDN respondió HTTP ${upstream.status}`,
      level: context ? 1 : 0,
      detail: detail.slice(0, 500),
    });
    return;
  }

  const contentType = (upstream.headers.get("content-type") ?? "").toLowerCase();
  const isM3u8ByUrl = /\.m3u8(?:\?|#|$)/i.test(effectiveUrl);
  const isM3u8ByType = /mpegurl/.test(contentType);

  if (!isM3u8ByUrl && !isM3u8ByType) {
    res.status(upstream.status);
    copyStreamHeaders(upstream, res);
    if (req.method === "HEAD" || !upstream.body) {
      res.end();
      return;
    }
    const body = Readable.fromWeb(upstream.body as never);
    body.on("error", () => {
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.destroy();
      }
    });
    res.on("close", () => body.destroy());
    body.pipe(res);
    return;
  }

  const playlist = await upstream.text();
  if (!/^\s*#EXTM3U/i.test(playlist)) {
    // Content-Type engañoso: se devuelve el contenido tal cual.
    res.status(upstream.status);
    res.setHeader("Content-Type", contentType || "application/octet-stream");
    res.setHeader("Content-Length", Buffer.byteLength(playlist));
    res.end(playlist);
    return;
  }

  const rewritten = rewritePlaylist(
    playlist,
    upstream.url || effectiveUrl,
    effectiveReferer,
    `${req.protocol}://${req.get("host")}`,
  );
  const body = Buffer.from(rewritten, "utf8");
  res.status(200);
  res.setHeader("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
  res.setHeader("Content-Length", String(body.length));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=0, no-store");
  res.end(body);
}
