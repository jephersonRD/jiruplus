import { cacheDelete, cached } from "../cache.js";
import { config } from "../config.js";
import { setStreamContext } from "../streamContext.js";
import { ExtractionError, type LadderResult, runLadder } from "./common.js";
import { resolveSource } from "./registry.js";

export const EXTRACT_TTL_MS = config.cacheTtlMs;

function withTimeout<T>(task: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(
        new ExtractionError(
          "La extracción tardó demasiado",
          1,
          `Se superaron ${ms} ms esperando al extractor`,
        ),
      );
    }, ms);
    timer.unref?.();
  });
  return Promise.race([task, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export interface ExtractResponse {
  streamUrl: string;
  referer: string;
  /** Cabeceras seguras para el cliente (sin cookies ni tokens). */
  headers: Record<string, string>;
  expiresAt: string;
  level: 1 | 2 | 3;
}

export interface ExtractOptions {
  force?: boolean;
}

function cacheKey(source: string, pageUrl: string): string {
  return `extract:${source}:${pageUrl}`;
}

function safeHeaders(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.toLowerCase();
    if (lower === "cookie" || lower === "set-cookie" || lower === "authorization") {
      continue;
    }
    out[name] = value;
  }
  return out;
}

export async function extractEpisode(
  sourceInput: string,
  pageUrl: string,
  options: ExtractOptions = {},
): Promise<{ result: ExtractResponse; canonicalSource: string }> {
  const resolved = resolveSource(sourceInput);
  if (!resolved) {
    throw new Error(`Fuente desconocida: ${sourceInput}`);
  }
  const { key: source, extractor } = resolved;

  if (extractor.acceptsUrl && !extractor.acceptsUrl(pageUrl)) {
    throw new Error(`La URL no pertenece a ${source}`);
  }

  const key = cacheKey(source, pageUrl);
  if (options.force) cacheDelete(key);

  const result = await cached<LadderResult>(key, EXTRACT_TTL_MS, async () => {
    const ladder = await withTimeout(
      runLadder(extractor, pageUrl),
      config.extractTimeoutMs,
    );
    return ladder;
  });

  setStreamContext(result.streamUrl, {
    source,
    pageUrl,
    referer: result.referer,
    headers: result.headers,
  });

  return {
    canonicalSource: source,
    result: {
      streamUrl: result.streamUrl,
      referer: result.referer,
      headers: safeHeaders(result.headers),
      expiresAt: result.expiresAt,
      level: result.level,
    },
  };
}

export function invalidateExtraction(source: string, pageUrl: string): void {
  cacheDelete(cacheKey(source, pageUrl));
}
