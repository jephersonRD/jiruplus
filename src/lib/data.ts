/**
 * JIRUHUB — tipos compartidos del catálogo
 * ------------------------------------------------------------------
 * Los datos reales viven en `public/data/catalog.json` y se cargan a
 * través de `lib/catalog.tsx`. Este módulo solo describe el esquema y
 * utilidades puras que no dependen de una fuente concreta.
 * ------------------------------------------------------------------
 */

export type Status = "En emisión" | "Finalizado" | "Próximamente" | "Desconocido";
export type Format = "Serie" | "Película" | "Especial";

export interface Episode {
  id: string;
  number: number;
  season: number;
  title: string;
  synopsis: string;
  duration: number;
  airDate: string;
  cover?: string;
  externalUrl?: string;
  provider?: string;
}

export interface Season {
  number: number;
  title: string;
  year: number;
  episodes: Episode[];
}

export interface ContentSource {
  kind: "demo" | "extension";
  assetUrl: null | string;
}

export interface Anime {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  status: Status;
  format: Format;
  ageRating: string;
  genres: string[];
  moods: string[];
  synopsis: string;
  longSynopsis: string[];
  poster: string;
  backdrop: string;
  rating: number;
  votes: number;
  popularity: number;
  studio: string;
  director: string;
  releaseNote: string;
  seasonLength: string;
  featuredRank?: number;
  isClassic?: boolean;
  isNew?: boolean;
  source: ContentSource;
  seasons: Season[];
}

export interface Collection {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  titleIds: string[];
}

export interface ProgressEntry {
  titleId: string;
  season: number;
  episode: number;
  percent: number;
  updatedAt: string;
}

export const artClass = (src: string) => (src.startsWith("http") ? "art-grade" : "");

/** Total de episodios conocidos, con preferencia por el recuento del snapshot. */
export const episodeCount = (anime: Anime) => {
  const known = (anime as Anime & { episodesKnown?: number }).episodesKnown;
  if (typeof known === "number" && known > 0) return known;
  return anime.seasons.reduce(
    (total, season) => total + season.episodes.length,
    0
  );
};

export const formatCount = (value: number) =>
  new Intl.NumberFormat("es-ES").format(value);
