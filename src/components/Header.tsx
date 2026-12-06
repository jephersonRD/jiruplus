import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  Clock3,
  Compass,
  Heart,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "../lib/catalog";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";
import { SearchOverlay } from "./SearchOverlay";
import { Logo } from "./ui";

const navItems = [
  { label: "Inicio", to: "/", match: "/" },
  { label: "Explorar", to: "/explorar", match: "/explorar" },
  { label: "Catálogo", to: "/catalogo", match: "/catalogo" },
  { label: "Géneros", to: "/generos", match: "/generos" },
  { label: "Favoritos", to: "/favoritos", match: "/favoritos" },
];

function useDismissible(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

export function Header() {
  const { route, favorites, setSearchOpen } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const overlayPage =
    route.path === "/" || route.segments[0] === "titulo" || route.path === "/explorar";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  useEffect(() => setMenuOpen(false), [route.hash]);

  const isActive = (match: string) =>
    match === "/" ? route.path === "/" : route.path.startsWith(match);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled || !overlayPage
            ? "border-b border-line bg-ink/88 backdrop-blur-xl supports-[backdrop-filter]:bg-ink/78"
            : "border-b border-transparent bg-gradient-to-b from-black/65 via-black/15 to-transparent"
        )}
      >
        <div className="container-page flex h-16 items-center justify-between gap-4 md:h-[76px]">
          <div className="flex min-w-0 items-center gap-9 xl:gap-12">
            <Logo />
            <nav aria-label="Navegación principal" className="hidden lg:block">
              <ul className="flex items-center gap-6 xl:gap-8">
                {navItems.map((item) => {
                  const active = isActive(item.match);
                  return (
                    <li key={item.to}>
                      <a
                        href={`#${item.to}`}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative inline-flex h-[76px] items-center text-[11.5px] font-semibold tracking-[0.1em] uppercase transition-colors duration-300",
                          active ? "text-bone" : "text-mute hover:text-bone"
                        )}
                      >
                        {item.label}
                        {item.to === "/favoritos" && favorites.length > 0 && (
                          <span className="ml-1.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-gold px-1 text-[8px] font-bold text-black">
                            {favorites.length}
                          </span>
                        )}
                        <span
                          className={cn(
                            "absolute inset-x-0 bottom-0 h-px origin-left bg-gold transition-transform duration-300",
                            active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                          )}
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group hidden h-9 items-center gap-2.5 border border-white/12 bg-white/[0.03] pl-3 pr-2 text-mute transition-all duration-300 hover:border-gold/40 hover:text-bone sm:flex md:w-[196px] xl:w-[232px]"
            >
              <Search size={14} className="shrink-0 transition-colors group-hover:text-gold" />
              <span className="hidden flex-1 text-left text-[11.5px] md:block">Buscar títulos…</span>
              <kbd className="hidden border border-white/12 px-1 py-0.5 text-[9px] font-semibold tracking-wider text-mute-2 md:block">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              aria-label="Buscar"
              onClick={() => setSearchOpen(true)}
              className="flex size-9 items-center justify-center text-bone/80 transition-colors hover:text-gold sm:hidden"
            >
              <Search size={17} />
            </button>

            <NotificationsMenu />

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={menuOpen}
              className="flex size-9 items-center justify-center text-bone/85 transition-colors hover:text-gold lg:hidden"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay />

      <AnimatePresence>
        {menuOpen && (
          <MobileMenu
            onClose={() => setMenuOpen(false)}
            onSearch={() => {
              setMenuOpen(false);
              setSearchOpen(true);
            }}
            isActive={isActive}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(true);
  const { navigate } = useApp();
  const { home, getItem, updatedLabel } = useCatalog();
  const ref = useDismissible(open, () => setOpen(false));

  const notices = home.latestEpisodes.slice(0, 3).map((entry, index) => ({
    key: `${entry.animeId}-${entry.episode}-${index}`,
    anime: entry.item ?? getItem(entry.animeId),
    ep: entry.episode,
    title: entry.episodeTitle,
    language: entry.language,
  }));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Avisos"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-9 items-center justify-center text-bone/80 transition-colors hover:text-gold"
      >
        <Bell size={17} strokeWidth={1.7} />
        {unread && (
          <span className="absolute right-1.5 top-1.5 size-[5px] rounded-full bg-gold ring-2 ring-ink" />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+14px)] w-[302px] border border-line bg-ink-2 shadow-2xl shadow-black/60"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="eyebrow text-bone/80">Avisos del archivo</p>
              <button
                type="button"
                onClick={() => setUnread(false)}
                className="text-[10px] text-mute transition-colors hover:text-gold"
              >
                Marcar leído
              </button>
            </div>
            <ul>
              {notices.map((notice) => {
                const anime = notice.anime;
                if (!anime) return null;
                return (
                  <li key={notice.key}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/ver/${anime.id}/${notice.ep}`);
                      }}
                      className="flex w-full gap-3 border-b border-line-soft px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
                    >
                      <img
                        src={anime.poster}
                        alt=""
                        loading="lazy"
                        className="h-[46px] w-[34px] shrink-0 object-cover"
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[11.5px] font-semibold text-bone">
                            {anime.title}
                          </span>
                          {unread && <span className="size-1 shrink-0 rounded-full bg-gold" />}
                        </span>
                        <span className="mt-0.5 block line-clamp-2 text-[10.5px] leading-relaxed text-mute">
                          {notice.title || "Episodio disponible en la fuente original"}
                        </span>
                        <span className="mt-1 block text-[9px] uppercase tracking-[0.1em] text-mute-2">
                          {notice.language || "Latino"} · Ep. {notice.ep}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {notices.length === 0 && (
                <li className="px-4 py-5 text-[10.5px] leading-relaxed text-mute">
                  No hay estrenos recientes en la fuente.
                </li>
              )}
            </ul>
            <p className="px-4 py-2.5 text-[9.5px] text-mute-2">
              Últimos capítulos del snapshot · actualizado el {updatedLabel}.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileMenu({
  onClose,
  onSearch,
  isActive,
}: {
  onClose: () => void;
  onSearch: () => void;
  isActive: (match: string) => boolean;
}) {
  const { favorites, watchLater } = useApp();
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="fixed inset-0 z-[80] flex flex-col bg-ink lg:hidden"
      initial={reduce ? undefined : { opacity: 0, y: -12 }}
      animate={reduce ? undefined : { opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -12 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      role="dialog"
      aria-modal="true"
      aria-label="Menú de navegación"
    >
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <Logo />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="flex size-10 items-center justify-center text-bone hover:text-gold"
        >
          <X size={20} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-10 pt-6">
        <button
          type="button"
          onClick={onSearch}
          className="flex w-full items-center gap-3 border border-white/12 bg-white/[0.03] px-4 py-3.5 text-left text-sm text-mute"
        >
          <Search size={16} className="text-gold" />
          Buscar títulos, géneros o atmósferas
        </button>
        <nav className="mt-8" aria-label="Navegación móvil">
          <ul className="space-y-0">
            {navItems.map((item, index) => (
              <li key={item.to}>
                <a
                  href={`#${item.to}`}
                  onClick={onClose}
                  className={cn(
                    "flex items-baseline justify-between gap-4 border-b border-line py-4 transition-colors",
                    isActive(item.match) ? "text-gold" : "text-bone hover:text-gold"
                  )}
                >
                  <span className="text-[26px] font-medium tracking-[-0.03em]">{item.label}</span>
                  <span className="flex items-center gap-2">
                    {item.to === "/favoritos" && favorites.length > 0 && (
                      <span className="text-[10px] text-gold">{favorites.length}</span>
                    )}
                    <span className="font-serif text-xs italic text-mute-2">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-line bg-ink-2 p-3 text-left"
          >
            <Heart size={15} className="text-gold" />
            <p className="mt-3 text-sm text-bone">Favoritos</p>
            <p className="mt-0.5 text-[10px] text-mute">{favorites.length} guardados</p>
          </button>
          <div className="border border-line bg-ink-2 p-3">
            <Clock3 size={15} className="text-gold" />
            <p className="mt-3 text-sm text-bone">Ver después</p>
            <p className="mt-0.5 text-[10px] text-mute">{watchLater.length} títulos</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2 text-[9.5px] text-mute-2">
          <Compass size={11} />
          <span>Archivo editorial</span>
          <span className="text-line">/</span>
          <span className="inline-flex items-center gap-1 text-gold/70">
            <Sparkles size={10} /> v1.0 · catálogo real
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function HeaderSpacer() {
  return <div className="h-16 md:h-[76px]" aria-hidden />;
}

export { navItems };
