import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ExternalLink,
  Heart,
  Info,
  Layers,
  Play,
  Plus,
  Share2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SectionRail } from "../components/SectionRail";
import { PosterCard } from "../components/TitleCards";
import { Button, EmptyState, Tag } from "../components/ui";
import { useCatalog } from "../lib/catalog";
import { artClass, episodeCount } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

type DetailTab = "episodios" | "temporadas" | "informacion";

const sourceName = (providerIds: string[]) =>
  providerIds.includes("jirulatino")
    ? providerIds.length > 1
      ? "JiruPlus + JiruHub Latino"
      : "JiruHub Latino"
    : "JiruPlus";

export function TitleDetail({ id }: { id: string }) {
  const { getItem, relatedItems, items } = useCatalog();
  const anime = getItem(id);
  const {
    route,
    history,
    isFavorite,
    toggleFavorite,
    isInWatchLater,
    toggleWatchLater,
    toast,
    navigate,
  } = useApp();
  const queryTab = route.query.get("tab") as DetailTab | null;
  const [tab, setTab] = useState<DetailTab>(
    queryTab && ["episodios", "temporadas", "informacion"].includes(queryTab)
      ? queryTab
      : "episodios"
  );
  const progressEntry = history.find((entry) => entry.titleId === id);
  const initialSeason = progressEntry?.season ?? 1;
  const [seasonNumber, setSeasonNumber] = useState(initialSeason);

  useEffect(() => {
    setSeasonNumber(progressEntry?.season ?? 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const valid =
      queryTab && ["episodios", "temporadas", "informacion"].includes(queryTab)
        ? queryTab
        : null;
    setTab(valid ?? "episodios");
    if (valid === "episodios") {
      window.setTimeout(() => {
        document.getElementById("ficha-episodios")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 140);
    }
  }, [route.hash, queryTab, id]);

  const seasons = anime?.seasons ?? [];
  const related = useMemo(
    () => (anime ? relatedItems(anime, 7) : []),
    [anime, relatedItems]
  );

  if (!anime) {
    return (
      <div className="container-page pb-20 pt-32">
        <EmptyState
          icon={Info}
          title="Ese título no está en el archivo"
          description="Puede que el enlace sea antiguo o que la ficha haya cambiado de identificador. El catálogo completo sigue disponible."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="gold" to="/catalogo">
                Ir al catálogo
              </Button>
              <Button variant="outline" to="/explorar">
                Explorar historias
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const activeSeason =
    seasons.find((season) => season.number === seasonNumber) ?? seasons[0];
  const favorite = isFavorite(anime.id);
  const saved = isInWatchLater(anime.id);
  const resumeEpisode = progressEntry?.episode ?? 1;
  const poster = anime.backdrop || anime.poster;
  const hasEpisodes = anime.episodes.length > 0;
  const tabs: { key: DetailTab; label: string; count?: number }[] = [
    { key: "episodios", label: "Episodios", count: episodeCount(anime) },
    { key: "temporadas", label: "Temporadas", count: seasons.length },
    { key: "informacion", label: "Información" },
  ];

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Enlace de la ficha copiado");
    } catch {
      toast("Copia este enlace para compartir la ficha");
    }
  };

  const tabFromQuery = (next: DetailTab) => {
    setTab(next);
    if (next === "episodios") {
      document.getElementById("ficha-episodios")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const primaryHref = hasEpisodes
    ? `/ver/${anime.id}/${resumeEpisode}`
    : `/ver/${anime.id}/1`;

  return (
    <div>
      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-[86vh] min-h-[560px] overflow-hidden md:h-[94vh] md:max-h-[880px]">
          <img
            src={poster}
            alt={`Imagen de ${anime.title}`}
            referrerPolicy="no-referrer"
            className={cn(
              "size-full object-cover object-[center_32%] opacity-70",
              artClass(poster)
            )}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-black/55" />
          <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-ink to-transparent" />
          <div className="absolute inset-0 shadow-[inset_0_0_200px_60px_rgba(0,0,0,0.45)]" />
        </div>

        <div className="container-page relative pb-10 pt-24 md:pb-14 md:pt-32">
          <nav
            aria-label="Migas de pan"
            className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-bone/50"
          >
            <a href="#/" className="transition-colors hover:text-gold">
              Inicio
            </a>
            <span className="text-bone/25">/</span>
            <a href="#/catalogo" className="transition-colors hover:text-gold">
              Catálogo
            </a>
            <span className="text-bone/25">/</span>
            <span className="text-bone/80">{anime.title}</span>
          </nav>

          <div className="mt-8 grid items-end gap-7 lg:mt-14 lg:grid-cols-[228px_1fr] lg:gap-11 xl:grid-cols-[262px_1fr]">
            <div className="relative w-[170px] shrink-0 sm:w-[208px] lg:w-full">
              <div className="relative aspect-[2/3] overflow-hidden border border-white/15 shadow-2xl shadow-black/60">
                <img
                  src={anime.poster}
                  alt={`Póster de ${anime.title}`}
                  referrerPolicy="no-referrer"
                  className={cn("size-full object-cover", artClass(anime.poster))}
                />
                <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-3 left-3 text-[8px] font-bold uppercase tracking-[0.18em] text-bone/65">
                  JIRUHUB · Archivo
                </span>
              </div>
              <div className="absolute -right-2 -top-2 flex size-11 items-center justify-center border border-gold/40 bg-ink/90 backdrop-blur-md">
                <span className="font-serif text-[13px] italic leading-none text-gold">
                  {String(Math.max(1, anime.catalogRank + 1)).padStart(2, "0")}
                </span>
              </div>
            </div>

            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-gold">
                  {sourceName(anime.providerIds)}
                </span>
                <span className="h-px w-5 bg-gold/40" />
                <span className="text-[9px] uppercase tracking-[0.16em] text-bone/55">
                  {anime.language || "Latino"}
                </span>
              </div>
              <h1 className="mt-3 text-[clamp(2.4rem,5.4vw,4.8rem)] font-medium leading-[0.93] tracking-[-0.05em] text-bone">
                {anime.title}
              </h1>
              {anime.originalTitle && anime.originalTitle !== anime.title && (
                <p className="mt-2 font-serif text-base italic text-bone/45 sm:text-lg">
                  {anime.originalTitle}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2.5 text-[11px] text-bone/70">
                {anime.year > 0 && (
                  <>
                    <span className="tabular-nums">{anime.year}</span>
                    <span className="h-3 w-px bg-white/20" />
                  </>
                )}
                <span>{anime.format}</span>
                <span className="h-3 w-px bg-white/20" />
                <span>
                  {seasons.length} {seasons.length === 1 ? "temporada" : "temporadas"}
                </span>
                <span className="h-3 w-px bg-white/20" />
                <span>{episodeCount(anime)} episodios</span>
                <span className="border border-white/20 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.08em]">
                  {anime.metadataStatus === "detallada" ? "Ficha ampliada" : "Índice"}
                </span>
              </div>

              <p className="mt-5 max-w-2xl text-[13px] leading-[1.8] text-bone/72 md:text-[14px]">
                {anime.synopsis ||
                  "La fuente todavía no ofrece sinopsis para este título. Abre la ficha original para ver la información disponible."}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {anime.genres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => navigate(`/catalogo?genero=${encodeURIComponent(genre)}`)}
                    className="border border-white/12 px-2.5 py-1 text-[9.5px] uppercase tracking-[0.1em] text-mute transition-colors hover:border-gold/50 hover:text-gold"
                  >
                    {genre}
                  </button>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Button variant="gold" size="lg" to={primaryHref}>
                  <ExternalLink size={13} />
                  {hasEpisodes
                    ? progressEntry
                      ? `Continuar · Ep. ${resumeEpisode}`
                      : "Ver disponibilidad"
                    : "Abrir en la fuente"}
                </Button>
                <a
                  href={anime.externalUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-12 items-center gap-2 border border-white/20 px-5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-bone transition-colors hover:border-gold hover:text-gold"
                >
                  Ficha original
                  <ArrowUpRight size={13} />
                </a>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => toggleWatchLater(anime.id)}
                  aria-pressed={saved}
                >
                  {saved ? <Check size={14} className="text-gold" /> : <Plus size={14} />}
                  {saved ? "En tu lista" : "Ver después"}
                </Button>
                <button
                  type="button"
                  aria-label={favorite ? "Quitar de favoritos" : "Añadir a favoritos"}
                  aria-pressed={favorite}
                  onClick={() => toggleFavorite(anime.id)}
                  className={cn(
                    "flex size-12 items-center justify-center rounded-full border transition-colors",
                    favorite
                      ? "border-gold/70 bg-gold/15 text-gold"
                      : "border-white/18 text-bone/75 hover:border-gold/50 hover:text-gold"
                  )}
                >
                  <Heart size={16} className={favorite ? "fill-current" : ""} />
                </button>
                <button
                  type="button"
                  aria-label="Compartir ficha"
                  onClick={share}
                  className="flex size-12 items-center justify-center rounded-full border border-white/18 text-bone/75 transition-colors hover:border-gold/50 hover:text-gold"
                >
                  <Share2 size={15} />
                </button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[9.5px] text-bone/40">
                <Info size={11} className="text-gold/60" />
                Metadatos y portadas de la fuente original. JIRUHUB no aloja ni reproduce
                contenido.
              </p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-y-5 border-y border-white/12 py-5 sm:grid-cols-4 md:mt-12 lg:max-w-4xl">
            {[
              { label: "Proveedor", value: sourceName(anime.providerIds) },
              { label: "Idioma", value: anime.language || "Latino" },
              {
                label: "Episodios",
                value: `${episodeCount(anime)} ${hasEpisodes ? "enlazados" : "anunciados"}`,
              },
              {
                label: "Actualizado",
                value:
                  anime.metadataStatus === "detallada" ? "Ficha ampliada" : "Solo índice",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="border-l border-white/10 pl-4 first:border-0 first:pl-0 sm:first:border-l sm:first:pl-4 sm:[&:nth-child(3)]:border-0 lg:[&:nth-child(3)]:border-l"
              >
                <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-bone/40">
                  {item.label}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-bone/85">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container-page mt-4 md:mt-8" id="ficha-episodios">
        <div className="sticky top-16 z-20 -mx-5 border-y border-line bg-ink/94 px-5 backdrop-blur-xl sm:-mx-8 sm:px-8 md:top-[76px] lg:mx-0 lg:px-0">
          <div className="flex scrollbar-none items-center gap-6 overflow-x-auto">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => tabFromQuery(item.key)}
                role="tab"
                aria-selected={tab === item.key}
                className={cn(
                  "relative flex shrink-0 items-center gap-2 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                  tab === item.key ? "text-bone" : "text-mute hover:text-bone"
                )}
              >
                {item.label}
                {typeof item.count === "number" && (
                  <span
                    className={cn(
                      "text-[9px] tabular-nums",
                      tab === item.key ? "text-gold" : "text-mute-2"
                    )}
                  >
                    {item.count}
                  </span>
                )}
                <span
                  className={cn(
                    "absolute inset-x-0 bottom-0 h-px origin-left bg-gold transition-transform duration-300",
                    tab === item.key ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="pt-8">
          {tab === "episodios" && (
            <div>
              {!hasEpisodes ? (
                <div className="border border-line bg-ink-2 p-6 sm:p-8">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">
                    Disponibilidad
                  </p>
                  <h3 className="mt-2 text-xl font-medium tracking-[-0.02em] text-bone">
                    Episodios anunciados en la fuente
                  </h3>
                  <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-mute">
                    La fuente todavía no expone una lista de episodios enlazables para este título en el snapshot. El número conocido es {episodeCount(anime)}; abre la ficha original para ver el estado actual.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <a
                      href={anime.externalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-11 items-center gap-2 bg-gold px-5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#f1d79f]"
                    >
                      Abrir ficha original
                      <ArrowUpRight size={13} />
                    </a>
                    <Button variant="outline" onClick={() => navigate("/catalogo")}>
                      Ver otros títulos
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {seasons.map((season) => (
                        <button
                          key={season.number}
                          type="button"
                          onClick={() => setSeasonNumber(season.number)}
                          aria-pressed={seasonNumber === season.number}
                          className={cn(
                            "border px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] transition-colors",
                            seasonNumber === season.number
                              ? "border-gold bg-gold text-black"
                              : "border-white/14 text-mute hover:border-gold/40 hover:text-bone"
                          )}
                        >
                          {season.episodes[0]?.provider === "jirulatino"
                            ? `JiruHub Latino · ${season.episodes.length} eps`
                            : `Temporada ${season.number}`}
                        </button>
                      ))}
                    </div>
                    {activeSeason && (
                      <p className="text-[10px] text-mute-2">
                        {activeSeason.episodes.length} episodios ·{" "}
                        {activeSeason.year > 0
                          ? activeSeason.year
                          : anime.year > 0
                            ? anime.year
                            : "Sin año"}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-line">
                    {activeSeason?.episodes.map((episode) => {
                      const watched =
                        progressEntry &&
                        progressEntry.season === activeSeason.number &&
                        episode.number < progressEntry.episode;
                      const current =
                        progressEntry &&
                        progressEntry.season === activeSeason.number &&
                        episode.number === progressEntry.episode;
                      return (
                        <article
                          key={episode.id}
                          className="group flex items-center gap-3.5 border-b border-line py-4 sm:gap-5"
                        >
                          <span className="hidden w-6 shrink-0 font-serif text-sm italic text-mute-2 sm:block">
                            {String(episode.number).padStart(2, "0")}
                          </span>
                          <a
                            href={`#/ver/${anime.id}/${episode.number}`}
                            className="relative h-[66px] w-[116px] shrink-0 overflow-hidden border border-white/10 sm:h-[86px] sm:w-[152px]"
                            aria-label={`Ver el episodio ${episode.number} en JIRUHUB`}
                          >
                            <img
                              src={episode.cover || anime.poster}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="size-full object-cover opacity-65 transition-all duration-700 group-hover:scale-105 group-hover:opacity-90"
                            />
                            <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="flex size-8 items-center justify-center rounded-full border border-white/30 bg-black/40 text-bone backdrop-blur-sm transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-black">
                                <Play size={11} className="ml-0.5 fill-current" />
                              </span>
                            </span>
                          </a>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-[12.5px] font-semibold text-bone sm:text-[13.5px]">
                                <a
                                  href={`#/ver/${anime.id}/${episode.number}`}
                                  className="transition-colors hover:text-gold"
                                >
                                  {episode.title || `Episodio ${episode.number}`}
                                </a>
                              </h3>
                              {watched && (
                                <span className="inline-flex items-center gap-1 text-[8.5px] uppercase tracking-[0.1em] text-mute-2">
                                  <Check size={10} /> Visto
                                </span>
                              )}
                              {current && (
                                <span className="inline-flex items-center gap-1 border border-gold/30 bg-gold/[0.07] px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-gold">
                                  En curso
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-[10.5px] text-mute">
                              {episode.provider === "jirulatino"
                                ? "Episodio alojado externamente en Terabox"
                                : "Capítulo publicado en la fuente original"}
                            </p>
                            <p className="mt-2 flex items-center gap-2 text-[9.5px] text-mute-2">
                              {anime.language || "Latino"}
                              <span className="text-line">·</span>
                              Ep. {episode.number}
                            </p>
                          </div>
                          <a
                            href={episode.externalUrl ?? anime.externalUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="hidden size-9 shrink-0 items-center justify-center rounded-full border border-white/14 text-mute transition-colors hover:border-gold hover:text-gold sm:flex"
                            aria-label={`Abrir episodio ${episode.number} en la fuente`}
                          >
                            <ArrowUpRight size={13} />
                          </a>
                        </article>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <p className="max-w-lg text-[10px] leading-relaxed text-mute-2">
                      Los episodios enlazan a la fuente original. JIRUHUB no aloja,
                      distribuye ni reproduce los archivos.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      to={`/ver/${anime.id}/${activeSeason?.episodes[0]?.number ?? 1}`}
                    >
                      <Layers size={13} /> Ver disponibilidad
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "temporadas" && (
            <div>
              {seasons.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="Sin temporadas listadas"
                  description="La fuente no expone una lista de episodios para este título. Abre la ficha original para consultar su estado."
                  action={
                    <a
                      href={anime.externalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-11 items-center gap-2 bg-gold px-5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-black"
                    >
                      Abrir ficha original <ArrowUpRight size={13} />
                    </a>
                  }
                />
              ) : (
                <div className="grid gap-px bg-line md:grid-cols-2">
                  {seasons.map((season) => (
                    <article key={season.number} className="flex gap-4 bg-ink p-4 sm:p-5">
                      <img
                        src={season.episodes[0]?.cover || anime.poster}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-[112px] w-[78px] shrink-0 object-cover opacity-85"
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <p className="text-[8.5px] font-bold uppercase tracking-[0.18em] text-gold">
                            {String(season.number).padStart(2, "0")} ·{" "}
                            {season.year > 0
                              ? season.year
                              : anime.year > 0
                                ? anime.year
                                : "Sin año"}
                          </p>
                          <h3 className="mt-1 text-[15px] font-medium text-bone">
                            {season.title ||
                              (season.episodes[0]?.provider === "jirulatino"
                                ? "JiruHub Latino"
                                : `Temporada ${season.number}`)}
                          </h3>
                          <p className="mt-1 text-[10.5px] text-mute">
                            {season.episodes.length} episodios · {anime.language || "Latino"}
                          </p>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSeasonNumber(season.number);
                              tabFromQuery("episodios");
                            }}
                            className="inline-flex items-center gap-1.5 border border-gold/35 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-gold transition-colors hover:bg-gold hover:text-black"
                          >
                            <Layers size={9} /> Explorar episodios
                          </button>
                          <a
                            href={season.episodes[0]?.externalUrl ?? anime.externalUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-[9px] uppercase tracking-[0.1em] text-mute transition-colors hover:text-bone"
                          >
                            Primer episodio
                          </a>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "informacion" && (
            <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
              <div>
                <h2 className="text-xl font-medium tracking-[-0.03em] text-bone">
                  Sinopsis <span className="serif-accent text-gold">completa</span>
                </h2>
                <div className="mt-4 space-y-4">
                  {(anime.longSynopsis.length
                    ? anime.longSynopsis
                    : [anime.synopsis || "Sin sinopsis disponible en la fuente."]
                  ).map((paragraph, index) => (
                    <p
                      key={`${index}-${paragraph.slice(0, 24)}`}
                      className="text-[13px] leading-[1.85] text-mute"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
                <h3 className="mt-9 border-t border-line pt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone/80">
                  Ficha técnica
                </h3>
                <dl className="mt-4 grid grid-cols-2 border-t border-line sm:grid-cols-3">
                  {[
                    ["Año", anime.year > 0 ? String(anime.year) : "Sin dato"],
                    ["Temporadas", String(seasons.length)],
                    ["Episodios", String(episodeCount(anime))],
                    ["Formato", anime.format],
                    ["Estado", anime.status],
                    ["Idioma", anime.language || "Latino"],
                    ["Proveedor", sourceName(anime.providerIds)],
                    ["Metadatos", anime.metadataStatus],
                    ["Ranking", `#${anime.catalogRank + 1}`],
                  ].map(([label, value]) => (
                    <div key={label} className="border-b border-line-soft py-3 pr-3">
                      <dt className="text-[8.5px] uppercase tracking-[0.14em] text-mute-2">
                        {label}
                      </dt>
                      <dd className="mt-1 text-[11.5px] text-bone/85">{value}</dd>
                    </div>
                  ))}
                </dl>

                <h3 className="mt-9 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone/80">
                  <Layers size={12} className="text-gold" /> Fuentes combinadas
                </h3>
                <div className="mt-4 border-t border-line">
                  {anime.sources.map((source) => (
                    <a
                      key={`${source.provider}-${source.id}`}
                      href={source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="group flex items-center justify-between gap-4 border-b border-line py-3"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <img
                          src={source.cover || anime.poster}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-12 w-8 shrink-0 object-cover opacity-80"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[11.5px] font-medium text-bone group-hover:text-gold">
                            {source.title}
                          </span>
                          <span className="mt-0.5 block text-[9.5px] text-mute-2">
                            {source.providerName} · {source.language}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight
                        size={13}
                        className="shrink-0 text-mute-2 transition-colors group-hover:text-gold"
                      />
                    </a>
                  ))}
                </div>
              </div>

              <aside className="space-y-4">
                <div className="border border-line bg-ink-2 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-bone/80">
                      Fuente de contenido
                    </p>
                    <span className="inline-flex items-center gap-1.5 border border-gold/30 bg-gold/[0.06] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-gold">
                      <span className="size-1 rounded-full bg-gold" /> Real
                    </span>
                  </div>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-mute">
                    Esta ficha proviene de {sourceName(anime.providerIds)}. Los metadatos y
                    las portadas pertenecen a la fuente; JIRUHUB solo los organiza.
                  </p>
                  <dl className="mt-4 space-y-2 border-t border-line-soft pt-3 font-mono text-[10px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-mute-2">provider</dt>
                      <dd className="truncate text-gold">{anime.providerIds.join(", ")}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-mute-2">metadata</dt>
                      <dd className="text-mute">{anime.metadataStatus}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-mute-2">streams</dt>
                      <dd className="text-mute">externos</dd>
                    </div>
                  </dl>
                  <a
                    href={anime.externalUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 bg-gold text-[10px] font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#f1d79f]"
                  >
                    Abrir en la fuente <ArrowUpRight size={12} />
                  </a>
                </div>
                <div className="border border-line p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-bone/80">
                    Atmósferas
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(anime.moods.length ? anime.moods : ["Para pensar"]).map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => navigate(`/explorar?mood=${encodeURIComponent(mood)}`)}
                        className="border border-white/12 px-2 py-1 text-[9.5px] text-mute transition-colors hover:border-gold/50 hover:text-gold"
                      >
                        {mood}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 border-t border-line-soft pt-3 text-[10px] leading-relaxed text-mute-2">
                    Etiquetas editoriales derivadas del género real del título dentro del
                    archivo.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={() => navigate("/catalogo")}
                >
                  <ArrowLeft size={14} /> Volver al catálogo
                </Button>
              </aside>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <SectionRail
          index="Relacionado"
          kicker={`También en ${anime.genres[0]?.toLowerCase() ?? "el archivo"}`}
          title="Si te quedaste"
          accent="con ganas de más"
          description="Títulos del archivo que comparten género y atmósfera dentro del catálogo real."
          moreHref="#/explorar"
          moreLabel="Seguir explorando"
          className="mt-16 md:mt-24"
        >
          {related.map((item) => (
            <PosterCard
              key={item.id}
              anime={item}
              className="w-[44vw] min-w-[148px] max-w-[196px] shrink-0 snap-start sm:w-[180px] lg:w-[198px]"
            />
          ))}
        </SectionRail>
      )}

      <div className="container-page mt-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-[10px] uppercase tracking-[0.14em] text-mute-2">
            Ficha {String(Math.max(1, anime.catalogRank + 1)).padStart(2, "0")} /{" "}
            {String(items.length).padStart(2, "0")} · Archivo JIRUHUB
          </p>
          <div className="flex flex-wrap gap-2">
            {anime.genres.map((genre) => (
              <Tag key={genre}>{genre}</Tag>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
