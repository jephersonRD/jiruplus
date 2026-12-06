import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "../lib/catalog";
import { useApp } from "../lib/store";

const quickLinks = [
  { label: "Tendencias de la fuente", to: "/catalogo?orden=relevancia" },
  { label: "Nuevos episodios", to: "/catalogo?orden=recientes" },
  { label: "Colecciones destacadas", to: "/explorar?ver=colecciones" },
  { label: "Favoritos guardados", to: "/favoritos" },
];

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, navigate } = useApp();
  const { search, items, genreList, totals } = useCatalog();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem("jiruhub:recent-searches") ?? "[]");
    } catch {
      return [];
    }
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  const suggestions = useMemo(
    () => genreList.slice(0, 8),
    [genreList]
  );

  const results = useMemo(
    () => (query.trim() ? search(query, 60) : []),
    [query, search]
  );
  const topResults = results.slice(0, 6);

  useEffect(() => {
    if (!searchOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timeout = window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timeout);
      window.removeEventListener("keydown", onKey);
    };
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) setQuery("");
  }, [searchOpen]);

  const saveRecent = (value: string) => {
    const term = value.trim();
    if (!term) return;
    const next = [term, ...recent.filter((item) => item !== term)].slice(0, 4);
    setRecent(next);
    try {
      window.localStorage.setItem("jiruhub:recent-searches", JSON.stringify(next));
    } catch {
      /* optional persistence */
    }
  };

  const goToResults = () => {
    if (!query.trim()) return;
    saveRecent(query);
    navigate(`/explorar?q=${encodeURIComponent(query.trim())}`);
    setSearchOpen(false);
  };

  const sourceLabel = (providerIds: string[]) =>
    providerIds.includes("jirulatino")
      ? providerIds.length > 1
        ? "JiruPlus + Latino"
        : "JiruHub Latino"
      : "JiruPlus";

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          className="fixed inset-0 z-[90] flex justify-center px-0 sm:px-6 sm:pt-24"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Buscar en JIRUHUB"
        >
          <button
            type="button"
            aria-label="Cerrar búsqueda"
            className="absolute inset-0 cursor-default bg-black/80 backdrop-blur-md"
            onClick={() => setSearchOpen(false)}
          />
          <motion.div
            className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden border border-line bg-ink-2 sm:h-auto sm:max-h-[78vh]"
            initial={reduce ? undefined : { opacity: 0, y: -14, scale: 0.99 }}
            animate={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -10, scale: 0.99 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-5">
              <Search size={17} className="shrink-0 text-gold" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") goToResults();
                }}
                placeholder="Busca títulos, géneros o atmósferas…"
                className="h-7 w-full bg-transparent text-[14px] text-bone placeholder:text-mute-2 focus:outline-none"
                aria-label="Término de búsqueda"
                autoComplete="off"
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
              <kbd className="hidden shrink-0 border border-white/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-mute-2 sm:block">
                ESC
              </kbd>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setSearchOpen(false)}
                className="flex size-7 items-center justify-center text-mute hover:text-bone sm:hidden"
              >
                <X size={17} />
              </button>
            </div>

            <div className="scrollbar-thin flex-1 overflow-y-auto">
              {!query.trim() ? (
                <div className="p-5 sm:p-6">
                  {recent.length > 0 && (
                    <div className="mb-6">
                      <p className="eyebrow">Búsquedas recientes</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {recent.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setQuery(item)}
                            className="border border-white/10 px-2.5 py-1.5 text-[11px] text-mute transition-colors hover:border-gold/40 hover:text-bone"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="eyebrow">Explora por atmósfera</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {suggestions.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setQuery(item)}
                          className="border border-white/10 px-2.5 py-1.5 text-[11px] text-mute transition-colors hover:border-gold/40 hover:text-bone"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-7 border-t border-line pt-5">
                    <p className="eyebrow">Accesos directos</p>
                    <ul className="mt-2">
                      {quickLinks.map((link) => (
                        <li key={link.label}>
                          <button
                            type="button"
                            onClick={() => {
                              navigate(link.to);
                              setSearchOpen(false);
                            }}
                            className="group flex w-full items-center justify-between gap-4 border-b border-line-soft py-2.5 text-left text-[12.5px] text-mute transition-colors hover:text-bone"
                          >
                            {link.label}
                            <ArrowUpRight
                              size={13}
                              className="text-mute-2 transition-colors group-hover:text-gold"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="p-3 sm:p-4">
                  {topResults.length > 0 ? (
                    <ul>
                      {topResults.map((anime) => (
                        <li key={anime.id}>
                          <button
                            type="button"
                            onClick={() => {
                              saveRecent(query);
                              navigate(`/titulo/${anime.id}`);
                              setSearchOpen(false);
                            }}
                            className="group flex w-full items-center gap-3.5 px-2 py-2.5 text-left transition-colors hover:bg-white/[0.035]"
                          >
                            <img
                              src={anime.poster}
                              alt=""
                              className="h-[62px] w-[44px] shrink-0 object-cover opacity-90"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span className="truncate text-[13px] font-semibold text-bone transition-colors group-hover:text-gold">
                                  {anime.title}
                                </span>
                                {anime.year > 0 && (
                                  <span className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-mute-2">
                                    {anime.year}
                                  </span>
                                )}
                              </span>
                              <span className="mt-1 flex items-center gap-2 text-[10.5px] text-mute">
                                <span className="truncate">
                                  {anime.genres.slice(0, 2).join(" · ") || "Anime"}
                                </span>
                                <span className="shrink-0 text-[9px] uppercase tracking-[0.1em] text-gold/80">
                                  {sourceLabel(anime.providerIds)}
                                </span>
                              </span>
                              <span className="mt-1 line-clamp-1 text-[10.5px] text-mute-2">
                                {anime.synopsis || "Ficha de índice. Abre el título para más datos."}
                              </span>
                            </span>
                            <ArrowRight
                              size={14}
                              className="shrink-0 text-mute-2 transition-colors group-hover:text-gold"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-14 text-center">
                      <p className="font-serif text-2xl italic text-bone/80">Sin coincidencias</p>
                      <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-mute">
                        No encontramos «{query}» en el archivo real. Prueba con un género, un
                        año o el nombre original del título.
                      </p>
                    </div>
                  )}
                  <div className="mt-2 flex flex-col gap-2 border-t border-line px-2 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[10px] text-mute-2">
                      {results.length} {results.length === 1 ? "resultado" : "resultados"} en el
                      archivo local
                    </span>
                    <button
                      type="button"
                      onClick={goToResults}
                      className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold transition-colors hover:text-bone"
                    >
                      Ver todos los resultados
                      <CornerDownLeft size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="hidden border-t border-line bg-black/25 px-5 py-2.5 text-[9.5px] text-mute-2 sm:flex sm:items-center sm:justify-between">
              <span>
                Búsqueda local sobre{" "}
                {(totals?.titles ?? items.length).toLocaleString("es-ES")} títulos reales
              </span>
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="border border-white/15 px-1 py-0.5 text-[8px]">↵</span> buscar
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="border border-white/15 px-1 py-0.5 text-[8px]">esc</span> cerrar
                </span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
