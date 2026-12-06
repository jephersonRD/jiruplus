import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { ArrowLink } from "./ui";

interface SectionRailProps {
  index: string;
  kicker?: string;
  title: string;
  accent?: string;
  description?: string;
  moreHref?: string;
  moreLabel?: string;
  children: ReactNode;
  className?: string;
  railClassName?: string;
}

export function SectionRail({
  index,
  kicker,
  title,
  accent,
  description,
  moreHref,
  moreLabel = "Ver todo",
  children,
  className,
  railClassName,
}: SectionRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const update = useCallback(() => {
    const node = railRef.current;
    if (!node) return;
    setCanLeft(node.scrollLeft > 8);
    setCanRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 8);
  }, []);

  useEffect(() => {
    update();
    const node = railRef.current;
    if (!node) return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [update]);

  const scroll = (direction: 1 | -1) => {
    const node = railRef.current;
    if (!node) return;
    node.scrollBy({
      left: direction * node.clientWidth * 0.82,
      behavior: "smooth",
    });
  };

  return (
    <section className={cn("container-page mt-16 md:mt-24", className)}>
      <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="font-serif text-[13px] italic text-gold/80">{index}</span>
            <span className="h-px w-7 bg-gold/40" aria-hidden />
            <span className="eyebrow truncate">{kicker ?? "Selección JIRUHUB"}</span>
          </div>
          <h2 className="mt-3 text-[clamp(1.4rem,2.4vw,2.05rem)] font-medium leading-[1.06] tracking-[-0.035em] text-bone">
            {title}
            {accent && (
              <>
                {" "}
                <span className="serif-accent text-gold">{accent}</span>
              </>
            )}
          </h2>
          {description && (
            <p className="mt-2 hidden max-w-lg text-[13px] leading-relaxed text-mute sm:block">
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          {moreHref && (
            <ArrowLink href={moreHref} className="hidden sm:inline-flex">
              {moreLabel}
            </ArrowLink>
          )}
          <div className="hidden items-center gap-1.5 md:flex">
            <RailButton
              label="Desplazar a la izquierda"
              onClick={() => scroll(-1)}
              disabled={!canLeft}
            >
              <ArrowLeft size={15} strokeWidth={1.6} aria-hidden />
            </RailButton>
            <RailButton
              label="Desplazar a la derecha"
              onClick={() => scroll(1)}
              disabled={!canRight}
            >
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden />
            </RailButton>
          </div>
        </div>
      </div>
      <div
        ref={railRef}
        className={cn(
          "scrollbar-none -mx-5 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth px-5 pb-2 sm:-mx-8 sm:px-8 md:mx-0 md:gap-5 md:px-0",
          railClassName
        )}
      >
        {children}
        <span className="w-1 shrink-0 md:hidden" aria-hidden />
      </div>
      {moreHref && (
        <div className="mt-5 sm:hidden">
          <ArrowLink href={moreHref}>{moreLabel}</ArrowLink>
        </div>
      )}
    </section>
  );
}

function RailButton({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 items-center justify-center rounded-full border border-white/14 text-bone/80 transition-all duration-300 hover:border-gold/50 hover:text-gold disabled:pointer-events-none disabled:opacity-25"
    >
      {children}
    </button>
  );
}
