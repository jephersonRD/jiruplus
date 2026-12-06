import Hls from "hls.js";
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { apiUrl, proxyUrl } from "../lib/api";
import { cn } from "../utils/cn";

interface ExtractResponse {
  streamUrl: string;
  referer: string;
  headers: Record<string, string>;
  expiresAt: string;
  level: 1 | 2 | 3;
}

interface PlayerProps {
  source: string;
  url: string;
  title: string;
  poster?: string;
  fallbackUrl?: string;
  subtitles?: { url: string; label: string; lang?: string }[];
  episodeBadge?: string;
  languageLabel?: string;
  sourceLabel?: string;
  episodeTitle?: string;
  footer?: ReactNode;
  className?: string;
}

type Phase = "idle" | "loading" | "playing" | "error" | "iframe";

const isHls = (url: string) => /\.m3u8(?:\?|#|$)/i.test(url);

export function Player({
  source,
  url,
  title,
  poster,
  fallbackUrl,
  subtitles = [],
  episodeBadge,
  languageLabel,
  sourceLabel,
  episodeTitle,
  footer,
  className,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [stream, setStream] = useState<ExtractResponse | null>(null);
  const [error, setError] = useState<string>("");
  const [loadingLabel, setLoadingLabel] = useState("Resolviendo el episodio…");

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, []);

  // Cambiar de episodio debe parar el stream anterior y volver al botón.
  useEffect(() => {
    abortRef.current?.abort();
    hlsRef.current?.destroy();
    hlsRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    setStream(null);
    setError("");
    setLoadingLabel("Resolviendo el episodio…");
    setPhase("idle");
  }, [source, url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || phase !== "playing") return;

    hlsRef.current?.destroy();
    hlsRef.current = null;
    video.removeAttribute("src");
    video.load();

    const src = proxyUrl(stream.streamUrl, stream.referer);

    if (isHls(stream.streamUrl) && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 30,
      });
      hlsRef.current = hls;
      let recovered = false;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void video.play().catch(() => undefined);
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (!recovered) {
          recovered = true;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            return;
          }
        }
        setError("El reproductor no pudo cargar el stream.");
        setPhase("error");
      });
    } else if (
      isHls(stream.streamUrl) &&
      video.canPlayType("application/vnd.apple.mpegurl")
    ) {
      video.src = src;
      void video.play().catch(() => undefined);
    } else {
      video.src = src;
      void video.play().catch(() => undefined);
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [stream, phase]);

  const start = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("loading");
    setError("");
    setLoadingLabel("Comprobando servidor…");

    // Ping informativo: si tarda más de 3 s, avisamos de que el host está
    // despertando, pero no bloqueamos la extracción (Render free tarda 30-60 s).
    const healthPromise = fetch(apiUrl("/healthz"), {
      signal: AbortSignal.timeout(8000),
    })
      .then((response) => response.ok)
      .catch(() => false);
    const slow = new Promise<"slow">((resolve) => {
      window.setTimeout(() => resolve("slow"), 3000);
    });
    const first = await Promise.race([
      healthPromise.then((healthy) => ({ kind: "health" as const, healthy })),
      slow.then(() => ({ kind: "slow" as const })),
    ]);
    if (first.kind === "slow") {
      setLoadingLabel("Iniciando servidor, un momento…");
    }
    const healthy =
      first.kind === "health" ? first.healthy : await healthPromise;
    if (controller.signal.aborted) return;
    setLoadingLabel(
      healthy ? "Resolviendo el episodio…" : "Iniciando servidor, un momento…",
    );

    const extractOnce = async (): Promise<ExtractResponse> => {
      const attempt = new AbortController();
      const forwardAbort = () => attempt.abort();
      controller.signal.addEventListener("abort", forwardAbort, { once: true });
      const timer = window.setTimeout(() => attempt.abort(), 35_000);
      try {
        let response: Response;
        try {
          response = await fetch(
            apiUrl(
              `/api/extract?source=${encodeURIComponent(source)}&url=${encodeURIComponent(url)}`,
            ),
            { signal: attempt.signal },
          );
        } catch (caught) {
          const retryable = new Error(
            caught instanceof Error ? caught.message : String(caught),
          ) as Error & { retryable?: boolean };
          retryable.retryable = true;
          throw retryable;
        }
        const text = await response.text();
        let payload:
          | (ExtractResponse & { error?: string; detail?: string; level?: number })
          | null = null;
        try {
          payload = JSON.parse(text) as ExtractResponse;
        } catch {
          payload = null;
        }
        if (!payload) {
          throw new Error(
            `La API de reproducción respondió ${response.status} con HTML. Configura API_BASE con la URL del servidor Node.`,
          );
        }
        if (!response.ok || !payload.streamUrl) {
          throw new Error(
            payload.detail || payload.error || `HTTP ${response.status}`,
          );
        }
        return payload;
      } finally {
        window.clearTimeout(timer);
        controller.signal.removeEventListener("abort", forwardAbort);
      }
    };

    try {
      let payload: ExtractResponse | null = null;
      let lastError: Error | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          payload = await extractOnce();
          break;
        } catch (caught) {
          lastError = caught instanceof Error ? caught : new Error(String(caught));
          const retryable = (caught as { retryable?: boolean }).retryable === true;
          if (!retryable || attempt === 1) break;
          setLoadingLabel("Reintentando conexión con el servidor…");
        }
      }
      if (!payload) throw lastError ?? new Error("No se pudo extraer el vídeo");
      setStream(payload);
      setPhase("playing");
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      if (controller.signal.aborted) return;
      setError(caught instanceof Error ? caught.message : String(caught));
      setPhase("error");
    }
  };

  const showChrome = phase !== "iframe";

  return (
    <div
      className={cn(
        "overflow-hidden border border-white/12 bg-black shadow-2xl shadow-black/50",
        className,
      )}
    >
      <div className="relative aspect-video bg-black">
        {showChrome && (episodeBadge || languageLabel) && (
          <span className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2 sm:left-4 sm:top-4">
            {episodeBadge && (
              <span className="border border-gold/40 bg-black/60 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-gold backdrop-blur-sm">
                {episodeBadge}
              </span>
            )}
            {languageLabel && (
              <span className="border border-white/20 bg-black/55 px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-bone/85 backdrop-blur-sm">
                {languageLabel}
              </span>
            )}
          </span>
        )}

        {phase === "idle" && (
          <button
            type="button"
            onClick={() => void start()}
            className="group absolute inset-0 block size-full overflow-hidden text-left"
            aria-label="Reproducir este episodio en JIRUHUB"
          >
            {poster && (
              <img
                src={poster}
                alt=""
                referrerPolicy="no-referrer"
                className="size-full object-cover opacity-75 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
              />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <span className="flex size-16 items-center justify-center rounded-full border border-white/35 bg-black/45 text-bone shadow-2xl backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:border-gold group-hover:bg-gold group-hover:text-black sm:size-20">
                <Play size={24} className="ml-1 fill-current" />
              </span>
              <span className="px-4 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-bone drop-shadow-lg sm:text-[12px]">
                Reproducir aquí
              </span>
              <span className="hidden max-w-xs px-4 text-center text-[9.5px] leading-relaxed text-bone/60 sm:block">
                Se reproduce dentro de JIRUHUB, sin abrir la fuente original
              </span>
            </span>
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-4">
              <span className="min-w-0">
                {sourceLabel && (
                  <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-gold/90">
                    {sourceLabel}
                  </span>
                )}
                <span className="mt-1 block truncate text-[13px] font-semibold text-bone sm:text-[15px]">
                  {episodeTitle || title}
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 border border-white/20 bg-black/50 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-bone/85 backdrop-blur-sm sm:flex">
                <ShieldCheck size={11} /> En JIRUHUB
              </span>
            </span>
          </button>
        )}

        {phase === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-bone/70">
            <Loader2 size={26} className="animate-spin text-gold" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em]">
              {loadingLabel}
            </p>
          </div>
        )}

        {(phase === "playing" || phase === "error") && (
          <video
            ref={videoRef}
            controls
            playsInline
            poster={poster}
            className="size-full bg-black"
            onError={() => {
              setError("El navegador no pudo reproducir el archivo.");
              setPhase("error");
            }}
          >
            {subtitles.map((track) => (
              <track
                key={track.url}
                kind="subtitles"
                src={proxyUrl(track.url, stream?.referer ?? "")}
                label={track.label}
                srcLang={track.lang ?? "es"}
              />
            ))}
          </video>
        )}

        {phase === "iframe" && fallbackUrl && (
          <iframe
            src={fallbackUrl}
            title={title}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="no-referrer"
            className="size-full bg-black"
          />
        )}

        {phase === "error" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center">
            <AlertTriangle size={22} className="text-gold" />
            <p className="max-w-lg text-[11px] leading-relaxed text-bone/75">
              No se pudo reproducir aquí. {error}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void start()}
                className="inline-flex h-10 items-center gap-2 border border-gold/50 px-4 text-[9.5px] font-bold uppercase tracking-[0.12em] text-gold transition-colors hover:bg-gold hover:text-black"
              >
                <RotateCcw size={12} /> Reintentar
              </button>
              {fallbackUrl && (
                <button
                  type="button"
                  onClick={() => setPhase("iframe")}
                  className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 text-[9.5px] font-bold uppercase tracking-[0.12em] text-bone transition-colors hover:border-gold hover:text-gold"
                >
                  Probar iframe
                </button>
              )}
              {fallbackUrl && (
                <a
                  href={fallbackUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 text-[9.5px] font-bold uppercase tracking-[0.12em] text-bone transition-colors hover:border-gold hover:text-gold"
                >
                  Abrir fuente <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {phase === "playing" && stream && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-ink-2 px-3 py-2 text-[9px] uppercase tracking-[0.12em] text-mute-2">
          <span>
            Extracto nivel {stream.level} · {isHls(stream.streamUrl) ? "HLS" : "MP4"}
          </span>
          <span>Servido por JIRUHUB</span>
        </div>
      )}

      {footer}

      {phase === "iframe" && (
        <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-ink-2 px-3 py-2">
          <span className="text-[9px] uppercase tracking-[0.12em] text-mute-2">
            Reproducción embebida de la fuente
          </span>
          <button
            type="button"
            onClick={() => setPhase(stream ? "playing" : "idle")}
            className="text-[9px] font-semibold uppercase tracking-[0.12em] text-gold"
          >
            Volver a JIRUHUB
          </button>
        </div>
      )}
    </div>
  );
}
