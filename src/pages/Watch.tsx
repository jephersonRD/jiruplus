import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Info,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SectionRail } from "../components/SectionRail";
import { PosterCard } from "../components/TitleCards";
import { Player } from "../components/Player";
import { Button, EmptyState, Tag } from "../components/ui";
import { useCatalog } from "../lib/catalog";
import { artClass, episodeCount } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

const sourceName = (providerIds: string[]) =>
  providerIds.includes("jirulatino")
    ? providerIds.length > 1
      ? "JiruPlus + JiruHub Latino"
      : "JiruHub Latino"
    : "JiruPlus";

export function Watch({ id, number }: { id: string; number: string }) {
  const { getItem, relatedItems } = useCatalog();
  const anime = getItem(id);
  const { navigate, updateProgress, toast, route } = useApp();
  const [copied, setCopied] = useState(false);
  const episodeNumber = Number.parseInt(number, 10) || 1;
  const languageParam = route.query.get("idioma") ?? "";

  const season = useMemo(() => {
    if (!anime) return undefined;
    return (
      anime.seasons.find((candidate) =>
        candidate.episodes.some((episode) => episode.number === episodeNumber)
      ) ?? anime.seasons[0]
    );
  }, [anime, episodeNumber]);

  const episode = useMemo(() => {
    if (!season) return undefined;
    return (
      season.episodes.find((candidate) => candidate.number === episodeNumber) ??
      season.episodes[0]
    );
  }, [season, episodeNumber]);

  const related = useMemo(
    () => (anime ? relatedItems(anime, 7) : []),
    [anime, relatedItems]
  );

  const activeGroup = useMemo(() => {
    if (!anime) return undefined;
    const byLanguage = languageParam
      ? anime.episodes.find((group) => group.language === languageParam)
      : undefined;
    return (
      byLanguage ??
      anime.episodes.find((group) =>
        group.episodes.some((item) => item.number === episodeNumber)
      ) ??
      anime.episodes[0]
    );
  }, [anime, languageParam, episodeNumber]);

  const groupEpisode =
    activeGroup?.episodes.find((item) => item.number === episodeNumber) ??
    activeGroup?.episodes[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id, number]);

  if (!anime) {
    return (
      <div className="container-page pb-20 pt-32">
        <EmptyState
          icon={Info}
          title="Ese título no está en el archivo"
          description="El enlace puede pertenecer a una versión anterior del catálogo. Vuelve al archivo para elegir otra historia."
          action={
            <Button variant="gold" to="/catalogo">
              Ir al catálogo
            </Button>
          }
        />
      </div>
    );
  }

  const displayEpisode = groupEpisode ?? episode;
  const displayNumber = displayEpisode?.number ?? episodeNumber;
  const externalUrl =
    groupEpisode?.url ?? episode?.externalUrl ?? anime.externalUrl;
  const provider =
    activeGroup?.provider ?? episode?.provider ?? anime.providerIds[0] ?? "jiruplus";
  const activeEpisodes = activeGroup?.episodes ?? season?.episodes ?? [];
  const visibleEpisodeGroups = activeGroup ? [activeGroup] : anime.episodes;

  const openExternal = () => {
    updateProgress({
      titleId: anime.id,
      season: season?.number ?? 1,
      episode: displayNumber,
      percent: 0,
      updatedAt: new Date().toISOString(),
    });
    toast("Abriendo el capítulo en la fuente original");
  };

  const copyEpisodeLink = async () => {
    try {
      await navigator.clipboard.writeText(externalUrl);
      setCopied(true);
      toast("Enlace del episodio copiado");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast("No se pudo copiar. Mantén pulsado el enlace para copiarlo.");
    }
  };

  const episodeIndex = activeEpisodes.findIndex(
    (item) => item.number === displayNumber
  );
  const previousEpisode = episodeIndex > 0 ? activeEpisodes[episodeIndex - 1] : undefined;
  const nextEpisode =
    episodeIndex >= 0 && episodeIndex < activeEpisodes.length - 1
      ? activeEpisodes[episodeIndex + 1]
      : undefined;

  return (
    <div>
      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-[52vh] min-h-[380px] overflow-hidden">
          <img
            src={anime.backdrop || anime.poster}
            alt=""
            referrerPolicy="no-referrer"
            className={cn(
              "size-full object-cover object-[center_30%] opacity-45",
              artClass(anime.backdrop || anime.poster)
            )}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        </div>

        <div className="container-page relative pb-10 pt-28 md:pt-36">
          <nav
            aria-label="Migas de pan"
            className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-bone/50"
          >
            <a href="#/" className="transition-colors hover:text-gold">
              Inicio
            </a>
            <span className="text-bone/25">/</span>
            <a href={`#/titulo/${anime.id}`} className="transition-colors hover:text-gold">
              {anime.title}
            </a>
            <span className="text-bone/25">/</span>
            <span className="text-bone/80">Episodio {episodeNumber}</span>
          </nav>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-12">
            <div>
              <Player
                key={`${provider}:${externalUrl}`}
                source={provider}
                url={externalUrl}
                title={`${anime.title} · Episodio ${displayNumber}`}
                poster={episode?.cover || anime.backdrop || anime.poster}
                fallbackUrl={externalUrl}
                episodeBadge={`Ep. ${String(displayNumber).padStart(2, "0")}`}
                languageLabel={anime.language || "Latino"}
                sourceLabel={sourceName(anime.providerIds)}
                episodeTitle={episode?.title || `Episodio ${displayNumber}`}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-ink-2 px-2.5 py-2 sm:px-3">
                    <div className="flex items-center gap-1.5">
                      {previousEpisode ? (
                        <a
                          href={`#/ver/${anime.id}/${previousEpisode.number}`}
                          className="inline-flex h-8 items-center gap-1 border border-white/10 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-mute transition-colors hover:border-gold/40 hover:text-gold"
                        >
                          <ChevronLeft size={12} /> Anterior
                        </a>
                      ) : (
                        <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 border border-white/5 px-2.5 text-[9.5px] uppercase tracking-[0.1em] text-mute-2/40">
                          <ChevronLeft size={12} /> Anterior
                        </span>
                      )}
                      {nextEpisode ? (
                        <a
                          href={`#/ver/${anime.id}/${nextEpisode.number}`}
                          className="inline-flex h-8 items-center gap-1 border border-white/10 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-mute transition-colors hover:border-gold/40 hover:text-gold"
                        >
                          Siguiente <ChevronRight size={12} />
                        </a>
                      ) : (
                        <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 border border-white/5 px-2.5 text-[9.5px] uppercase tracking-[0.1em] text-mute-2/40">
                          Siguiente <ChevronRight size={12} />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={copyEpisodeLink}
                        className="inline-flex h-8 items-center gap-1.5 px-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-mute transition-colors hover:text-gold"
                      >
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        {copied ? "Copiado" : "Copiar enlace"}
                      </button>
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        onClick={openExternal}
                        className="inline-flex h-8 items-center gap-1.5 bg-gold px-2.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-black transition-colors hover:bg-[#f1d79f]"
                      >
                        Abrir <ArrowUpRight size={12} />
                      </a>
                    </div>
                  </div>
                }
              />

              <p className="mt-5 text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
                {sourceName(anime.providerIds)} · {anime.language || "Latino"}
              </p>
              <h1 className="mt-3 text-[clamp(2.2rem,5vw,4.2rem)] font-medium leading-[0.95] tracking-[-0.05em] text-bone">
                {anime.title}
              </h1>
              {episode ? (
                <p className="mt-3 font-serif text-lg italic text-bone/55 sm:text-xl">
                  Episodio {episode.number}
                  {episode.title ? ` · ${episode.title}` : ""}
                </p>
              ) : (
                <p className="mt-3 font-serif text-lg italic text-bone/55 sm:text-xl">
                  Sin episodios enlazables en la fuente
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={openExternal}
                  className="inline-flex h-12 items-center gap-2.5 bg-gold px-6 text-[10.5px] font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#f1d79f]"
                >
                  <ExternalLink size={14} />
                  Ver en {provider === "jirulatino" ? "Terabox" : "Latanime"}
                </a>
                <Button variant="outline" size="lg" to={`/titulo/${anime.id}`}>
                  <ArrowLeft size={14} /> Volver a la ficha
                </Button>
              </div>

              <div className="mt-7 border border-line bg-ink-2/80 p-5 backdrop-blur-sm sm:p-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0 text-gold" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-bone">
                      Reproducción integrada
                    </p>
                    <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-mute">
                      JIRUHUB resuelve el stream en el servidor y lo sirve desde su
                      mismo dominio. Si el reproductor integrado falla, el botón
                      «Abrir» sigue llevando a la fuente original.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <aside className="border border-line bg-ink-2/90 p-5 backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-bone/80">
                Disponibilidad
              </p>
              <dl className="mt-4 space-y-3 border-t border-line-soft pt-4 text-[11px]">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mute-2">Proveedor</dt>
                  <dd className="text-right text-bone/85">{sourceName(anime.providerIds)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mute-2">Idioma</dt>
                  <dd className="text-right text-bone/85">{anime.language || "Latino"}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mute-2">Episodios</dt>
                  <dd className="text-right text-bone/85">{episodeCount(anime)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mute-2">Enlazados</dt>
                  <dd className="text-right text-bone/85">
                    {anime.episodes.reduce((total, group) => total + group.episodes.length, 0)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mute-2">Metadatos</dt>
                  <dd className="text-right text-bone/85">{anime.metadataStatus}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line-soft pt-4">
                {anime.genres.slice(0, 5).map((genre) => (
                  <Tag key={genre}>{genre}</Tag>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </div>

      <div className="container-page mt-4">
        {anime.episodes.length > 0 ? (
          <div className="border-t border-line">
            <div className="flex flex-wrap items-end justify-between gap-4 py-5">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">
                  Capítulos enlazados
                </p>
                <h2 className="mt-1 text-xl font-medium tracking-[-0.02em] text-bone">
                  Elige otro episodio
                </h2>
              </div>
              <p className="text-[10px] text-mute-2">
                Los enlaces abren la fuente externa en una pestaña nueva.
              </p>
            </div>
            {visibleEpisodeGroups.map((group, groupIndex) => (
              <div
                key={`${group.provider}-${group.language}-${groupIndex}`}
                className="pb-8"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border border-gold/30 bg-gold/[0.06] px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-gold">
                    <Layers size={10} /> {group.providerName}
                  </span>
                  <span className="text-[9.5px] uppercase tracking-[0.12em] text-mute-2">
                    {group.language} · {group.episodes.length} episodios
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                  {group.episodes.map((item) => {
                    const active = item.number === episode?.number;
                    return (
                      <a
                        key={`${group.provider}-${item.number}`}
                        href={`#/ver/${anime.id}/${item.number}`}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-11 items-center justify-center border text-[11px] font-semibold tabular-nums transition-colors",
                          active
                            ? "border-gold bg-gold text-black"
                            : "border-white/12 text-mute hover:border-gold/50 hover:text-gold"
                        )}
                      >
                        {String(item.number).padStart(2, "0")}
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-line bg-ink-2 p-6 sm:p-8">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">
              Estado de la ficha
            </p>
            <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-bone">
              La fuente aún no publica episodios enlazables
            </h2>
            <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-mute">
              La fuente no expone episodios enlazables para este título en el snapshot. El número conocido es {episodeCount(anime)}.
              Abre la ficha original para consultar su estado actual o vuelve a la ficha del
              archivo para ver los datos disponibles.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={anime.externalUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-11 items-center gap-2 bg-gold px-5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#f1d79f]"
              >
                Abrir ficha original <ArrowUpRight size={13} />
              </a>
              <Button variant="outline" onClick={() => navigate(`/titulo/${anime.id}`)}>
                Volver a la ficha
              </Button>
            </div>
          </div>
        )}
      </div>

      {anime.sources.length > 1 && (
        <div className="container-page mt-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-bone/70">
            Fuentes combinadas de este título
          </p>
          <div className="mt-3 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {anime.sources.map((source) => (
              <a
                key={`${source.provider}-${source.id}`}
                href={source.url}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex items-center justify-between gap-3 bg-ink-2 p-4 transition-colors hover:bg-ink-4"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-medium text-bone group-hover:text-gold">
                    {source.title}
                  </span>
                  <span className="mt-0.5 block text-[9.5px] text-mute-2">
                    {source.providerName} · {source.language}
                  </span>
                </span>
                <ArrowUpRight size={13} className="shrink-0 text-mute-2 group-hover:text-gold" />
              </a>
            ))}
          </div>
        </div>
      )}

      {related.length > 0 && (
        <SectionRail
          index="Relacionado"
          kicker={`También en ${anime.genres[0]?.toLowerCase() ?? "el archivo"}`}
          title="Después de este"
          accent="capítulo"
          description="Otras historias del catálogo real con géneros compartidos."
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
    </div>
  );
}
