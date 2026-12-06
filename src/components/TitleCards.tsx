import { Check, Heart, Play, Plus, Star } from "lucide-react";
import type { CatalogItem } from "../lib/catalog";
import type { Episode } from "../lib/data";
import { artClass, episodeCount } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";
import { Dot, Progress, Tag } from "./ui";

const metaText = "flex min-w-0 items-center gap-x-1.5 whitespace-nowrap text-[10.5px] text-mute-2";

const sourceLabel = (anime: CatalogItem) =>
  anime.providerIds.includes("jirulatino")
    ? anime.providerIds.length > 1
      ? "JiruPlus + Latino"
      : "JiruHub Latino"
    : "JiruPlus";

export function PosterCard({
  anime,
  rank,
  progress,
  className,
  showSynopsis = false,
}: {
  anime: CatalogItem;
  rank?: number;
  progress?: number;
  className?: string;
  showSynopsis?: boolean;
}) {
  const { isFavorite, toggleFavorite, history } = useApp();
  const favorite = isFavorite(anime.id);
  const last = history.find((entry) => entry.titleId === anime.id);
  const resumeEpisode = last?.episode ?? 1;
  const detailHref = `#/titulo/${anime.id}`;
  const watchHref = `#/ver/${anime.id}/${resumeEpisode}`;

  return (
    <article className={cn("group relative", className)}>
      <div className="relative aspect-[2/3] overflow-hidden border border-white/10 bg-ink-3">
        <a
          href={detailHref}
          className="absolute inset-0 z-10"
          aria-label={`Ver detalles de ${anime.title}`}
        />
        <img
          src={anime.poster}
          alt={`Póster de ${anime.title}`}
          loading="lazy"
          decoding="async"
          className={cn(
            "size-full object-cover opacity-[0.88] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] group-hover:opacity-100",
            artClass(anime.poster)
          )}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-black/20"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3">
            {showSynopsis && (
              <p className="line-clamp-3 text-[11px] leading-relaxed text-bone/75">
                {anime.synopsis}
              </p>
            )}
            <span className="inline-flex items-center justify-between border-t border-white/15 pt-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-bone">
                Ver detalles
              </span>
              <span className="flex size-6 items-center justify-center rounded-full bg-gold text-black">
                <Play size={10} className="ml-0.5 fill-current" aria-hidden />
              </span>
            </span>
          </div>
        </div>

        <div className="absolute left-0 top-0 z-20 flex flex-col items-start gap-1.5 p-2.5">
          {typeof rank === "number" && (
            <span className="inline-flex items-baseline gap-0.5 bg-black/55 px-1.5 py-0.5 backdrop-blur-md">
              <span className="font-serif text-[13px] italic leading-none text-gold">
                {String(rank).padStart(2, "0")}
              </span>
            </span>
          )}
          {anime.isNew && (
            <Tag className="border-gold/30 bg-black/50 text-gold/90">
              <span className="mr-1 inline-block size-1 rounded-full bg-gold" />
              Nuevo
            </Tag>
          )}
        </div>

        <button
          type="button"
          aria-label={favorite ? `Quitar ${anime.title} de favoritos` : `Añadir ${anime.title} a favoritos`}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(anime.id)}
          className={cn(
            "absolute right-2 top-2 z-20 flex size-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300",
            favorite
              ? "border-gold/70 bg-gold/25 text-gold opacity-100"
              : "border-white/20 bg-black/45 text-bone/85 opacity-100 hover:border-gold/60 hover:text-gold md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          )}
        >
          <Heart size={13} className={favorite ? "fill-current" : ""} aria-hidden />
        </button>

        <a
          href={watchHref}
          className="absolute bottom-2.5 right-2.5 z-20 flex size-8 translate-y-1 items-center justify-center rounded-full border border-white/20 bg-black/50 text-bone opacity-0 backdrop-blur-md transition-all duration-300 hover:border-gold hover:text-gold group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
          aria-label={`Ver disponibilidad de ${anime.title}`}
        >
          <Play size={12} className="ml-0.5 fill-current" aria-hidden />
        </a>
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-bone transition-colors duration-300 group-hover:text-gold">
            <a href={detailHref}>{anime.title}</a>
          </h3>
          <p className={cn(metaText, "mt-1")}>
            {anime.year > 0 && (
              <>
                <span className="tabular-nums">{anime.year}</span>
                <Dot />
              </>
            )}
            <span className="truncate">{anime.genres[0] ?? "Anime"}</span>
            <Dot />
            <span className="shrink-0">{episodeCount(anime)} eps</span>
          </p>
        </div>
        <span className="mt-0.5 shrink-0 text-[9px] font-semibold uppercase tracking-[0.1em] text-gold/80">
          {sourceLabel(anime)}
        </span>
      </div>

      {typeof progress === "number" && (
        <div className="mt-2.5">
          <Progress value={progress} />
        </div>
      )}
    </article>
  );
}

export function EpisodeCard({
  anime,
  episode,
  className,
  badge,
}: {
  anime: CatalogItem;
  episode: Episode;
  className?: string;
  badge?: string;
}) {
  const href = `#/ver/${anime.id}/${episode.number}`;
  const source = (episode as Episode & { provider?: string }).provider;
  return (
    <article className={cn("group relative shrink-0 snap-start", className)}>
      <div className="relative aspect-video overflow-hidden border border-white/10 bg-ink-3">
        <a href={href} className="absolute inset-0 z-10" aria-label={`Ver disponibilidad de ${anime.title} — ${episode.title}`} />
        <img
          src={anime.backdrop}
          alt={`Portada de ${anime.title}`}
          loading="lazy"
          decoding="async"
          className={cn(
            "size-full object-cover opacity-80 transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] group-hover:opacity-100",
            artClass(anime.backdrop)
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25" aria-hidden />
        <span className="absolute left-2.5 top-2.5 z-20 border border-white/20 bg-black/55 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-bone/90 backdrop-blur-sm">
          {badge ?? source ?? "Disponible"}
        </span>
        <span className="absolute right-2.5 top-2.5 z-20 text-[10px] font-semibold tracking-wide text-bone/80">
          {anime.language || "Latino"}
        </span>
        <div className="absolute bottom-0 inset-x-0 z-20 flex items-end justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold/90">
              Ep. {String(episode.number).padStart(2, "0")}
            </p>
            <h3 className="mt-1 truncate text-[13px] font-semibold text-bone">{episode.title}</h3>
          </div>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-bone backdrop-blur-md transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-black">
            <Play size={11} className="ml-0.5 fill-current" aria-hidden />
          </span>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <a
          href={`#/titulo/${anime.id}`}
          className="truncate text-[11.5px] font-medium text-mute transition-colors hover:text-bone"
        >
          {anime.title}
        </a>
        <span className="shrink-0 text-[10px] text-mute-2">E{episode.number}</span>
      </div>
    </article>
  );
}

export function ContinueCard({
  anime,
  episode,
  percent,
  updatedAt,
  className,
}: {
  anime: CatalogItem;
  episode: number;
  percent: number;
  updatedAt?: string;
  className?: string;
}) {
  const { isInWatchLater, toggleWatchLater } = useApp();
  const saved = isInWatchLater(anime.id);
  const href = `#/ver/${anime.id}/${episode}`;
  const current = anime.seasons
    .flatMap((season) => season.episodes)
    .find((item) => item.number === episode);
  return (
    <article className={cn("group relative shrink-0 snap-start", className)}>
      <div className="relative aspect-[16/9] overflow-hidden border border-white/10 bg-ink-3">
        <a href={href} className="absolute inset-0 z-10" aria-label={`Abrir disponibilidad de ${anime.title} en el episodio ${episode}`} />
        <img
          src={anime.backdrop}
          alt={`Portada de ${anime.title}`}
          loading="lazy"
          decoding="async"
          className={cn(
            "size-full object-cover opacity-70 transition-all duration-[900ms] group-hover:scale-[1.04] group-hover:opacity-90",
            artClass(anime.backdrop)
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/25" aria-hidden />
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <span className="flex size-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-bone backdrop-blur-md transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-black">
            <Play size={14} className="ml-0.5 fill-current" aria-hidden />
          </span>
        </div>
        <button
          type="button"
          aria-label={saved ? "Quitar de Ver después" : "Guardar para después"}
          aria-pressed={saved}
          onClick={() => toggleWatchLater(anime.id)}
          className="absolute right-2.5 top-2.5 z-30 flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-bone/90 backdrop-blur-md transition-colors hover:border-gold hover:text-gold"
        >
          {saved ? <Check size={13} className="text-gold" /> : <Plus size={13} />}
        </button>
        <div className="absolute inset-x-0 bottom-0 z-20 p-3">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-[13px] font-semibold text-bone">{anime.title}</h3>
              <p className="mt-0.5 text-[10px] text-bone/65">
                T1 · E{episode} {current ? `· ${current.title}` : ""}
              </p>
            </div>
            <span className="shrink-0 text-[10px] font-semibold text-gold">{percent}%</span>
          </div>
          <Progress value={percent} className="mt-2 bg-white/20" />
        </div>
      </div>
      <p className="mt-2 flex items-center justify-between text-[10px] text-mute-2">
        <span>{updatedAt ?? "Hace poco"}</span>
        <span>Quedan {100 - percent}%</span>
      </p>
    </article>
  );
}

export function TitleListRow({
  anime,
  index,
}: {
  anime: CatalogItem;
  index?: number;
}) {
  const { isFavorite, toggleFavorite, isInWatchLater, toggleWatchLater } = useApp();
  const favorite = isFavorite(anime.id);
  const saved = isInWatchLater(anime.id);

  return (
    <article className="group flex items-center gap-4 border-b border-line/70 py-4 transition-colors hover:bg-white/[0.02] sm:gap-5">
      {typeof index === "number" && (
        <span className="hidden w-7 shrink-0 font-serif text-lg italic text-mute-2 sm:block">
          {String(index).padStart(2, "0")}
        </span>
      )}
      <a
        href={`#/titulo/${anime.id}`}
        className="relative block h-[88px] w-[62px] shrink-0 overflow-hidden border border-white/10 sm:h-[104px] sm:w-[74px]"
      >
        <img
          src={anime.poster}
          alt={`Póster de ${anime.title}`}
          loading="lazy"
          className="size-full object-cover opacity-90 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
        />
      </a>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.12em] text-mute-2">
          {anime.year > 0 && (
            <>
              <span>{anime.year}</span>
              <Dot />
            </>
          )}
          <span>{anime.genres[0] ?? "Anime"}</span>
          <Dot />
          <span>{sourceLabel(anime)}</span>
        </div>
        <h3 className="mt-1.5 truncate text-sm font-semibold text-bone transition-colors group-hover:text-gold sm:text-[15px]">
          <a href={`#/titulo/${anime.id}`}>{anime.title}</a>
        </h3>
        <p className="mt-1 hidden max-w-2xl text-xs leading-relaxed text-mute sm:line-clamp-2">
          {anime.synopsis}
        </p>
        <div className="mt-2 flex items-center gap-3 text-[10.5px] text-mute-2">
          <span>{episodeCount(anime)} episodios</span>
          <Dot />
          <span>{anime.language || "Latino"}</span>
          <Dot />
          <span>{anime.metadataStatus}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          aria-label={saved ? "Quitar de Ver después" : "Guardar para después"}
          aria-pressed={saved}
          onClick={() => toggleWatchLater(anime.id)}
          className={cn(
            "hidden size-9 items-center justify-center rounded-full border transition-colors sm:flex",
            saved
              ? "border-gold/60 text-gold"
              : "border-white/14 text-mute hover:border-gold/50 hover:text-gold"
          )}
        >
          {saved ? <Check size={14} /> : <Plus size={14} />}
        </button>
        <button
          type="button"
          aria-label={favorite ? "Quitar de favoritos" : "Añadir a favoritos"}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(anime.id)}
          className={cn(
            "flex size-9 items-center justify-center rounded-full border transition-colors",
            favorite
              ? "border-gold/60 bg-gold/10 text-gold"
              : "border-white/14 text-mute hover:border-gold/50 hover:text-gold"
          )}
        >
          <Heart size={14} className={favorite ? "fill-current" : ""} />
        </button>
        <a
          href={`#/ver/${anime.id}/1`}
          aria-label={`Ver disponibilidad de ${anime.title}`}
          className="flex size-9 items-center justify-center rounded-full bg-gold text-black transition-colors hover:bg-[#f0d59b]"
        >
          <Play size={13} className="ml-0.5 fill-current" />
        </a>
      </div>
    </article>
  );
}

export function MiniRating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10.5px] text-bone/80">
      <Star size={10} className="fill-gold text-gold" aria-hidden />
      {value.toFixed(1)}
    </span>
  );
}
