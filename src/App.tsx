import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Compass, RefreshCw, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Button, Logo } from "./components/ui";
import { CatalogProvider, useCatalog } from "./lib/catalog";
import { AppProvider, useApp } from "./lib/store";
import { Catalog } from "./pages/Catalog";
import { Explore, Genres } from "./pages/Discover";
import { Favorites } from "./pages/Favorites";
import { Home } from "./pages/Home";
import { TitleDetail } from "./pages/TitleDetail";
import { Watch } from "./pages/Watch";

export default function App() {
  return (
    <AppProvider>
      <CatalogProvider>
        <Shell />
      </CatalogProvider>
    </AppProvider>
  );
}

function Shell() {
  const { route, toasts, dismissToast, transitionKey } = useApp();
  const { status, error, refresh } = useCatalog();
  const segments = route.segments;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route.path]);

  if (status === "loading") return <CatalogLoading />;
  if (status === "error") return <CatalogError message={error} onRetry={refresh} />;

  let page: ReactNode;
  switch (segments[0]) {
    case undefined:
    case "inicio":
      page = <Home />;
      break;
    case "explorar":
      page = <Explore />;
      break;
    case "catalogo":
      page = <Catalog />;
      break;
    case "generos":
      page = <Genres />;
      break;
    case "favoritos":
      page = <Favorites />;
      break;
    case "titulo":
      page = segments[1] ? <TitleDetail id={segments[1]} /> : <NotFound />;
      break;
    case "ver":
      page =
        segments[1] && segments[2] ? (
          <Watch id={segments[1]} number={segments[2]} />
        ) : (
          <NotFound />
        );
      break;
    default:
      page = <NotFound />;
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-ink text-bone">
      <a
        href="#main"
        className="sr-only z-[200] bg-gold px-4 py-3 text-xs font-bold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>

      <Header />

      <motion.main
        key={transitionKey}
        id="main"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
      >
        {page}
      </motion.main>

      <Footer />

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-5 left-1/2 z-[120] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-center gap-3 border border-white/14 bg-ink-3/96 px-4 py-3 shadow-2xl shadow-black/60 backdrop-blur-xl"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-gold" />
              <p className="flex-1 text-[11.5px] leading-snug text-bone">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Cerrar aviso"
                className="shrink-0 text-mute-2 transition-colors hover:text-gold"
              >
                <X size={13} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function CatalogLoading() {
  const reduce = useReducedMotion();
  return (
    <div className="grain relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-ink px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(229,195,126,0.10),transparent_55%)]" />
      <div className="relative flex flex-col items-center">
        <Logo />
        <div className="mt-12 h-px w-56 overflow-hidden bg-white/12 sm:w-72">
          <motion.span
            className="block h-px w-1/3 bg-gold"
            initial={{ x: "-120%" }}
            animate={reduce ? undefined : { x: ["-120%", "360%"] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold/90">
          Abriendo el archivo
        </p>
        <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-mute">
          Leyendo el catálogo real de JiruPlus y JiruHub Latino. La primera carga
          guarda una copia para las siguientes visitas.
        </p>
        <div className="mt-10 grid w-full max-w-md grid-cols-3 gap-px bg-line/70">
          {["Metadatos", "Portadas", "Episodios"].map((label) => (
            <div key={label} className="bg-ink-2 px-3 py-4">
              <span className="mx-auto block h-1 w-10 animate-pulse bg-gold/30" />
              <span className="mt-3 block text-[8.5px] uppercase tracking-[0.16em] text-mute-2">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CatalogError({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="grain flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
      <Logo />
      <p className="mt-10 font-serif text-[clamp(2.6rem,8vw,5rem)] italic leading-none text-bone/12">
        Sin señal
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-bone md:text-3xl">
        El archivo no respondió.
      </h1>
      <p className="mt-4 max-w-md text-[12.5px] leading-relaxed text-mute">
        {message ?? "No se pudo cargar el snapshot del catálogo real."} Comprueba la
        conexión o vuelve a intentarlo. La copia guardada se usará si está disponible.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="gold" size="lg" onClick={onRetry}>
          <RefreshCw size={14} /> Reintentar
        </Button>
        <Button variant="outline" size="lg" to="/">
          Volver al inicio
        </Button>
      </div>
      <p className="mt-8 text-[9.5px] uppercase tracking-[0.16em] text-mute-2">
        Snapshot: data/catalog.json
      </p>
    </div>
  );
}

function NotFound() {
  return (
    <section className="container-page flex min-h-[78vh] flex-col items-center justify-center py-28 text-center">
      <Compass size={26} strokeWidth={1.2} className="text-gold" />
      <p className="mt-6 font-serif text-[clamp(4rem,12vw,9rem)] italic leading-none text-bone/12">
        404
      </p>
      <h1 className="mt-4 text-3xl font-medium tracking-[-0.035em] text-bone md:text-4xl">
        Esta página no está en el <span className="serif-accent text-gold">archivo.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-mute">
        El enlace puede estar incompleto o pertenecer a una versión anterior. Vuelve al
        inicio o explora el catálogo real.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="gold" to="/">
          Volver al inicio
        </Button>
        <Button variant="outline" to="/explorar">
          Explorar historias
        </Button>
      </div>
    </section>
  );
}
