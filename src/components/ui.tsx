import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Star } from "lucide-react";
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "../utils/cn";
import { useApp } from "../lib/store";

/* ------------------------------------------------------------------ */
/* Brand                                                               */
/* ------------------------------------------------------------------ */

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <a
      href="#/"
      aria-label="JIRUHUB — Inicio"
      className={cn(
        "group inline-flex items-center gap-2.5 text-bone transition-opacity hover:opacity-90",
        className
      )}
    >
      <img
        src="logo.png"
        alt=""
        width={512}
        height={426}
        className={cn(
          "w-auto shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]",
          compact ? "h-8" : "h-9 sm:h-10"
        )}
        aria-hidden="true"
      />
      <span className="flex flex-col leading-none">
        <span className="text-[13px] font-extrabold tracking-[0.26em] text-bone">
          {compact ? "JIRU" : "JIRUHUB"}
        </span>
        {!compact && (
          <span className="mt-1 text-[6.5px] font-semibold tracking-[0.42em] text-mute-2">
            ARCHIVO DE HISTORIAS
          </span>
        )}
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type Variant = "gold" | "outline" | "ghost" | "dark" | "quiet";
type Size = "sm" | "md" | "lg";

const buttonBase =
  "relative inline-flex select-none items-center justify-center gap-2 rounded-[2px] font-semibold transition-[background-color,color,border-color,transform,opacity] duration-300 ease-out active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40";

const variants: Record<Variant, string> = {
  gold: "bg-gold text-[#141009] hover:bg-[#f0d59b] border border-transparent",
  outline:
    "border border-white/18 bg-white/[0.03] text-bone backdrop-blur-sm hover:border-gold/55 hover:text-gold hover:bg-white/[0.06]",
  ghost:
    "border border-transparent text-bone/80 hover:text-gold hover:bg-white/[0.04]",
  dark: "border border-white/10 bg-ink-3/90 text-bone hover:border-white/20 hover:bg-ink-4",
  quiet:
    "border border-transparent bg-white/[0.06] text-mute hover:bg-white/10 hover:text-bone",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[11px] tracking-[0.08em] uppercase",
  md: "h-10 px-4 text-xs tracking-[0.06em]",
  lg: "h-12 px-6 text-[13px] tracking-[0.05em]",
};

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: Variant;
  size?: Size;
  to?: string;
}

export function Button({
  variant = "gold",
  size = "md",
  to,
  className,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const { navigate } = useApp();
  return (
    <button
      type="button"
      onClick={(event) => {
        onClick?.(event);
        if (to && !event.defaultPrevented) navigate(to);
      }}
      className={cn(buttonBase, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

interface LinkButtonProps extends ComponentPropsWithoutRef<"a"> {
  variant?: Variant;
  size?: Size;
}

export function LinkButton({
  variant = "outline",
  size = "md",
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <a
      className={cn(buttonBase, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </a>
  );
}

export function IconButton({
  label,
  active = false,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"button"> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
        active
          ? "border-gold/60 bg-gold/12 text-gold"
          : "border-white/14 bg-black/25 text-bone/75 backdrop-blur-md hover:border-gold/50 hover:text-gold",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Small elements                                                      */
/* ------------------------------------------------------------------ */

export function Chip({
  active = false,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"button"> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-all duration-300",
        active
          ? "border-gold bg-gold text-[#141009]"
          : "border-white/12 bg-white/[0.02] text-mute hover:border-gold/40 hover:text-bone",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Tag({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center border border-white/14 bg-black/30 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-bone/80 backdrop-blur-sm",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Rating({
  value,
  className,
  showStar = true,
}: {
  value: number;
  className?: string;
  showStar?: boolean;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-bone/85", className)}
      aria-label={`Valoración ${value} sobre 5`}
    >
      {showStar && <Star size={11} className="fill-gold text-gold" aria-hidden />}
      <span className="font-semibold tabular-nums">{value.toFixed(1)}</span>
    </span>
  );
}

export function Progress({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <div
      className={cn("h-[2px] w-full overflow-hidden bg-white/14", className)}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full bg-gold transition-[width] duration-700 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

export function Dot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-[3px] rounded-full bg-current opacity-45", className)}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */

export function PageIntro({
  overline,
  title,
  accent,
  description,
  meta,
  children,
  className,
}: {
  overline: string;
  title: string;
  accent?: string;
  description?: string;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("container-page pt-28 pb-8 md:pt-36 md:pb-12", className)}>
      <div className="flex items-center gap-3">
        <span className="size-[5px] rounded-full bg-gold" />
        <Eyebrow className="text-gold/90">{overline}</Eyebrow>
      </div>
      <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <h1 className="text-[clamp(2.35rem,5vw,4.4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-bone">
            {title}
            {accent && (
              <>
                {" "}
                <span className="serif-accent text-gold">{accent}</span>
              </>
            )}
          </h1>
          {description && (
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-mute md:text-[15px]">
              {description}
            </p>
          )}
        </div>
        {meta && <div className="shrink-0">{meta}</div>}
      </div>
      {children}
    </header>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: ElementType;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center border border-line bg-ink-2 px-6 py-20 text-center">
      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      <span className="flex size-14 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.06] text-gold">
        <Icon size={22} strokeWidth={1.4} aria-hidden />
      </span>
      <h3 className="mt-6 text-lg font-medium tracking-[-0.01em] text-bone">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">{description}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute transition-colors hover:text-gold",
        className
      )}
    >
      {children}
      <ArrowUpRight
        size={13}
        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        aria-hidden
      />
    </a>
  );
}
