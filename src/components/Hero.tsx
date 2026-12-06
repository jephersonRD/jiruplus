import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Pause,
  Play,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "../lib/catalog";
import { episodeCount } from "../lib/data";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

const DURATION = 9000;

export function Hero() {
  const { home } = useCatalog();
  const slides = useMemo(() => home.hero, [home.hero]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduce = useReducedMotion();
  const { navigate, isFavorite, toggleFavorite } = useApp();
  const touchStart = useRef<number | null>(null);
  const active = slides[index] ?? slides[0];
  const favorite = active ? isFavorite(active.id) : false;
  const autoplay = !paused && !focused && !reduce;

  const go = useCallback(
    (next: number) => {
      if (!slides.length) return;
      setIndex((next + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (slides.length > 0 && index > slides.length - 1) setIndex(0);
  }, [slides.length, index]);

  useEffect(() => {
    if (!autoplay || slides.length === 0) return;
    const timeout = window.setTimeout(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, DURATION);
    return () => window.clearTimeout(timeout);
  }, [index, autoplay, slides.length]);

  if (!active) return null;

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Títulos destacados de JIRUHUB"
      className="grain relative isolate overflow-hidden bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={() => setFocused(false)}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStart.current;
        if (Math.abs(delta) > 52) go(index + (delta < 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      <div className="absolute inset-0" aria-hidden="true">
        {slides.map((slide, slideIndex) => (
          <div
            key={slide.id}
            className={cn(
              "absolute inset-0 transition-opacity duration-[1200ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
              slideIndex === index ? "opacity-100" : "opacity-0"
            )}
          >
            <img
              src={slide.backdrop}
              alt=""
              loading={slideIndex === 0 ? "eager" : "lazy"}
              fetchPriority={slideIndex === 0 ? "high" : "low"}
              className={cn(
                "size-full object-cover object-[center_38%]",
                slideIndex === index && !reduce && "animate-slow-zoom"
              )}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/78 to-ink/10 md:via-ink/62 lg:via-ink/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-black/45" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-ink via-ink/85 to-transparent" />
        <div className="absolute inset-y-0 left-0 w-[46%] bg-gradient-to-r from-ink/90 to-transparent" />
        <div className="absolute inset-0 shadow-[inset_0_0_180px_70px_rgba(0,0,0,0.45)]" />
      </div>

      <div className="container-page relative z-10 flex min-h-[720px] flex-col justify-end pt-28 pb-7 sm:min-h-[760px] md:min-h-[88svh] md:pt-36 md:pb-9">
        <div className="pointer-events-none absolute inset-y-0 right-8 hidden flex-col items-center justify-center gap-5 xl:flex">
          <span className="h-16 w-px bg-gradient-to-b from-transparent to-gold/40" />
          <span className="text-[9px] font-semibold uppercase tracking-[0.34em] text-bone/45 [writing-mode:vertical-rl]">
            Archivo JIRUHUB · Edición 2026
          </span>
          <span className="h-16 w-px bg-gradient-to-t from-transparent to-gold/40" />
        </div>

        <div className="max-w-[680px]">
          <div key={`eyebrow-${active.id}`} className="animate-fade-up flex translate-y-1 flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 border border-gold/40 bg-black/25 px-2.5 py-1.5 text-[8.5px] font-bold uppercase tracking-[0.22em] text-gold backdrop-blur-sm">
              <span className="size-1 rounded-full bg-gold" />
              Catálogo real
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-bone/55">
              Destacado {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
            {active.originalTitle && (
              <span className="hidden font-serif text-[11px] italic tracking-wide text-bone/45 sm:inline">
                {active.originalTitle}
              </span>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={reduce ? undefined : { opacity: 0, y: 16 }}
              animate={reduce ? undefined : { opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="mt-5 text-[clamp(2.65rem,6.2vw,5.45rem)] font-medium leading-[0.92] tracking-[-0.05em] text-bone text-shadow-cinema">
                {active.title}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-bone/75">
                {active.year > 0 && (
                  <>
                    <span className="tabular-nums">{active.year}</span>
                    <span className="h-3 w-px bg-white/25" />
                  </>
                )}
                <span>{active.format}</span>
                <span className="h-3 w-px bg-white/25" />
                <span>{episodeCount(active)} episodios</span>
                {active.genres[0] && (
                  <>
                    <span className="h-3 w-px bg-white/25" />
                    <span>{active.genres[0]}</span>
                  </>
                )}
                <span className="border border-white/20 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.1em] text-bone/80">
                  {active.language || "Latino"}
                </span>
                <span className="border border-white/20 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.1em] text-bone/60">
                  {active.providerIds.includes("jirulatino") ? "JiruHub Latino" : "JiruPlus"}
                </span>
              </div>
              <p className="mt-4 max-w-[490px] text-[13px] leading-[1.75] text-bone/70 md:text-[14px]">
                {active.synopsis}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate(`/titulo/${active.id}`)}
              className="group inline-flex h-12 items-center gap-3 bg-gold px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-black transition-all duration-300 hover:bg-[#f1d79f] active:scale-[0.985] sm:px-6"
            >
              Ver detalles
              <ArrowRight
                size={14}
                className="transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden
              />
            </button>
            <button
              type="button"
              onClick={() => navigate(`/titulo/${active.id}?tab=episodios`)}
              className="group inline-flex h-12 items-center gap-2.5 border border-white/25 bg-black/25 px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-bone backdrop-blur-md transition-all duration-300 hover:border-gold/60 hover:text-gold"
            >
              <Play size={12} className="fill-current" aria-hidden />
              Explorar episodios
            </button>
            <button
              type="button"
              aria-label={favorite ? "Quitar de favoritos" : "Añadir a favoritos"}
              aria-pressed={favorite}
              onClick={() => toggleFavorite(active.id)}
              className={cn(
                "flex size-12 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300",
                favorite
                  ? "border-gold/70 bg-gold/15 text-gold"
                  : "border-white/20 bg-black/25 text-bone/80 hover:border-gold/50 hover:text-gold"
              )}
            >
              <Heart size={16} className={favorite ? "fill-current" : ""} aria-hidden />
            </button>
            <span className="ml-1 hidden text-[10px] leading-tight text-bone/40 lg:block">
              Vista previa
              <br />
              sin reproducción
            </span>
          </div>
        </div>

        <div className="mt-9 border-t border-white/15 pt-4 sm:mt-12 md:flex md:items-center md:justify-between md:gap-8">
          <div className="flex flex-1 items-center gap-1 md:gap-5">
            {slides.map((slide, slideIndex) => {
              const isActive = slideIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(slideIndex)}
                  aria-label={`Ver ${slide.title}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group min-w-0 flex-1 py-2 text-left md:flex-none md:basis-0 md:grow"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-serif text-[13px] italic transition-colors",
                        isActive ? "text-gold" : "text-bone/35 group-hover:text-bone/70"
                      )}
                    >
                      {String(slideIndex + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "hidden truncate text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors md:block",
                        isActive ? "text-bone" : "text-bone/40 group-hover:text-bone/75"
                      )}
                    >
                      {slide.title}
                    </span>
                  </span>
                  <span className="mt-2.5 block h-px w-full bg-white/18">
                    {isActive ? (
                      <span
                        key={`${slide.id}-${paused}-${focused}`}
                        className="animate-hero-progress block h-px bg-gold"
                        style={{
                          ["--progress-duration" as string]: `${DURATION}ms`,
                          animationPlayState: autoplay ? "running" : paused ? "paused" : "running",
                          transform: reduce || !autoplay ? "scaleX(1)" : undefined,
                        }}
                      />
                    ) : (
                      <span
                        className={cn(
                          "block h-px bg-white/30",
                          slideIndex < index ? "w-full" : "w-0"
                        )}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 md:mt-0 md:justify-end">
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 text-bone/60 transition-colors hover:border-gold/50 hover:text-gold"
            >
              {paused ? <Play size={11} className="fill-current" /> : <Pause size={11} />}
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label="Título anterior"
                className="flex size-8 items-center justify-center rounded-full border border-white/15 text-bone/70 transition-colors hover:border-gold/50 hover:text-gold"
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label="Título siguiente"
                className="flex size-8 items-center justify-center rounded-full border border-white/15 text-bone/70 transition-colors hover:border-gold/50 hover:text-gold"
              >
                <ArrowRight size={13} />
              </button>
            </div>
            <span className="ml-2 hidden text-[9px] uppercase tracking-[0.16em] text-bone/35 xl:block">
              Metadatos y portadas de la fuente original
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
