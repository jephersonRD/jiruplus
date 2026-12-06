/**
 * Caché en memoria con TTL y tamaño máximo.
 *
 * Se usa para las extracciones y para recordar las cabeceras con las que el
 * proxy debe pedir cada stream. No hay persistencia: si el proceso se reinicia,
 * se vuelve a extraer.
 */

import { config } from "./config.js";

interface Entry<T> {
  value: T;
  expiresAt: number;
  savedAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_ENTRIES = config.cacheMaxEntries;

function purgeExpired(now = Date.now()) {
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}

function enforceLimit() {
  while (store.size > MAX_ENTRIES) {
    let oldestKey: string | null = null;
    let oldestAt = Number.POSITIVE_INFINITY;
    for (const [key, entry] of store) {
      if (entry.savedAt < oldestAt) {
        oldestAt = entry.savedAt;
        oldestKey = key;
      }
    }
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

const sweeper = setInterval(() => purgeExpired(), 60_000);
sweeper.unref?.();

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key) as Entry<T> | undefined;
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): T {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    savedAt: Date.now(),
  });
  purgeExpired();
  enforceLimit();
  return value;
}

export function cacheDelete(key: string): void {
  store.delete(key);
  inflight.delete(key);
}

export function cacheDeletePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) inflight.delete(key);
  }
}

/** Evita extracciones duplicadas cuando llegan peticiones simultáneas. */
export async function cached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== undefined) return hit;

  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;

  const task = (async () => {
    try {
      const value = await loader();
      return cacheSet(key, value, ttlMs);
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}

export function cacheStats() {
  purgeExpired();
  return { entries: store.size, inflight: inflight.size, maxEntries: MAX_ENTRIES };
}
