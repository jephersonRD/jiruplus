import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Compass, Search, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PosterCard } from "../components/TitleCards";
import { ArrowLink, Button, EmptyState, Eyebrow, PageIntro } from "../components/ui";
import { useCatalog } from "../lib/catalog";
import { artClass } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

const SUGGESTIONS = ["Acción", "Romance", "Fantasía", "Música", "Misterio"];

export function Explore() {
  const { route } = useApp();
  const {
    items,
    search,
    collections,
    moodList,
    getItem,
    totals,
  } = useCatalog();
  const queryString = route.query.toString();
  const params = useMemo(() => new URLSearchParams(queryString), [queryString]);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [mood, setMood] = useState(params.get("mood") ?? "");
  const [collectionId, setCollectionId] = useState("");
  const [submitted, setSubmitted] = useState(params.get("q") ?? "");

  useEffect(() => {
    const current = new URLSearchParams(queryString);
    setQuery(current.get("q") ?? "");
    setSubmitted(current.get("q") ?? "");
    setMood(current.get("mood") ?? "");
    if (current.get("ver") === "colecciones") {
      window.setTimeout(() => {
        document.getElementById("colecciones")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }, [queryString]);

  const results = useMemo(() => {
    const selectedCollection = collections.find((item) => item.id === collectionId);
    const base = submitted.trim() ? search(submitted, 400) : items;
    return base.filter((item) => {
      if (mood && !item.moods.includes(mood)) return false;
      if (selectedCollection && !selectedCollection.titleIds.includes(item.id))
        return false;
      return true;
    });
  }, [submitted, mood, collectionId, items, search, collections]);

  const visibleResults = results.slice(0, 30);
  const filtered = Boolean(submitted.trim() || mood || collectionId);
  const reset = () => {
    setQuery("");
    setSubmitted("");
    setMood("");
    setCollectionId("");
  };

  return (
    <div>
      <PageIntro
        overline="Descubrimiento visual · catálogo real"
        title="Encuentra lo que"
        accent="no estabas buscando."
        description="Un buscador local sobre los metadatos reales del archivo, estados de ánimo para perderse y colecciones que se recorren como una conversación."
        meta={
          <div className="flex items-center gap-5 border border-line px-5 py-4">
            <Compass size={22} strokeWidth={1.3} className="text-gold" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-bone">
                Archivo abierto
              </p>
              <p className="mt-1 text-[10px] text-mute">
                {items.length.toLocaleString("es-ES")} títulos · {collections.length} colecciones
              </p>
            </div>
          </div>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(query);
            setCollectionId("");
          }}
          className="mt-9 flex max-w-2xl flex-col gap-2 sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-3 border border-white/14 bg-white/[0.02] px-4 transition-colors focus-within:border-gold/50">
            <Search size={17} className="shrink-0 text-gold" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Acción, romance, piano, Tokio…"
              aria-label="Buscar en el archivo"
              className="h-12 w-full bg-transparent text-[13px] text-bone placeholder:text-mute-2 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="text-mute hover:text-bone"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <Button type="submit" variant="gold" size="lg" className="sm:w-auto">
            Buscar en el archivo
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[9px] uppercase tracking-[0.16em] text-mute-2">Prueba con</span>
          {SUGGESTIONS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                setSubmitted(term);
              }}
              className="text-[10.5px] text-mute underline decoration-white/20 underline-offset-4 transition-colors hover:text-gold hover:decoration-gold/50"
            >
              {term}
            </button>
          ))}
        </div>
      </PageIntro>

      <section className="container-page mt-10 md:mt-14">
        <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
          <div>
            <Eyebrow className="text-gold/80">Estados de ánimo</Eyebrow>
            <h2 className="mt-2 text-xl font-medium tracking-[-0.03em] text-bone md:text-2xl">
              ¿Qué historia te apetece <span className="serif-accent text-gold">habitar?</span>
            </h2>
          </div>
          {(mood || collectionId || submitted) && (
            <button
              type="button"
              onClick={reset}
              className="flex shrink-0 items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-mute transition-colors hover:text-gold"
            >
              <X size={12} /> Limpiar
            </button>
          )}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-6">
          {moodList.map((item, index) => {
            const active = mood === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMood(active ? "" : item.id)}
                aria-pressed={active}
                className={cn(
                  "group relative flex min-h-[104px] flex-col justify-between p-4 text-left transition-colors duration-300",
                  active ? "bg-gold text-black" : "bg-ink-2 hover:bg-ink-4"
                )}
              >
                <span
                  className={cn(
                    "font-serif text-[11px] italic",
                    active ? "text-black/60" : "text-gold/70"
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <span
                    className={cn(
                      "block text-[12.5px] font-semibold",
                      active ? "text-black" : "text-bone"
                    )}
                  >
                    {item.id}
                  </span>
                  <span
                    className={cn(
                      "mt-1 block text-[9.5px]",
                      active ? "text-black/60" : "text-mute-2"
                    )}
                  >
                    {item.count} títulos · {item.note}
                  </span>
                </span>
                {active && <Sparkles size={12} className="absolute right-3 top-3" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="container-page mt-16 md:mt-24" id="colecciones">
        <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-serif text-[13px] italic text-gold/80">01</span>
              <span className="h-px w-7 bg-gold/40" />
              <span className="eyebrow">Colecciones de autor</span>
            </div>
            <h2 className="mt-3 text-[clamp(1.4rem,2.4vw,2.05rem)] font-medium leading-[1.06] tracking-[-0.035em] text-bone">
              Cuatro hilos, <span className="serif-accent text-gold">cuatro recorridos.</span>
            </h2>
          </div>
          <span className="hidden text-[9px] uppercase tracking-[0.14em] text-mute-2 sm:block">
            Selecciona una para filtrar
          </span>
        </div>
        <div className="mt-6 border-t border-line">
          {collections.map((collection) => {
            const active = collectionId === collection.id;
            const collectionTitles = collection.titleIds
              .map(getItem)
              .filter((item): item is NonNullable<typeof item> => Boolean(item));
            return (
              <button
                key={collection.id}
                type="button"
                onClick={() => setCollectionId(active ? "" : collection.id)}
                aria-pressed={active}
                className={cn(
                  "group grid w-full grid-cols-[84px_1fr] items-center gap-4 border-b border-line py-4 text-left transition-colors sm:grid-cols-[180px_1fr_auto] sm:gap-7 sm:py-5",
                  active ? "bg-gold/[0.05]" : "hover:bg-white/[0.02]"
                )}
              >
                <span className="relative block h-[72px] overflow-hidden sm:h-[104px]">
                  {collection.image ? (
                    <img
                      src={collection.image}
                      alt=""
                      loading="lazy"
                      className={`size-full object-cover opacity-70 transition-all duration-700 group-hover:scale-105 group-hover:opacity-90 ${artClass(collection.image)}`}
                    />
                  ) : (
                    <span className="block size-full bg-ink-3" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
                      {collection.eyebrow}
                    </span>
                    <span className="text-[9px] text-mute-2">
                      {collection.titleIds.length} títulos
                    </span>
                    {active && (
                      <span className="border border-gold/40 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-gold">
                        Filtrando
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-[16px] font-medium tracking-[-0.02em] text-bone transition-colors group-hover:text-gold sm:text-lg">
                    {collection.title}
                  </span>
                  <span className="mt-1 hidden max-w-lg text-[11.5px] leading-relaxed text-mute sm:block">
                    {collection.description}
                  </span>
                </span>
                <span className="hidden items-center gap-3 sm:flex">
                  <span className="flex -space-x-2">
                    {collectionTitles.slice(0, 3).map((item) => (
                      <img
                        key={item.id}
                        src={item.poster}
                        alt=""
                        loading="lazy"
                        className="h-12 w-8 border border-ink object-cover"
                      />
                    ))}
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-full border border-white/18 text-bone/60 transition-all duration-300 group-hover:border-gold group-hover:text-gold">
                    <ArrowUpRight size={14} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="container-page mt-16 md:mt-24">
        <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-serif text-[13px] italic text-gold/80">02</span>
              <span className="h-px w-7 bg-gold/40" />
              <span className="eyebrow">
                {filtered ? "Resultados filtrados" : "Selección abierta"}
              </span>
            </div>
            <h2 className="mt-3 flex flex-wrap items-baseline gap-3 text-[clamp(1.4rem,2.4vw,2.05rem)] font-medium leading-[1.06] tracking-[-0.035em] text-bone">
              {submitted ? (
                <>
                  «{submitted}»
                  <span className="font-serif text-lg italic text-mute">en el archivo</span>
                </>
              ) : mood ? (
                <>
                  Para <span className="serif-accent text-gold">{mood.toLowerCase()}</span>
                </>
              ) : collectionId ? (
                <>
                  Colección{" "}
                  <span className="serif-accent text-gold">
                    {collections.find((item) => item.id === collectionId)?.title}
                  </span>
                </>
              ) : (
                <>
                  Historias <span className="serif-accent text-gold">para perderse</span>
                </>
              )}
            </h2>
          </div>
          <span className="shrink-0 font-serif text-lg italic text-mute">
            {String(results.length).padStart(2, "0")}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${submitted}-${mood}-${collectionId}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7"
          >
            {results.length === 0 ? (
              <EmptyState
                icon={Search}
                title="El archivo no tiene esa respuesta"
                description="Ningún título del catálogo real coincide con esta búsqueda. Prueba con otro género o explora todo el archivo."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <Button variant="gold" onClick={reset}>
                      Limpiar filtros
                    </Button>
                    <Button variant="outline" to="/catalogo">
                      Ver catálogo completo
                    </Button>
                  </div>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
                {visibleResults.map((item) => (
                  <PosterCard
                    key={item.id}
                    anime={item}
                    showSynopsis={visibleResults.length <= 5}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-mute">
            Mostrando {Math.min(visibleResults.length, results.length)} de {results.length}{" "}
            títulos{totals ? ` · ${totals.titles.toLocaleString("es-ES")} en total` : ""}.
          </p>
          <ArrowLink href="#/catalogo">Abrir catálogo con filtros avanzados</ArrowLink>
        </div>
      </section>
    </div>
  );
}

const genreNotes: Record<string, string> = {
  Acción: "Cuerpo, movimiento y consecuencias.",
  Aventura: "Mapas que no coinciden con el mundo.",
  "Ciencia Ficción": "El futuro como forma de nostalgia.",
  Comedia: "El alivio entre dos tragedias.",
  Drama: "Lo que no se dice y sin embargo pesa.",
  Fantasía: "Reglas nuevas para viejas heridas.",
  Histórico: "El pasado como escenografía íntima.",
  Misterio: "La verdad escondida a plena luz.",
  Música: "El silencio entre dos notas.",
  Psicológico: "La habitación más difícil de cruzar.",
  Romance: "Dos tiempos que intentan coincidir.",
  Recuerdos: "La épica de lo cotidiano.",
  Sobrenatural: "Lo imposible, con modales.",
  Suspenso: "La amenaza que aún no se ve.",
  Terror: "Lo que no debería mirar de vuelta.",
  Deportes: "El sudor como forma de lenguaje.",
  Mecha: "Máquinas que cargan con culpas humanas.",
  Isekai: "Otro mundo, la misma pregunta.",
  Magia: "Poder con precio.",
  Seinen: "Historias para leer después.",
  Shounen: "La promesa de superarse.",
  Shoujo: "El detalle que lo cambia todo.",
};

export function Genres() {
  const { navigate } = useApp();
  const { genreCounts, items, moodList } = useCatalog();
  const genres = genreCounts.map((entry) => {
    const titles = items.filter((item) => item.genres.includes(entry.genre));
    return { genre: entry.genre, titles, representative: titles[0] };
  });

  return (
    <div>
      <PageIntro
        overline="Índice de atmósferas"
        title={`${genreCounts.length} formas de`}
        accent="empezar a mirar."
        description="Cada género es una puerta distinta al mismo archivo. Elige una y el catálogo llegará ya filtrado, listo para ordenar a tu manera."
        meta={
          <div className="flex items-center gap-4">
            <span className="font-serif text-4xl italic leading-none text-gold">
              {genreCounts.length}
            </span>
            <div className="max-w-[130px]">
              <p className="text-[10px] leading-relaxed text-mute">
                géneros reales
                <br />
                <span className="text-mute-2">{moodList.length} atmósferas</span>
              </p>
            </div>
          </div>
        }
      />

      <section className="container-page">
        <div className="border-t border-line">
          {genres.map((item, index) => (
            <button
              key={item.genre}
              type="button"
              onClick={() => navigate(`/catalogo?genero=${encodeURIComponent(item.genre)}`)}
              className="group grid w-full grid-cols-[54px_1fr_auto] items-center gap-4 border-b border-line py-4 text-left transition-colors hover:bg-white/[0.02] sm:grid-cols-[64px_72px_1fr_auto] sm:gap-6 sm:py-5"
            >
              <span className="font-serif text-[17px] italic text-mute-2 transition-colors group-hover:text-gold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="relative hidden h-[64px] overflow-hidden sm:block">
                {item.representative && (
                  <img
                    src={item.representative.poster}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover opacity-60 transition-all duration-700 group-hover:scale-105 group-hover:opacity-90"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-medium tracking-[-0.02em] text-bone transition-colors group-hover:text-gold sm:text-lg">
                  {item.genre}
                </span>
                <span className="mt-1 block text-[10.5px] text-mute sm:text-[11.5px]">
                  {genreNotes[item.genre] ?? "Una puerta más al archivo real."}
                </span>
              </span>
              <span className="flex items-center gap-3 text-[10px] uppercase tracking-[0.12em] text-mute-2">
                <span className="hidden sm:inline">
                  {item.titles.length} {item.titles.length === 1 ? "título" : "títulos"}
                </span>
                <span className="flex size-8 items-center justify-center rounded-full border border-white/14 transition-all duration-300 group-hover:border-gold group-hover:text-gold">
                  <ArrowRight size={13} />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="container-page mt-16 md:mt-24">
        <div className="grid gap-8 border-t border-line pt-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:pt-14">
          <div>
            <Eyebrow className="text-gold/80">Otra forma de buscar</Eyebrow>
            <h2 className="mt-4 text-[clamp(1.7rem,3vw,2.5rem)] font-medium leading-[1.04] tracking-[-0.04em] text-bone">
              Seis atmósferas,
              <br />
              <span className="serif-accent text-gold">ninguna etiqueta.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-mute">
              Si no sabes qué género elegir, elige cómo quieres sentirte después de los
              créditos.
            </p>
          </div>
          <div className="grid gap-px bg-line sm:grid-cols-2">
            {moodList.map((mood, index) => (
              <button
                key={mood.id}
                type="button"
                onClick={() => navigate(`/explorar?mood=${encodeURIComponent(mood.id)}`)}
                className="group flex min-h-[92px] flex-col justify-between bg-ink-2 p-4 text-left transition-colors hover:bg-ink-4"
              >
                <span className="flex items-center justify-between">
                  <span className="font-serif text-[11px] italic text-gold/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="text-mute-2 transition-colors group-hover:text-gold"
                  />
                </span>
                <span>
                  <span className="block text-[13px] font-medium text-bone group-hover:text-gold">
                    {mood.id}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-mute-2">
                    {mood.count} títulos · {mood.note}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
