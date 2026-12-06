import { ArrowRight, ArrowUpRight, MoveRight } from "lucide-react";
import { useMemo } from "react";
import { Hero } from "../components/Hero";
import { SectionRail } from "../components/SectionRail";
import { ContinueCard, EpisodeCard, PosterCard } from "../components/TitleCards";
import { ArrowLink, Eyebrow, Reveal } from "../components/ui";
import { useCatalog, type CatalogItem } from "../lib/catalog";
import type { Collection, Episode } from "../lib/data";
import { useApp } from "../lib/store";

const posterRailClass =
  "w-[44vw] min-w-[148px] max-w-[196px] shrink-0 snap-start sm:w-[180px] lg:w-[198px]";

const toEpisode = (
  item: CatalogItem,
  number: number,
  title: string,
  provider: string
): Episode =>
  ({
    id: `${item.id}-e${number}`,
    number,
    season: 1,
    title: title || `Episodio ${number}`,
    synopsis: "",
    duration: 0,
    airDate: "",
    provider,
  }) as Episode;

export function Home() {
  const {
    items,
    home,
    collections,
    totals,
    providers,
    updatedLabel,
    getItem,
  } = useCatalog();
  const { history, navigate } = useApp();

  const continueItems = useMemo(
    () =>
      history
        .flatMap((entry) => {
          const anime = getItem(entry.titleId);
          return anime ? [{ entry, anime }] : [];
        })
        .slice(0, 5),
    [history, getItem]
  );

  const trends = home.trending.length ? home.trending.slice(0, 8) : items.slice(0, 8);
  const popular = home.popular.length ? home.popular.slice(0, 8) : items.slice(8, 16);
  const recommended = home.recommended.length
    ? home.recommended.slice(0, 8)
    : items.slice(16, 24);
  const classics = home.classics.length ? home.classics.slice(0, 7) : [];

  const latest = useMemo(() => {
    const seen = new Set<string>();
    return home.latestEpisodes
      .map((entry) => {
        const item = entry.item ?? getItem(entry.animeId);
        return item ? { item, entry } : null;
      })
      .filter(
        (value): value is { item: CatalogItem; entry: (typeof home.latestEpisodes)[number] } =>
          Boolean(value)
      )
      .filter(({ item, entry }) => {
        const key = `${item.id}-${entry.episode}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  }, [home.latestEpisodes, getItem]);

  return (
    <div>
      <Hero />

      <div className="border-b border-line">
        <div className="container-page flex flex-col gap-5 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-mute">
              <span className="size-[5px] rounded-full bg-gold" />
              Catálogo real · actualizado el {updatedLabel}
            </p>
            <p className="hidden text-[10px] uppercase tracking-[0.14em] text-mute-2 md:block">
              {items.length.toLocaleString("es-ES")} títulos · {collections.length} colecciones ·{" "}
              {providers.length} proveedores
            </p>
          </div>
          <a
            href="#/explorar"
            className="group inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-bone/70 transition-colors hover:text-gold"
          >
            Encuentra tu próxima historia
            <MoveRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </a>
        </div>
      </div>

      <SectionRail
        index="01"
        kicker="Ahora en el archivo"
        title="Tendencias"
        accent="de la fuente"
        description="Lo que Latanime marca como tendencia esta semana, con su ficha real."
        moreHref="#/catalogo?orden=relevancia"
        moreLabel="Ver catálogo"
      >
        {trends.map((anime, index) => (
          <PosterCard key={anime.id} anime={anime} rank={index + 1} className={posterRailClass} />
        ))}
      </SectionRail>

      <SectionRail
        index="02"
        kicker="Selección de la fuente"
        title="Populares"
        accent="del archivo"
        description="Títulos que la fuente destaca y que ya tienen ficha ampliada."
        moreHref="#/catalogo?orden=relevancia"
        moreLabel="Ver todo"
        className="mt-16 md:mt-24"
      >
        {popular.map((anime) => (
          <PosterCard key={anime.id} anime={anime} className={posterRailClass} />
        ))}
      </SectionRail>

      <EditorialBand collection={collections[1] ?? collections[0]} totals={totals} providers={providers.length} />

      <SectionRail
        index="03"
        kicker="Últimos capítulos en la fuente"
        title="Nuevos"
        accent="episodios"
        description="Capítulos recién publicados en Latanime. El enlace abre la fuente original."
        moreHref="#/catalogo?orden=recientes"
        moreLabel="Ver estrenos"
      >
        {latest.map(({ item, entry }) => (
          <EpisodeCard
            key={`${item.id}-${entry.episode}`}
            anime={item}
            episode={toEpisode(item, entry.episode, entry.episodeTitle, entry.language)}
            badge={entry.language || "Nuevo"}
            className="w-[78vw] max-w-[340px] sm:w-[310px] lg:w-[340px]"
          />
        ))}
      </SectionRail>

      {continueItems.length > 0 && (
        <SectionRail
          index="04"
          kicker="Tu recorrido"
          title="Continuar"
          accent="explorando"
          description="El último episodio que abriste desde este navegador."
          moreHref="#/favoritos?tab=historial"
          moreLabel="Ver historial"
        >
          {continueItems.map(({ entry, anime }) => (
            <ContinueCard
              key={anime.id}
              anime={anime}
              episode={entry.episode}
              percent={entry.percent}
              updatedAt={entry.updatedAt}
              className="w-[80vw] max-w-[360px] sm:w-[318px] lg:w-[356px]"
            />
          ))}
        </SectionRail>
      )}

      <SectionRail
        index="05"
        kicker="Selección editorial"
        title="Recomendados"
        accent="para ti"
        description="Una selección del archivo real para seguir explorando después de los primeros títulos."
        moreHref="#/explorar"
        moreLabel="Explorar más"
      >
        {recommended.map((anime) => (
          <PosterCard key={anime.id} anime={anime} className={posterRailClass} />
        ))}
      </SectionRail>

      <CollectionsSection collections={collections} />

      {classics.length > 0 && (
        <SectionRail
          index="07"
          kicker="El fondo del archivo"
          title="Clásicos"
          accent="que permanecen"
          description="Obras reconocidas que siguen abriendo conversaciones nuevas."
          moreHref="#/catalogo?clasico=1"
          moreLabel="Ver clásicos"
        >
          {classics.map((anime) => (
            <PosterCard key={anime.id} anime={anime} className={posterRailClass} />
          ))}
        </SectionRail>
      )}

      <GenresSection onNavigate={navigate} />
    </div>
  );
}

function EditorialBand({
  collection,
  totals,
  providers,
}: {
  collection?: Collection;
  totals: { titles: number; episodes: number } | null;
  providers: number;
}) {
  const { navigate } = useApp();
  return (
    <section className="container-page mt-16 md:mt-24">
      <Reveal>
        <div className="grid border border-line bg-ink-2 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative min-h-[300px] overflow-hidden sm:min-h-[380px] lg:min-h-[430px]">
            {collection?.image ? (
              <img
                src={collection.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover object-center opacity-80"
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_30%,rgba(229,195,126,0.18),transparent_60%)]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
              <span className="inline-flex items-center gap-2 border border-gold/35 bg-black/30 px-2.5 py-1.5 text-[8.5px] font-bold uppercase tracking-[0.2em] text-gold backdrop-blur-sm">
                Colección · {collection?.title ?? "Archivo real"}
              </span>
              <p className="mt-4 max-w-sm font-serif text-[clamp(1.2rem,2.2vw,1.8rem)] italic leading-snug text-bone/90">
                «Hay historias que no se ven: se buscan.»
              </p>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-8 p-7 sm:p-10 lg:p-12">
            <div>
              <Eyebrow className="text-gold/80">Curaduría JIRUHUB</Eyebrow>
              <h2 className="mt-4 text-[clamp(1.7rem,3.2vw,2.65rem)] font-medium leading-[1.05] tracking-[-0.04em] text-bone">
                Colecciones que se leen como un{" "}
                <span className="serif-accent text-gold">ensayo visual.</span>
              </h2>
              <p className="mt-4 max-w-md text-[13px] leading-relaxed text-mute">
                No ordenamos por algoritmo. Reunimos títulos reales que comparten una
                obsesión: el silencio, la memoria, la lluvia o la distancia de casa. Entra
                en una colección y sigue el hilo.
              </p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line border-y border-line py-5">
              {[
                { value: totals ? totals.titles.toLocaleString("es-ES") : "—", label: "Títulos en el archivo" },
                { value: "04", label: "Colecciones de autor" },
                { value: String(providers), label: "Proveedores conectados" },
              ].map((stat) => (
                <div key={stat.label} className="px-3 first:pl-0 last:pr-0">
                  <p className="font-serif text-2xl italic leading-none text-bone">
                    {stat.value}
                  </p>
                  <p className="mt-2 text-[9px] uppercase leading-relaxed tracking-[0.12em] text-mute-2">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate("/explorar?ver=colecciones")}
                className="group inline-flex h-11 items-center gap-2.5 bg-gold px-5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#f1d79f]"
              >
                Entrar en las colecciones
                <ArrowRight
                  size={13}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
              <ArrowLink href="#/explorar">Sobre la curaduría</ArrowLink>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function CollectionsSection({ collections }: { collections: Collection[] }) {
  return (
    <section className="container-page mt-16 md:mt-24" id="colecciones">
      <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-serif text-[13px] italic text-gold/80">06</span>
            <span className="h-px w-7 bg-gold/40" />
            <span className="eyebrow">Selecciones con hilo</span>
          </div>
          <h2 className="mt-3 text-[clamp(1.4rem,2.4vw,2.05rem)] font-medium leading-[1.06] tracking-[-0.035em] text-bone">
            Colecciones <span className="serif-accent text-gold">destacadas</span>
          </h2>
        </div>
        <ArrowLink href="#/explorar" className="hidden sm:inline-flex">
          Ver todas
        </ArrowLink>
      </div>
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        {collections.map((collection, index) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            className={
              index === 0
                ? "lg:col-span-7 lg:row-span-1"
                : index === 1
                  ? "lg:col-span-5"
                  : index === 2
                    ? "lg:col-span-5"
                    : "lg:col-span-7"
            }
            tall={index === 0}
          />
        ))}
      </div>
    </section>
  );
}

function CollectionCard({
  collection,
  className,
  tall,
}: {
  collection: Collection;
  className?: string;
  tall?: boolean;
}) {
  const { navigate } = useApp();
  return (
    <button
      type="button"
      onClick={() => navigate("/explorar?ver=colecciones")}
      className={`group relative overflow-hidden border border-white/10 bg-ink-3 text-left ${
        tall ? "min-h-[280px] sm:min-h-[330px]" : "min-h-[210px] sm:min-h-[230px]"
      } ${className ?? ""}`}
    >
      {collection.image ? (
        <img
          src={collection.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover opacity-65 transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] group-hover:opacity-80"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_20%,rgba(229,195,126,0.16),transparent_65%)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/50 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-gold">
            {collection.eyebrow}
          </span>
          <span className="flex size-7 items-center justify-center rounded-full border border-white/20 text-bone/70 transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-black">
            <ArrowUpRight size={13} />
          </span>
        </div>
        <div>
          <h3 className="text-[clamp(1.35rem,2.4vw,2rem)] font-medium leading-[1.05] tracking-[-0.035em] text-bone">
            {collection.title}
          </h3>
          <p className="mt-2 hidden max-w-sm text-[11.5px] leading-relaxed text-bone/60 sm:block">
            {collection.description}
          </p>
          <p className="mt-3 flex items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-bone/45">
            <span className="h-px w-5 bg-gold/60" />
            {collection.titleIds.length} títulos
          </p>
        </div>
      </div>
    </button>
  );
}

function GenresSection({ onNavigate }: { onNavigate: (to: string) => void }) {
  const { genreCounts, moodList, totals } = useCatalog();
  const counts = genreCounts.slice(0, 12);

  return (
    <section className="container-page mt-16 md:mt-24">
      <div className="grid gap-10 border-t border-line pt-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:pt-14">
        <div>
          <Eyebrow className="text-gold/80">Navegación por atmósfera</Eyebrow>
          <h2 className="mt-4 text-[clamp(1.7rem,3vw,2.5rem)] font-medium leading-[1.04] tracking-[-0.04em] text-bone">
            No busques por nombre.
            <br />
            <span className="serif-accent text-gold">Busca por lo que sientes.</span>
          </h2>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-mute">
            {genreCounts.length} géneros reales, seis estados de ánimo y un archivo de{" "}
            {totals?.titles.toLocaleString("es-ES") ?? "miles de"} títulos que se puede
            recorrer como una filmografía personal.
          </p>
          <div className="mt-6 flex flex-wrap gap-1.5">
            {moodList.slice(0, 4).map((mood) => (
              <button
                key={mood.id}
                type="button"
                onClick={() => onNavigate(`/explorar?mood=${encodeURIComponent(mood.id)}`)}
                className="border border-white/12 px-3 py-1.5 text-[10.5px] text-mute transition-colors hover:border-gold/50 hover:text-gold"
              >
                {mood.id}
              </button>
            ))}
          </div>
          <ArrowLink href="#/generos" className="mt-7 inline-flex">
            Ver todos los géneros
          </ArrowLink>
        </div>
        <div className="grid gap-x-10 gap-y-0 sm:grid-cols-2">
          {counts.map((item, index) => (
            <button
              key={item.genre}
              type="button"
              onClick={() =>
                onNavigate(`/catalogo?genero=${encodeURIComponent(item.genre)}`)
              }
              className="group flex items-baseline justify-between gap-3 border-b border-line py-3 text-left"
            >
              <span className="flex items-baseline gap-3">
                <span className="font-serif text-[11px] italic text-mute-2">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[13.5px] font-medium text-bone transition-colors group-hover:text-gold">
                  {item.genre}
                </span>
              </span>
              <span className="text-[10px] tabular-nums text-mute-2 transition-colors group-hover:text-gold/70">
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
