import { cacheDelete, cacheGet, cacheSet } from "./cache.js";
import { config } from "./config.js";

/**
 * Cabeceras internas que necesita el proxy para pedir un stream.
 * Nunca se serializan al navegador: el cliente solo recibe una URL de proxy.
 */
export interface StreamContext {
  source: string;
  pageUrl: string;
  referer: string;
  headers: Record<string, string>;
}

const TTL_MS = config.cacheTtlMs;

function key(streamUrl: string): string {
  return `stream:${streamUrl}`;
}

export function setStreamContext(streamUrl: string, context: StreamContext): void {
  cacheSet(key(streamUrl), context, TTL_MS);
}

export function getStreamContext(streamUrl: string): StreamContext | undefined {
  return cacheGet<StreamContext>(key(streamUrl));
}

export function deleteStreamContext(streamUrl: string): void {
  cacheDelete(key(streamUrl));
}

export { TTL_MS as STREAM_CONTEXT_TTL_MS };
