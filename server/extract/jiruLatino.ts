/**
 * Extractor de JiruHub Latino (Terabox).
 *
 * Portado de `JiruHub/extensions/jiruhublatino.js` v0.3.5: shorturlinfo,
 * firma HMAC-SHA1 y URL `share/streaming`. Las credenciales de la extensión
 * viven solo aquí, en el servidor, y nunca se envían al navegador.
 */

import { createHmac } from "node:crypto";
import {
  type ExtractedStream,
  type Extractor,
  fetchText,
  fixUrl,
  looksLikePlaylist,
  requestJson,
  DESKTOP_UA,
} from "./common.js";

const SITE = "https://www.1024terabox.com";
const UA = DESKTOP_UA;

const DEFAULT_BROWSERID =
  "f3lSz4SO7FJXE976igfrrFrHKTeWOD9nm1jHBIhZO54VDCwWQotBL4RQBAY=";

const DEFAULT_COOKIE_PARTS = [
  ["browserid", DEFAULT_BROWSERID],
  ["ndus", "YVNSEixteHui_k6a80v4Fx9XOCXArSUsYv88dmW9"],
  ["csrfToken", "SkgQp-D4uG6lOHvrA8wPon_n"],
  [
    "ndut_fmt",
    "E77AFA38699B6BD301C94607771C65ED237DAF8B295D96144AA4804099762763",
  ],
  [
    "ndut_fmv",
    "24ec792dd5362ccdf87a18a3d015ca10adbbc65b68138f2368d0a1bdfd707550806968ab2d4d8ccd9c70663762f899afc3265a5022725df5f3609e35fe460da873b949971e174f755da282e922f592e5cacb45d9779dccf5d59c8633ddbe130abe4a26f6d7a4f87e5443f5e5ecc4a0ff",
  ],
  [
    "ab_sr",
    "1.0.1_MGRlYzc0MzJlNGQ0Y2M3ZDIxYzhkN2FhODQzN2EzYTg0MDkxYjEwNmEwOTc1ZDk3ODdmZjY0NGRlZDZiMDNlNDhkZTc0MTEyNTJiZWQ3NTA0YzU3NDhhZmJjNzg5NGYyYWQzY2E3NWEyYjY2OGY5OTM4NzllNTY4MzNiNzBiYzZkMTAyZTAwZGIwMjMwYmI3NzBkYTQ0ZTA3NDFjOGZlNA==",
  ],
  ["lang", "en"],
];

function browserId(): string {
  return process.env.TERABOX_BROWSERID || DEFAULT_BROWSERID;
}

function cookieString(): string {
  if (process.env.TERABOX_COOKIE) return process.env.TERABOX_COOKIE;
  return DEFAULT_COOKIE_PARTS.map(
    ([name, value]) => `${name}=${name === "browserid" ? browserId() : value}`,
  ).join("; ");
}

function teraboxHeaders(includeCookie = true): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": UA,
    Referer: `${SITE}/`,
    Origin: SITE,
  };
  if (includeCookie) headers.Cookie = cookieString();
  return headers;
}

interface ShortUrlInfo {
  errno?: number;
  shareid?: string | number;
  uk?: string | number;
  list?: {
    fs_id?: string | number;
    server_filename?: string;
    isdir?: string | number;
  }[];
}

function createStream(
  streamUrl: string,
  headers: Record<string, string>,
  expiresAt?: string,
): ExtractedStream {
  return {
    streamUrl,
    referer: headers.Referer || `${SITE}/`,
    headers: { ...headers },
    expiresAt:
      expiresAt && !Number.isNaN(Date.parse(expiresAt))
        ? new Date(expiresAt).toISOString()
        : new Date(Date.now() + 10 * 60_000).toISOString(),
  };
}

export const jiruLatino: Extractor = {
  id: "jirulatino",

  acceptsUrl(pageUrl: string): boolean {
    try {
      const host = new URL(pageUrl).hostname.toLowerCase();
      return (
        host === "1024terabox.com" ||
        host.endsWith(".1024terabox.com") ||
        host === "terabox.com" ||
        host.endsWith(".terabox.com")
      );
    } catch {
      return false;
    }
  },

  async direct(pageUrl: string): Promise<ExtractedStream | null> {
    const url = fixUrl(pageUrl);

    if (/\.mp4(?:\?|#|$)/i.test(url)) {
      return createStream(url, teraboxHeaders());
    }

    const surlMatch = url.match(/\/s\/([a-zA-Z0-9_-]+)/);
    if (!surlMatch) {
      throw new Error("La URL no contiene un enlace /s/<surl> de Terabox");
    }
    const surl = surlMatch[1];

    const infoUrl =
      `${SITE}/api/shorturlinfo?shorturl=${encodeURIComponent(surl)}` +
      "&root=1&app_id=250528&web=1&channel=dubox&clienttype=0";
    const info = await requestJson<ShortUrlInfo>(infoUrl, {
      headers: teraboxHeaders(),
      timeoutMs: 20_000,
    });

    if (info.status >= 400) {
      throw new Error(`Terabox shorturlinfo respondió HTTP ${info.status}`);
    }
    if (info.data.errno !== 0) {
      throw new Error(`Terabox shorturlinfo errno=${info.data.errno ?? "desconocido"}`);
    }
    const file = info.data.list?.[0];
    if (!file?.fs_id) {
      throw new Error("Terabox no devolvió ningún archivo para ese enlace");
    }
    if (String(file.isdir) === "1") {
      throw new Error("El enlace de Terabox apunta a una carpeta, no a un vídeo");
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const sign = createHmac("sha1", "iuuPc64E4Fhn0rTXEzrnbLph0o5qyEEa")
      .update(`0dubox${browserId()}${timestamp}`)
      .digest("hex");

    const streamUrl =
      `${SITE}/share/streaming` +
      `?uk=${info.data.uk}` +
      `&shareid=${info.data.shareid}` +
      "&type=M3U8_FLV_264_360" +
      `&fid=${file.fs_id}` +
      `&sign=${sign}` +
      `&timestamp=${timestamp}` +
      "&esl=1&isplayer=1&ehps=1&clienttype=0&app_id=250528&web=1&channel=dubox";

    // El CDN devuelve 403 si la firma no vale. Se comprueba antes de cachear.
    const probe = await fetch(streamUrl, {
      headers: { ...teraboxHeaders(), Range: "bytes=0-1023" },
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
    const contentType = probe.headers.get("content-type") ?? "";
    if (probe.status >= 400) {
      await probe.body?.cancel().catch(() => undefined);
      throw new Error(`Terabox share/streaming respondió HTTP ${probe.status}`);
    }
    const preview = await probe.text();
    if (/text\/html/i.test(contentType) && !looksLikePlaylist(preview)) {
      throw new Error("Terabox devolvió HTML en vez de una playlist");
    }
    if (!looksLikePlaylist(preview) && !/video|mpegurl|octet-stream/i.test(contentType)) {
      throw new Error(
        `Terabox devolvió un contenido inesperado (${contentType || "sin content-type"})`,
      );
    }

    return createStream(streamUrl, teraboxHeaders());
  },

  async playwrightTarget(pageUrl: string): Promise<string> {
    return fixUrl(pageUrl);
  },

  refererFor(): string {
    return `${SITE}/`;
  },
};
