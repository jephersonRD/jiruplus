import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TitleListRow, PosterCard } from "../components/TitleCards";
import { Button, EmptyState, PageIntro } from "../components/ui";
import { useCatalog } from "../lib/catalog";
import { episodeCount } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

type SortKey = "relevancia" | "recientes" | "az" | "episodios";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "relevancia", label: "Relevancia" },
  { value: "recientes", label: "Más recientes" },
  { value: "episodios", label: "Más episodios" },
  { value: "az", label: "A — Z" },
];

const ALL = "Todos";
const AVAILABILITY = ["Todos", "Con enlaces", "Sin enlaces"];

export function Catalog() {
  const { route } = useApp();
  const {
    items,
    genreList,
    providers,
    updatedLabel,
    refreshing,
    refresh,
    totals,
  } = useCatalog();
  const queryString = route.query.toString();
  const initial = useMemo(() => new URLSearchParams(queryString), [queryString]);

  const [genre, setGenre] = useState(initial.get("genero") ?? ALL);
  const [year, setYear] = useState(initial.get("año") ?? ALL);
  const [provider, setProvider] = useState(initial.get("proveedor") ?? ALL);
  const [availability, setAvailability] = useState(
    initial.get("disponibilidad") ?? ALL
  );
  const [mood, setMood] = useState(initial.get("mood") ?? "");
  const [classicOnly, setClassicOnly] = useState(initial.get("clasico") === "1");
  const [sort, setSort] = useState<SortKey>(
    (initial.get("orden") as SortKey) || "relevancia"
  );
  const [search, setSearch] = useState(initial.get("q") ?? "");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [visible, setVisible] = useState(24);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    setGenre(params.get("genero") ?? ALL);
    setYear(params.get("año") ?? ALL);
    setProvider(params.get("proveedor") ?? ALL);
    setAvailability(params.get("disponibilidad") ?? ALL);
    setMood(params.get("mood") ?? "");
    setClassicOnly(params.get("clasico") === "1");
    const order = params.get("orden") as SortKey | null;
    setSort(
      order && sortOptions.some((option) => option.value === order)
        ? order
        : "relevancia"
    );
    setSearch(params.get("q") ?? "");
    setVisible(24);
  }, [queryString]);

  const years = useMemo(
    () =>
      Array.from(
        new Set(items.map((item) => item.year).filter((value) => value > 0))
      ).sort((a, b) => b - a),
    [items]
  );

  const filtered = useMemo(() => {
    const normalized = search
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const list = items.filter((item) => {
      if (genre !== ALL && !item.genres.includes(genre)) return false;
      if (year !== ALL && String(item.year) !== year) return false;
      if (provider !== ALL && !item.providerIds.includes(provider)) return false;
      if (mood && !item.moods.includes(mood)) return false;
      if (classicOnly && !item.isClassic) return false;
      if (availability === "Con enlaces" && item.episodes.length === 0) return false;
      if (availability === "Sin enlaces" && item.episodes.length > 0) return false;
      if (normalized) {
        const haystack = [
          item.title,
          item.originalTitle,
          ...item.genres,
          item.language,
          item.synopsis,
          String(item.year),
        ]
          .join(" ")
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        if (!normalized.split(/\s+/).every((word) => haystack.includes(word)))
          return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "recientes":
          return b.year - a.year || a.catalogRank - b.catalogRank;
        case "az":
          return a.title.localeCompare(b.title, "es");
        case "episodios":
          return episodeCount(b) - episodeCount(a);
        default:
          return a.catalogRank - b.catalogRank;
      }
    });
  }, [
    items,
    genre,
    year,
    provider,
    availability,
    mood,
    classicOnly,
    sort,
    search,
  ]);

  const activeFilters = [
    genre !== ALL ? { label: `Género: ${genre}`, clear: () => setGenre(ALL) } : null,
    year !== ALL ? { label: `Año: ${year}`, clear: () => setYear(ALL) } : null,
    provider !== ALL
      ? {
          label: `Proveedor: ${providers.find((item) => item.id === provider)?.name ?? provider}`,
          clear: () => setProvider(ALL),
        }
      : null,
    availability !== ALL
      ? { label: `Disponibilidad: ${availability}`, clear: () => setAvailability(ALL) }
      : null,
    mood ? { label: `Atmósfera: ${mood}`, clear: () => setMood("") } : null,
    classicOnly ? { label: "Solo clásicos", clear: () => setClassicOnly(false) } : null,
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const clearAll = () => {
    setGenre(ALL);
    setYear(ALL);
    setProvider(ALL);
    setAvailability(ALL);
    setMood("");
    setClassicOnly(false);
    setSearch("");
    setSort("relevancia");
  };

  return (
    <div>
      <PageIntro
        overline={`Catálogo real · actualizado el ${updatedLabel}`}
        title="Todos los mundos,"
        accent="en un solo archivo."
        description={`${items.length.toLocaleString("es-ES")} títulos reales de JiruPlus y JiruHub Latino. Filtra por género, año o proveedor; cada ficha enlaza a su fuente original.`}
        meta={
          <div className="flex items-end gap-6">
            <div>
              <p className="font-serif text-4xl italic leading-none text-gold">
                {String(filtered.length).padStart(2, "0")}
              </p>
              <p className="eyebrow mt-2">títulos</p>
            </div>
            <span className="hidden h-10 w-px bg-line sm:block" />
            <div className="hidden sm:block">
              <p className="font-serif text-4xl italic leading-none text-bone/70">
                {String(totals?.genres ?? genreList.length).padStart(2, "0")}
              </p>
              <p className="eyebrow mt-2">géneros</p>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="ml-2 flex h-9 items-center gap-2 border border-white/12 px-3 text-[9.5px] uppercase tracking-[0.12em] text-mute transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-50"
              disabled={refreshing}
            >
              <RefreshCw size={11} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Actualizando" : "Actualizar"}
            </button>
          </div>
        }
      >
        <div className="mt-9 flex max-w-lg items-center gap-2.5 border border-white/12 bg-white/[0.02] px-3.5">
          <Search size={15} className="shrink-0 text-gold/80" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar dentro del catálogo…"
            aria-label="Buscar dentro del catálogo"
            className="h-11 w-full bg-transparent text-[12.5px] text-bone placeholder:text-mute-2 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda del catálogo"
              className="text-mute hover:text-bone"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </PageIntro>

      <div className="sticky top-16 z-30 border-y border-line bg-ink/92 backdrop-blur-xl md:top-[76px]">
        <div className="container-page">
          <div className="scrollbar-none flex items-stretch gap-0 overflow-x-auto">
            <div className="hidden shrink-0 items-center gap-2 pr-4 pt-3 pb-2 md:hidden">
              <SlidersHorizontal size={14} className="text-gold" />
              <span className="text-[10px] uppercase tracking-[0.14em] text-mute">Filtros</span>
            </div>
            <FilterSelect
              label="Género"
              value={genre}
              options={[ALL, ...genreList]}
              onChange={setGenre}
              mobileIcon
            />
            <FilterSelect
              label="Año"
              value={year}
              options={[ALL, ...years.map(String)]}
              onChange={setYear}
            />
            <FilterSelect
              label="Proveedor"
              value={
                provider === ALL
                  ? ALL
                  : providers.find((item) => item.id === provider)?.name ?? provider
              }
              options={[
                ALL,
                ...providers.map((item) => item.name),
              ]}
              onChange={(value) =>
                setProvider(
                  value === ALL
                    ? ALL
                    : providers.find((item) => item.name === value)?.id ?? ALL
                )
              }
            />
            <FilterSelect
              label="Disponibilidad"
              value={availability}
              options={AVAILABILITY}
              onChange={setAvailability}
            />
            <FilterSelect
              label="Ordenar"
              value={sortOptions.find((option) => option.value === sort)?.label ?? ""}
              options={sortOptions.map((option) => option.label)}
              onChange={(value) =>
                setSort(
                  sortOptions.find((option) => option.label === value)?.value ??
                    "relevancia"
                )
              }
            />
            <div className="ml-auto flex shrink-0 items-center gap-2 py-2">
              {(activeFilters.length > 0 || search || mood) && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="hidden items-center gap-1.5 whitespace-nowrap text-[10px] uppercase tracking-[0.12em] text-mute transition-colors hover:text-gold sm:flex"
                >
                  <X size={12} /> Limpiar ({activeFilters.length + (search ? 1 : 0)})
                </button>
              )}
              <div className="hidden items-center gap-0.5 sm:flex" role="group" aria-label="Vista">
                <ViewButton
                  label="Vista de cuadrícula"
                  active={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <LayoutGrid size={14} />
                </ViewButton>
                <ViewButton
                  label="Vista de lista"
                  active={view === "list"}
                  onClick={() => setView("list")}
                >
                  <List size={15} />
                </ViewButton>
              </div>
            </div>
          </div>
          {activeFilters.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-line-soft py-2 scrollbar-none">
              {activeFilters.map((filter) => (
                <button
                  key={filter.label}
                  type="button"
                  onClick={filter.clear}
                  className="inline-flex shrink-0 items-center gap-1.5 border border-gold/25 bg-gold/[0.06] px-2 py-1 text-[9.5px] uppercase tracking-[0.1em] text-gold/90 transition-colors hover:border-gold/60"
                >
                  {filter.label}
                  <X size={10} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container-page pt-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-[11px] text-mute">
            Mostrando{" "}
            <span className="text-bone">{Math.min(visible, filtered.length)}</span> de{" "}
            {filtered.length} títulos
            {mood && <> · atmósfera «{mood}»</>}
          </p>
          <p className="hidden text-[9px] uppercase tracking-[0.14em] text-mute-2 sm:block">
            Catálogo real · enlaces externos · sin reproducción alojada
          </p>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Ningún título coincide"
            description="Prueba a combinar menos filtros o a buscar otro género dentro del catálogo real."
            action={<Button onClick={clearAll} variant="gold">Restablecer filtros</Button>}
          />
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {filtered.slice(0, visible).map((anime, index) => (
              <PosterCard key={anime.id} anime={anime} rank={sort === "relevancia" ? index + 1 : undefined} />
            ))}
          </div>
        ) : (
          <div className="border-t border-line">
            {filtered.slice(0, visible).map((anime, index) => (
              <TitleListRow key={anime.id} anime={anime} index={index + 1} />
            ))}
          </div>
        )}

        {visible < filtered.length && (
          <div className="mt-12 flex flex-col items-center gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setVisible((value) => value + 24)}
              className="min-w-[220px]"
            >
              Cargar más títulos
            </Button>
            <p className="text-[10px] text-mute-2">
              Quedan {filtered.length - visible} por descubrir
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ViewButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex size-7 items-center justify-center border transition-colors",
        active
          ? "border-gold/50 text-gold"
          : "border-transparent text-mute-2 hover:text-bone"
      )}
    >
      {children}
    </button>
  );
}

function useClickOutside(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return ref;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
  mobileIcon = false,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  className?: string;
  mobileIcon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex shrink-0 flex-col justify-center border-r border-line px-3 first:pl-0 sm:px-4",
        open && "bg-white/[0.02]",
        className
      )}
    >
      <span
        className={cn(
          "text-[8px] font-semibold uppercase tracking-[0.18em] text-mute-2",
          mobileIcon && "hidden md:block"
        )}
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "flex items-center gap-2 whitespace-nowrap text-left text-[11.5px] font-medium text-bone transition-colors hover:text-gold",
          mobileIcon && "py-3 md:py-1.5",
          !mobileIcon && "mt-0.5 py-1.5"
        )}
      >
        {mobileIcon && <SlidersHorizontal size={14} className="shrink-0 text-gold md:hidden" />}
        {value}
        <ChevronDown
          size={12}
          className={cn("text-mute-2 transition-transform", open && "rotate-180 text-gold")}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="scrollbar-thin absolute left-0 top-full z-40 max-h-[288px] w-[226px] overflow-y-auto border border-line bg-ink-2 py-1.5 shadow-2xl shadow-black/70"
            role="listbox"
            aria-label={label}
          >
            {options.map((option) => {
              const active = option === value;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[11.5px] transition-colors",
                    active ? "text-gold" : "text-mute hover:bg-white/[0.04] hover:text-bone"
                  )}
                >
                  {option}
                  {active && <Check size={12} />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
