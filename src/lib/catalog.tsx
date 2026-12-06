import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Anime, Collection } from "./data";

/* ------------------------------------------------------------------ */
/* Esquema del snapshot real                                          */
/* ------------------------------------------------------------------ */

export interface CatalogEpisode {
  number: number;
  title: string;
  cover: string;
  url: string;
}

export interface CatalogEpisodeGroup {
  provider: string;
  providerName: string;
  language: string;
  url: string;
  episodes: CatalogEpisode[];
}

export interface CatalogSource {
  provider: string;
  providerName: string;
  id: string;
  title: string;
  cover: string;
  language: string;
  year: number | null;
  url: string;
}

export interface CatalogItem extends Anime {
  providerIds: string[];
  sources: CatalogSource[];
  language: string;
  metadataStatus: "detallada" | "índice";
  episodesKnown: number;
  episodes: CatalogEpisodeGroup[];
  externalUrl: string;
  catalogRank: number;
}

export interface CatalogLatestEpisode {
  animeId: string;
  title: string;
  episode: number;
  episodeTitle: string;
  cover: string;
  date: string;
  language: string;
  url: string;
}

export interface CatalogProviderInfo {
  id: string;
  name: string;
  site: string;
  language: string;
  description: string;
  count: number;
  ok: boolean;
}

export interface CatalogPayload {
  generatedAt: string;
  sources: Record<string, unknown>;
  totals: {
    titles: number;
    detailed: number;
    basic: number;
    genres: number;
    episodes: number;
  };
  providers: CatalogProviderInfo[];
  home: {
    hero: string[];
    trending: string[];
    popular: string[];
    recent: string[];
    classics: string[];
    recommended: string[];
    latestEpisodes: CatalogLatestEpisode[];
  };
  items: CatalogItem[];
}

/* ------------------------------------------------------------------ */
/* Colecciones y atmósferas editoriales                                */
/* ------------------------------------------------------------------ */

interface CollectionDefinition {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  genres: string[];
}

const COLLECTION_DEFS: CollectionDefinition[] = [
  {
    id: "mundos-imposibles",
    eyebrow: "Colección 01",
    title: "Mundos imposibles",
    description:
      "Fantasía, ciencia ficción e isekai donde el escenario también es un personaje.",
    genres: ["Fantasía", "Ciencia Ficción", "Isekai", "Magia", "Mecha"],
  },
  {
    id: "silencio-de-las-cosas",
    eyebrow: "Colección 02",
    title: "El silencio de las cosas",
    description:
      "Música, duelo y objetos que guardan la memoria de quienes los tocaron.",
    genres: ["Música", "Drama", "Recuerdos", "Josei", "Romance"],
  },
  {
    id: "cuando-cae-la-lluvia",
    eyebrow: "Colección 03",
    title: "Cuando cae la lluvia",
    description:
      "Misterio urbano, neones y calles que revelan lo que la ciudad esconde.",
    genres: ["Misterio", "Suspenso", "Sobrenatural", "Psicológico", "Terror"],
  },
  {
    id: "lejos-de-casa",
    eyebrow: "Colección 04",
    title: "Lejos de casa",
    description:
      "Viajes, exilios y el instante exacto en el que un lugar se convierte en hogar.",
    genres: ["Aventura", "Acción", "Histórico", "Shounen", "Seinen"],
  },
];

export const MOODS = [
  { id: "Para pensar", note: "Historias que se quedan" },
  { id: "Para llorar", note: "Tragedias íntimas" },
  { id: "De noche", note: "Después de medianoche" },
  { id: "Para maratón", note: "Sin pausa posible" },
  { id: "Para sentir", note: "Calma y melancolía" },
  { id: "Épicas", note: "Mundos que recordarás" },
];

/* ------------------------------------------------------------------ */
/* Carga y caché                                                       */
/* ------------------------------------------------------------------ */

const CACHE_NAME = "jiruhub-catalog-v2";
const catalogUrl = () => new URL("data/catalog.json", document.baseURI).href;

const isPayload = (value: unknown): value is CatalogPayload => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CatalogPayload>;
  return (
    typeof candidate.generatedAt === "string" &&
    Array.isArray(candidate.items) &&
    candidate.items.length > 0
  );
};

const readCache = async (): Promise<CatalogPayload | null> => {
  try {
    if (!("caches" in window)) return null;
    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(catalogUrl());
    if (!response) return null;
    const data = await response.json();
    return isPayload(data) ? data : null;
  } catch {
    return null;
  }
};

const writeCache = async (data: CatalogPayload) => {
  try {
    if (!("caches" in window)) return;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      catalogUrl(),
      new Response(JSON.stringify(data), {
        headers: { "Content-Type": "application/json" },
      })
    );
  } catch {
    /* La caché es opcional; el snapshot sigue funcionando sin ella. */
  }
};

const fetchCatalog = async (signal?: AbortSignal): Promise<CatalogPayload> => {
  let response: Response;
  try {
    response = await fetch(catalogUrl(), { cache: "no-store", signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error("No se pudo conectar con el snapshot del catálogo.");
  }
  if (!response.ok) {
    throw new Error(`El servidor respondió ${response.status}.`);
  }
  const data = await response.json();
  if (!isPayload(data)) {
    throw new Error("El snapshot del catálogo llegó vacío o incompleto.");
  }
  return data;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "fecha desconocida";
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

/* ------------------------------------------------------------------ */
/* Contexto                                                            */
/* ------------------------------------------------------------------ */

interface CatalogContextValue {
  status: "loading" | "ready" | "error";
  error: string | null;
  refreshing: boolean;
  stale: boolean;
  payload: CatalogPayload | null;
  items: CatalogItem[];
  providers: CatalogProviderInfo[];
  totals: CatalogPayload["totals"] | null;
  updatedAt: string;
  updatedLabel: string;
  refresh: () => void;
  getItem: (id: string) => CatalogItem | undefined;
  search: (query: string, limit?: number) => CatalogItem[];
  relatedItems: (item: CatalogItem, limit?: number) => CatalogItem[];
  genreList: string[];
  genreCounts: { genre: string; count: number }[];
  collections: Collection[];
  moodList: { id: string; note: string; count: number }[];
  home: {
    hero: CatalogItem[];
    trending: CatalogItem[];
    popular: CatalogItem[];
    recent: CatalogItem[];
    classics: CatalogItem[];
    recommended: CatalogItem[];
    latestEpisodes: (CatalogLatestEpisode & { item?: CatalogItem })[];
  };
  latestEpisodes: (CatalogLatestEpisode & { item?: CatalogItem })[];
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

const EMPTY_HOME = {
  hero: [],
  trending: [],
  popular: [],
  recent: [],
  classics: [],
  recommended: [],
  latestEpisodes: [],
} as unknown as CatalogContextValue["home"];

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<CatalogPayload | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stale, setStale] = useState(false);
  const payloadRef = useRef<CatalogPayload | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  const commit = useCallback((data: CatalogPayload) => {
    payloadRef.current = data;
    setPayload(data);
    setStatus("ready");
  }, []);

  const load = useCallback(
    async (force: boolean) => {
      controller.current?.abort();
      const next = new AbortController();
      controller.current = next;
      setError(null);
      setRefreshing(true);

      if (!force) {
        const cached = await readCache();
        if (!mounted.current) return;
        if (cached) {
          commit(cached);
          setStale(true);
        }
      }

      try {
        const fresh = await fetchCatalog(next.signal);
        if (!mounted.current) return;
        const current = payloadRef.current;
        if (force || !current || current.generatedAt !== fresh.generatedAt) {
          commit(fresh);
          void writeCache(fresh);
        }
        setStale(false);
      } catch (loadError) {
        if (
          !mounted.current ||
          (loadError instanceof DOMException && loadError.name === "AbortError")
        ) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "No se pudo cargar el catálogo real.";
        setError(message);
        if (!payloadRef.current) {
          setStatus("error");
        } else {
          setStale(true);
        }
      } finally {
        if (mounted.current) setRefreshing(false);
      }
    },
    [commit]
  );

  useEffect(() => {
    mounted.current = true;
    void load(false);
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  const items = payload?.items ?? [];

  const byId = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of items) {
      map.set(item.id, item);
      for (const source of item.sources) {
        map.set(`${source.provider}:${source.id}`, item);
      }
    }
    return map;
  }, [items]);

  const getItem = useCallback(
    (id: string) => byId.get(id) ?? byId.get(decodeURIComponent(id)),
    [byId]
  );

  const genreCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const genre of item.genres) {
        counts.set(genre, (counts.get(genre) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre, "es"));
  }, [items]);

  const genreList = useMemo(
    () => genreCounts.map((entry) => entry.genre),
    [genreCounts]
  );

  const moodList = useMemo(
    () =>
      MOODS.map((mood) => ({
        ...mood,
        count: items.filter((item) => item.moods.includes(mood.id)).length,
      })),
    [items]
  );

  const collections = useMemo<Collection[]>(() => {
    return COLLECTION_DEFS.map((definition) => {
      const matches = items
        .filter(
          (item) =>
            item.poster &&
            item.genres.some((genre) => definition.genres.includes(genre))
        )
        .sort((a, b) => a.catalogRank - b.catalogRank);
      return {
        id: definition.id,
        eyebrow: definition.eyebrow,
        title: definition.title,
        description: definition.description,
        image: matches[0]?.backdrop || matches[0]?.poster || "",
        titleIds: matches.slice(0, 12).map((item) => item.id),
      };
    });
  }, [items]);

  const search = useCallback(
    (query: string, limit = 24) => {
      const words = query
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/\s+/)
        .filter(Boolean);
      if (!words.length) return [];
      const matches: { item: CatalogItem; score: number }[] = [];
      for (const item of items) {
        const title = item.title.toLowerCase();
        const haystack = [
          item.title,
          item.originalTitle,
          ...item.genres,
          ...item.moods,
          item.synopsis,
          item.language,
          String(item.year),
        ]
          .join(" ")
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        if (!words.every((word) => haystack.includes(word))) continue;
        const normalizedTitle = title
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        const score = normalizedTitle.startsWith(words.join(" "))
          ? 0
          : normalizedTitle.includes(words.join(" "))
            ? 1
            : 2;
        matches.push({ item, score });
      }
      return matches
        .sort((a, b) => a.score - b.score || a.item.catalogRank - b.item.catalogRank)
        .slice(0, limit)
        .map((entry) => entry.item);
    },
    [items]
  );

  const relatedItems = useCallback(
    (item: CatalogItem, limit = 6) => {
      const genres = new Set(item.genres);
      return items
        .filter(
          (candidate) =>
            candidate.id !== item.id &&
            candidate.poster &&
            candidate.genres.some((genre) => genres.has(genre))
        )
        .sort((a, b) => {
          const aMatches = a.genres.filter((genre) => genres.has(genre)).length;
          const bMatches = b.genres.filter((genre) => genres.has(genre)).length;
          return bMatches - aMatches || a.catalogRank - b.catalogRank;
        })
        .slice(0, limit);
    },
    [items]
  );

  const home = useMemo<CatalogContextValue["home"]>(() => {
    if (!payload) return EMPTY_HOME;
    const pick = (ids: string[]) =>
      ids.map((id) => byId.get(id)).filter((item): item is CatalogItem => Boolean(item));
    const latestEpisodes = payload.home.latestEpisodes.map((episode) => ({
      ...episode,
      item: byId.get(episode.animeId),
    }));
    return {
      hero: pick(payload.home.hero),
      trending: pick(payload.home.trending),
      popular: pick(payload.home.popular),
      recent: pick(payload.home.recent),
      classics: pick(payload.home.classics),
      recommended: pick(payload.home.recommended),
      latestEpisodes,
    };
  }, [payload, byId]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      status,
      error,
      refreshing,
      stale,
      payload,
      items,
      providers: payload?.providers ?? [],
      totals: payload?.totals ?? null,
      updatedAt: payload?.generatedAt ?? "",
      updatedLabel: payload ? formatDate(payload.generatedAt) : "",
      refresh,
      getItem,
      search,
      relatedItems,
      genreList,
      genreCounts,
      collections,
      moodList,
      home,
      latestEpisodes: home.latestEpisodes,
    }),
    [
      status,
      error,
      refreshing,
      stale,
      payload,
      items,
      refresh,
      getItem,
      search,
      relatedItems,
      genreList,
      genreCounts,
      collections,
      moodList,
      home,
    ]
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used inside CatalogProvider");
  }
  return context;
}
