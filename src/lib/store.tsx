import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ProgressEntry } from "./data";

export interface Route {
  path: string;
  segments: string[];
  query: URLSearchParams;
  hash: string;
}

interface ToastItem {
  id: number;
  message: string;
}

interface AppContextValue {
  route: Route;
  transitionKey: number;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  favorites: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  watchLater: string[];
  isInWatchLater: (id: string) => boolean;
  toggleWatchLater: (id: string) => void;
  history: ProgressEntry[];
  updateProgress: (entry: ProgressEntry) => void;
  clearHistory: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toast: (message: string) => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const parseRoute = (rawHash: string): Route => {
  const clean = rawHash.replace(/^#/, "") || "/";
  const [pathname, search = ""] = clean.split("?");
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return {
    path,
    segments: path.split("/").filter(Boolean),
    query: new URLSearchParams(search),
    hash: rawHash,
  };
};

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be unavailable in private mode */
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.hash)
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    read<string[]>("jiruhub:favorites", [])
  );
  const [watchLater, setWatchLater] = useState<string[]>(() =>
    read<string[]>("jiruhub:watch-later", [])
  );
  const [userHistory, setUserHistory] = useState<ProgressEntry[]>(() =>
    read<ProgressEntry[]>("jiruhub:history", [])
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const pathRef = useRef<string>("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/");
    }
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const basePath = `/${route.segments[0] ?? ""}`;
    if (basePath !== pathRef.current) {
      pathRef.current = basePath;
      setTransitionKey((current) => current + 1);
    }
  }, [route.segments]);

  useEffect(() => {
    write("jiruhub:favorites", favorites);
  }, [favorites]);

  useEffect(() => {
    write("jiruhub:watch-later", watchLater);
  }, [watchLater]);

  useEffect(() => {
    write("jiruhub:history", userHistory);
  }, [userHistory]);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const next = to.startsWith("#") ? to : `#${to.startsWith("/") ? to : `/${to}`}`;
    if (window.location.hash === next) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (options?.replace) {
      window.history.replaceState(null, "", next);
      setRoute(parseRoute(next));
    } else {
      window.location.hash = next;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const toast = useCallback((message: string) => {
    const id = ++toastId.current;
    setToasts((current) => [...current.slice(-2), { id, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toggleFavorite = useCallback(
    (id: string) => {
      const exists = favorites.includes(id);
      setFavorites(
        exists ? favorites.filter((item) => item !== id) : [id, ...favorites]
      );
      toast(exists ? "Eliminado de tus favoritos" : "Añadido a tus favoritos");
    },
    [favorites, toast]
  );

  const toggleWatchLater = useCallback(
    (id: string) => {
      const exists = watchLater.includes(id);
      setWatchLater(
        exists ? watchLater.filter((item) => item !== id) : [id, ...watchLater]
      );
      toast(exists ? "Quitado de Ver después" : "Guardado en Ver después");
    },
    [watchLater, toast]
  );

  const updateProgress = useCallback((entry: ProgressEntry) => {
    setUserHistory((current) => [
      entry,
      ...current.filter((item) => item.titleId !== entry.titleId),
    ]);
  }, []);

  const clearHistory = useCallback(() => {
    setUserHistory([]);
  }, []);

  const history = useMemo(() => {
    const map = new Map<string, ProgressEntry>();
    userHistory.forEach((entry) => map.set(entry.titleId, entry));
    return Array.from(map.values());
  }, [userHistory]);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      transitionKey,
      navigate,
      favorites,
      isFavorite: (id: string) => favorites.includes(id),
      toggleFavorite,
      watchLater,
      isInWatchLater: (id: string) => watchLater.includes(id),
      toggleWatchLater,
      history,
      updateProgress,
      clearHistory,
      searchOpen,
      setSearchOpen,
      toast,
      toasts,
      dismissToast,
    }),
    [
      route,
      transitionKey,
      navigate,
      favorites,
      toggleFavorite,
      watchLater,
      toggleWatchLater,
      history,
      updateProgress,
      clearHistory,
      searchOpen,
      toast,
      toasts,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
}
