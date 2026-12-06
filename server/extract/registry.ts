import type { Extractor } from "./common.js";
import { jiruLatino } from "./jiruLatino.js";
import { jiruplus } from "./jiruplus.js";

export interface ResolvedSource {
  key: string;
  extractor: Extractor;
}

const EXTRACTORS: Record<string, Extractor> = {
  jiruplus,
  jirulatino: jiruLatino,
};

/**
 * `jiruLatino`, `jirulatino` y `JIRULATINO` resuelven al mismo extractor.
 * El nombre canónico que se usa en cachés es la clave de EXTRACTORS.
 */
export function resolveSource(input: string): ResolvedSource | null {
  const normalized = String(input ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (normalized === "jiruplus") return { key: "jiruplus", extractor: jiruplus };
  if (normalized === "jirulatino") {
    return { key: "jirulatino", extractor: jiruLatino };
  }
  if (EXTRACTORS[normalized]) {
    return { key: normalized, extractor: EXTRACTORS[normalized] };
  }
  return null;
}
