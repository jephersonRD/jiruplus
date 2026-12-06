/**
 * Escalera de extracción compartida.
 *
 * Nivel 1: HTTP directo, reimplementando exactamente lo que hace la extensión.
 * Nivel 2: Chromium headless escuchando respuestas .m3u8/.mp4.
 * Nivel 3: Chromium headless + el JavaScript que use la extensión, si lo hay.
 *
 * El nivel 1 nunca se salta. Cada extractor concreto solo aporta su `direct()`
 * y, si algún día hace falta, su script de nivel 3.
 */

import { chromium, type Browser, type BrowserContext, type Page, type Response as PlaywrightResponse } from "playwright";
import { config } from "../config.js";

export const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

export const HTML_ACCEPT =
  "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

export interface ExtractedStream {
  streamUrl: string;
  referer: string;
  headers: Record<string, string>;
  expiresAt: string;
}

export interface LadderResult extends ExtractedStream {
  level: 1 | 2 | 3;
}

export interface Extractor {
  id: string;
  direct(pageUrl: string): Promise<ExtractedStream | null>;
  /** Nivel 2: URL concreta que debe abrir Chromium (embed o página de episodio). */
  playwrightTarget?: (pageUrl: string) => Promise<string | null>;
  /** Nivel 3: JS literal que la extensión ejecutaría en la página. */
  evaluateScript?: (pageUrl: string) => string;
  /** Referer con el que el CDN espera los bytes. */
  refererFor?: (streamUrl: string, pageUrl: string) => string;
  /** Validación opcional de URLs aceptadas para este extractor. */
  acceptsUrl?: (pageUrl: string) => boolean;
}

export class ExtractionError extends Error {
  level: number;
  detail: string;
  status?: number;

  constructor(message: string, level: number, detail: string, status?: number) {
    super(message);
    this.name = "ExtractionError";
    this.level = level;
    this.detail = detail;
    this.status = status;
  }
}

export function isStreamUrl(value: string): boolean {
  return /\.(?:m3u8|mp4)(?:\?|#|$)/i.test(value);
}

export function originOf(value: string): string {
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

export function fixUrl(value: string, base?: string): string {
  let out = String(value ?? "")
    .replace(/\\\//g, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/&amp;/gi, "&")
    .replace(/&#0?38;/g, "&")
    .replace(/&quot;/gi, '"')
    .trim();

  if (!out) return "";
  if (out.startsWith("//")) out = "https:" + out;
  if (/^https?:\/\//i.test(out)) return out;
  if (base) {
    try {
      return new URL(out, base).toString();
    } catch {
      return "";
    }
  }
  return out;
}

export function decodeEntities(value: string): string {
  return String(value ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

export function cleanText(value: string): string {
  return decodeEntities(String(value ?? "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function base64Decode(value: string): string {
  const normalized = String(value ?? "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/[^A-Za-z0-9+/]/g, "");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

export function randomString(length: number): string {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let index = 0; index < length; index += 1) {
    out += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return out;
}

export async function fetchText(
  url: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    method?: string;
    body?: string;
    retries?: number;
  } = {},
): Promise<{ text: string; status: number; contentType: string; finalUrl: string }> {
  const { headers = {}, timeoutMs = 20_000, retries = 1 } = options;
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: options.method ?? "GET",
        body: options.body,
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      return {
        text,
        status: response.status,
        contentType: response.headers.get("content-type") ?? "",
        finalUrl: response.url || url,
      };
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`No se pudo pedir ${url}`);
}

export async function requestJson<T = unknown>(
  url: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    method?: string;
    body?: string;
  } = {},
): Promise<{ data: T; status: number; text: string }> {
  const result = await fetchText(url, { ...options, retries: 0 });
  let data: T;
  try {
    data = JSON.parse(result.text) as T;
  } catch {
    throw new Error(`Respuesta no JSON (${result.status}) de ${url}`);
  }
  return { data, status: result.status, text: result.text };
}

export function looksLikePlaylist(text: string): boolean {
  return /^\s*#EXTM3U/i.test(text);
}

/* -------------------------------------------------------------------------- */
/* Nivel 2 y 3: Chromium headless                                             */
/* -------------------------------------------------------------------------- */

let activeSlots = 0;
interface SlotWaiter {
  resolve: () => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}
const slotWaiters: SlotWaiter[] = [];

function makeRelease(): () => void {
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeSlots = Math.max(0, activeSlots - 1);
    const next = slotWaiters.shift();
    if (next) next.resolve();
  };
}

async function acquireSlot(): Promise<() => void> {
  if (activeSlots < config.playwrightMaxConcurrency) {
    activeSlots += 1;
    return makeRelease();
  }

  return new Promise<() => void>((resolve, reject) => {
    const waiter: SlotWaiter = {
      resolve: () => {
        clearTimeout(waiter.timer);
        activeSlots += 1;
        resolve(makeRelease());
      },
      reject,
      timer: setTimeout(() => {
        const index = slotWaiters.indexOf(waiter);
        if (index >= 0) slotWaiters.splice(index, 1);
        reject(
          new Error(
            "Todos los navegadores están ocupados; intenta de nuevo en unos segundos.",
          ),
        );
      }, config.extractTimeoutMs),
    };
    waiter.timer.unref?.();
    slotWaiters.push(waiter);
  });
}

/** No hay navegador global: cada extracción abre y cierra el suyo. */
export async function closeBrowser(): Promise<void> {
  // Se conserva para el apagado ordenado del proceso.
}

interface CapturedStream {
  url: string;
  contentType: string;
}

function isCaptureCandidate(url: string, contentType: string): boolean {
  if (!/^https?:/i.test(url)) return false;
  if (/\.(?:m3u8|mp4)(?:\?|#|$)/i.test(url)) return true;
  return /mpegurl|video\/mp4/i.test(contentType);
}

async function withPage<T>(
  pageUrl: string,
  run: (page: Page, capture: () => Promise<CapturedStream | null>) => Promise<T>,
): Promise<T> {
  const release = await acquireSlot();
  let browser: Browser | null = null;
  let context: BrowserContext | null = null;
  let page: Page | null = null;
  let onResponse: ((response: PlaywrightResponse) => void) | null = null;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    });
    context = await browser.newContext({
      userAgent: MOBILE_UA,
      viewport: { width: 412, height: 915 },
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: {
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      },
    });
    page = await context.newPage();

    let resolveCapture: ((value: CapturedStream | null) => void) | null = null;
    const captured = new Promise<CapturedStream | null>((resolve) => {
      resolveCapture = resolve;
    });

    onResponse = (response: PlaywrightResponse) => {
      const url = response.url();
      const contentType = response.headers()["content-type"] ?? "";
      if (isCaptureCandidate(url, contentType)) {
        resolveCapture?.({
          url,
          contentType,
        });
      }
    };

    page.on("response", onResponse);
    await page.route("**/*", async (route) => {
      const type = route.request().resourceType();
      if (type === "image" || type === "font") {
        await route.abort();
        return;
      }
      await route.continue();
    });

    const capture = async () => {
      const timeout = page!.waitForTimeout(25_000).then(() => null);
      return Promise.race([captured, timeout]);
    };

    await page.goto(pageUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
    return await run(page, capture);
  } finally {
    if (page && onResponse) page.off("response", onResponse);
    await context?.close().catch(() => undefined);
    await browser?.close().catch(() => undefined);
    release();
  }
}

/** Nivel 2: abrir la página y quedarse con la primera respuesta de vídeo. */
export async function captureStream(pageUrl: string): Promise<CapturedStream | null> {
  return withPage(pageUrl, async (_page, capture) => capture());
}

/** Nivel 3: ejecutar el JS literal de la extensión en el contexto de la página. */
export async function evaluateStream(
  pageUrl: string,
  script: string,
): Promise<string | null> {
  return withPage(pageUrl, async (page) => {
    const result = await page.evaluate(script);
    if (typeof result === "string") return fixUrl(result, pageUrl) || null;
    if (result && typeof result === "object") {
      const candidate = (result as { url?: unknown; streamUrl?: unknown }).url ??
        (result as { streamUrl?: unknown }).streamUrl;
      if (typeof candidate === "string") return fixUrl(candidate, pageUrl) || null;
    }
    return null;
  });
}

/* -------------------------------------------------------------------------- */
/* Escalera                                                                   */
/* -------------------------------------------------------------------------- */

export async function runLadder(
  extractor: Extractor,
  pageUrl: string,
): Promise<LadderResult> {
  const failures: string[] = [];
  let lastLevel = 1;

  /* Nivel 1 ---------------------------------------------------------------- */
  try {
    const direct = await extractor.direct(pageUrl);
    if (direct?.streamUrl) {
      return {
        ...direct,
        streamUrl: fixUrl(direct.streamUrl, pageUrl),
        level: 1,
      };
    }
    failures.push("nivel 1: sin stream directo");
  } catch (error) {
    failures.push(
      `nivel 1: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  /* Nivel 2 ---------------------------------------------------------------- */
  lastLevel = 2;
  try {
    const target = (await extractor.playwrightTarget?.(pageUrl)) || pageUrl;
    const captured = await captureStream(target);
    if (captured) {
      const referer =
        extractor.refererFor?.(captured.url, target) ?? originOf(target) ?? target;
      return {
        streamUrl: fixUrl(captured.url, target),
        referer: referer || target,
        headers: {
          Referer: referer || target,
          Origin: originOf(referer || target),
          "User-Agent": MOBILE_UA,
        },
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        level: 2,
      };
    }
    failures.push("nivel 2: Chromium no capturó ninguna respuesta .m3u8/.mp4");
  } catch (error) {
    failures.push(
      `nivel 2: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  /* Nivel 3 ---------------------------------------------------------------- */
  const script = extractor.evaluateScript?.(pageUrl);
  if (script) {
    lastLevel = 3;
    try {
      const evaluated = await evaluateStream(pageUrl, script);
      if (evaluated) {
        const referer =
          extractor.refererFor?.(evaluated, pageUrl) ?? originOf(pageUrl) ?? pageUrl;
        return {
          streamUrl: evaluated,
          referer: referer || pageUrl,
          headers: {
            Referer: referer || pageUrl,
            Origin: originOf(referer || pageUrl),
            "User-Agent": MOBILE_UA,
          },
          expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
          level: 3,
        };
      }
      failures.push("nivel 3: el JS de la extensión no devolvió una URL");
    } catch (error) {
      failures.push(
        `nivel 3: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  throw new ExtractionError(
    "No se pudo resolver el vídeo",
    lastLevel,
    failures.join(" | "),
  );
}

/* -------------------------------------------------------------------------- */
/* Utilidades de desempacado que usan varias fuentes                          */
/* -------------------------------------------------------------------------- */

/** Extrae el <script> que contiene un marcador. */
export function locateScript(html: string, marker: string): string {
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    if (
      match[1].includes(marker) &&
      match[1].includes("eval(function(p,a,c,k,e")
    ) {
      return match[1];
    }
  }
  return html;
}

/** Desempaqueta el packer clásico de Dean Edwards. */
export function unpack(source: string): string {
  if (!source || typeof source !== "string") return "";
  const match = source.match(
    /}\s*\(\s*'((?:[^'\\]|\\.)*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'((?:[^'\\]|\\.)*)'\.split\(/,
  );
  if (!match) return "";

  let payload = unescapeJs(match[1]);
  const base = Number.parseInt(match[2], 10);
  const count = Number.parseInt(match[3], 10);
  const words = match[4].split("|");

  const encode = (index: number): string => {
    let prefix = "";
    if (index >= base) prefix = encode(Math.floor(index / base));
    const digit = index % base;
    return (
      prefix +
      (digit > 35 ? String.fromCharCode(digit + 29) : digit.toString(36))
    );
  };

  for (let index = count - 1; index >= 0; index -= 1) {
    if (words[index]) {
      payload = payload.replace(
        new RegExp(`\\b${encode(index)}\\b`, "g"),
        words[index],
      );
    }
  }
  return payload;
}

function unescapeJs(value: string): string {
  let out = "";
  for (let index = 0; index < value.length; index += 1) {
    const char = value.charAt(index);
    if (char === "\\" && index + 1 < value.length) {
      const next = value.charAt(index + 1);
      if (next === "n") out += "\n";
      else if (next === "r") out += "\r";
      else if (next === "t") out += "\t";
      else out += next;
      index += 1;
    } else {
      out += char;
    }
  }
  return out;
}
