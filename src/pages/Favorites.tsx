import { Clock3, Heart, Library, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SectionRail } from "../components/SectionRail";
import { ContinueCard, PosterCard, TitleListRow } from "../components/TitleCards";
import { Button, EmptyState, PageIntro } from "../components/ui";
import { useCatalog } from "../lib/catalog";
import { useApp } from "../lib/store";
import { cn } from "../utils/cn";

type TabKey = "favoritos" | "despues" | "historial";

const tabs: { key: TabKey; label: string; icon: typeof Heart }[] = [
  { key: "favoritos", label: "Favoritos", icon: Heart },
  { key: "despues", label: "Ver después", icon: Library },
  { key: "historial", label: "Historial", icon: Clock3 },
];

export function Favorites() {
  const { route, favorites, watchLater, history, clearHistory, toast, navigate } = useApp();
  const { getItem, relatedItems } = useCatalog();
  const queryTab = route.query.get("tab") as TabKey | null;
  const [tab, setTab] = useState<TabKey>(
    queryTab && ["favoritos", "despues", "historial"].includes(queryTab)
      ? queryTab
      : "favoritos"
  );

  useEffect(() => {
    const next = route.query.get("tab") as TabKey | null;
    if (next && ["favoritos", "despues", "historial"].includes(next)) {
      setTab(next);
    }
  }, [route.hash]);

  const favoriteAnimes = useMemo(
    () =>
      favorites
        .map(getItem)
        .filter((anime): anime is NonNullable<typeof anime> => Boolean(anime)),
    [favorites, getItem]
  );

  const savedAnimes = useMemo(
    () =>
      watchLater
        .map(getItem)
        .filter((anime): anime is NonNullable<typeof anime> => Boolean(anime)),
    [watchLater, getItem]
  );

  const historyItems = useMemo(
    () =>
      history
        .map((entry) => ({ entry, anime: getItem(entry.titleId) }))
        .flatMap((item) => (item.anime ? [{ ...item, anime: item.anime }] : [])),
    [history, getItem]
  );

  const suggestions = favoriteAnimes.length
    ? Array.from(
        new Map(
          favoriteAnimes
            .flatMap((anime) => relatedItems(anime, 4))
            .filter((anime) => !favorites.includes(anime.id))
            .map((anime) => [anime.id, anime])
        ).values()
      ).slice(0, 7)
    : [];

  const counts: Record<TabKey, number> = {
    favoritos: favorites.length,
    despues: watchLater.length,
    historial: history.length,
  };

  const selectTab = (next: TabKey) => {
    setTab(next);
    navigate(`/favoritos?tab=${next}`, { replace: true });
  };

  return (
    <div>
      <PageIntro
        overline="Tu archivo personal · guardado en este navegador"
        title="Las historias que"
        accent="elegiste conservar."
        description="Favoritos, títulos pendientes y el rastro de tu recorrido. Todo vive únicamente en este navegador: no hay cuenta real ni sincronización."
        meta={
          <div className="flex gap-6 border-l border-gold/30 pl-5 sm:gap-8">
            {tabs.map((item) => (
              <div key={item.key}>
                <p className="font-serif text-3xl italic leading-none text-bone">
                  {String(counts[item.key]).padStart(2, "0")}
                </p>
                <p className="eyebrow mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        }
      />

      <div className="container-page">
        <div className="flex items-center gap-6 border-b border-line">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              aria-selected={tab === item.key}
              role="tab"
              className={cn(
                "group relative flex items-center gap-2 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                tab === item.key ? "text-bone" : "text-mute hover:text-bone"
              )}
            >
              <item.icon
                size={13}
                className={tab === item.key ? "text-gold" : "text-mute-2"}
                aria-hidden
              />
              {item.label}
              <span
                className={cn(
                  "text-[9px] tabular-nums",
                  tab === item.key ? "text-gold" : "text-mute-2"
                )}
              >
                {counts[item.key]}
              </span>
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 h-px bg-gold transition-transform duration-300",
                  tab === item.key ? "scale-x-100" : "scale-x-0"
                )}
              />
            </button>
          ))}
        </div>

        <div className="pt-8 md:pt-10" role="tabpanel">
          {tab === "favoritos" && (
            <>
              {favoriteAnimes.length === 0 ? (
                <EmptyState
                  icon={Heart}
                  title="Todavía no has guardado nada"
                  description="Cuando una historia te interese, pulsa el corazón del póster o de la ficha. Aparecerá aquí, en tu archivo personal."
                  action={
                    <div className="flex flex-wrap justify-center gap-3">
                      <Button variant="gold" to="/explorar">
                        Explorar historias
                      </Button>
                      <Button variant="outline" to="/catalogo">
                        Abrir catálogo
                      </Button>
                    </div>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
                  {favoriteAnimes.map((anime) => (
                    <PosterCard key={anime.id} anime={anime} />
                  ))}
                </div>
              )}
              {suggestions.length > 0 && (
                <SectionRail
                  index="·"
                  kicker="Afinidad con tu archivo"
                  title="Quizá también"
                  accent="te quede cerca"
                  className="mt-16"
                  railClassName="mt-5"
                >
                  {suggestions.map((anime) => (
                    <PosterCard
                      key={anime.id}
                      anime={anime}
                      className="w-[44vw] min-w-[148px] max-w-[196px] shrink-0 snap-start sm:w-[180px] lg:w-[198px]"
                    />
                  ))}
                </SectionRail>
              )}
            </>
          )}

          {tab === "despues" && (
            <>
              {savedAnimes.length === 0 ? (
                <EmptyState
                  icon={Library}
                  title="Tu lista de espera está vacía"
                  description="Usa el icono + de cada título para dejarlo preparado. Es tu cola de exploración, sin algoritmos y sin reproducción real."
                  action={
                    <Button variant="gold" to="/explorar">
                      Descubrir títulos
                    </Button>
                  }
                />
              ) : (
                <div className="border-t border-line">
                  {savedAnimes.map((anime, index) => (
                    <TitleListRow key={anime.id} anime={anime} index={index + 1} />
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "historial" && (
            <>
              {historyItems.length === 0 ? (
                <EmptyState
                  icon={Clock3}
                  title="Aún no hay un recorrido que retomar"
                  description="Abre la ficha o la disponibilidad de cualquier título y tu recorrido aparecerá aquí. El historial se guarda solo en este navegador."
                  action={
                    <Button variant="gold" to="/catalogo">
                      Elegir una historia
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-[12px] font-medium text-bone">
                        Retoma donde lo dejaste
                      </p>
                      <p className="mt-1 text-[10.5px] text-mute">
                        {historyItems.length} títulos en tu recorrido
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearHistory();
                        toast("Historial vaciado");
                      }}
                      className="inline-flex items-center gap-2 border border-white/12 px-3 py-2 text-[10px] uppercase tracking-[0.1em] text-mute transition-colors hover:border-gold/40 hover:text-gold"
                    >
                      <Trash2 size={12} /> Vaciar historial
                    </button>
                  </div>
                  <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                    {historyItems.map(({ anime, entry }) => (
                      <ContinueCard
                        key={anime.id}
                        anime={anime}
                        episode={entry.episode}
                        percent={entry.percent}
                        updatedAt={entry.updatedAt}
                        className="w-full"
                      />
                    ))}
                  </div>
                  <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                    <p className="max-w-md text-[11px] leading-relaxed text-mute-2">
                      El historial se guarda únicamente en este navegador. No hay cuenta ni sincronización entre dispositivos.
                    </p>
                    <button
                      type="button"
                      onClick={() => selectTab("favoritos")}
                      className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold transition-colors hover:text-bone"
                    >
                      <RotateCcw size={12} /> Ver mis favoritos
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
