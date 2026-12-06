/**
 * Genera el archivo real de JIRUHUB a partir de las extensiones:
 *   - JiruPlus / Latanime  -> data/latanime-catalog.json + fichas en vivo
 *   - JiruHub Latino       -> extensions/anime_db.json
 *
 * Uso:
 *   npm run data            (reutiliza la caché de fichas)
 *   npm run data -- --refresh  (ignora la caché y vuelve a leer Latanime)
 *
 * El resultado se escribe en public/data/catalog.json. No se guardan
 * streams ni embeds: solo metadatos, portadas y enlaces externos.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const JIRUHUB = path.resolve(ROOT, "..", "JiruHub");
const SERVER = path.join(JIRUHUB, "Web", "server");
const CATALOG_FILE = path.join(SERVER, "data", "latanime-catalog.json");
const ANIME_DB_FILE = path.join(JIRUHUB, "extensions", "anime_db.json");
const CACHE_FILE = path.join(__dirname, "cache", "latanime-details.json");
const OUT_FILE = path.join(ROOT, "public", "data", "catalog.json");
const REFRESH = process.argv.includes("--refresh");

const CONCURRENCY = Number(process.env.DATA_CONCURRENCY || 10);

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const readJson = async (file, fallback) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
};

const normalize = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(latino|castellano|espanol|español|audio|subtitulado|sub|doblaje)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const titleKey = (value) => normalize(value).replace(/\s+/g, "");

const displayTitle = (value) =>
  String(value || "")
    .replace(/\s+(latino|castellano)\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();

const clean = (value) =>
  String(value || "")
    .replace(/\s+/g, " ")
    .trim();

const slug = (value) =>
  normalize(value).replace(/\s+/g, "-").slice(0, 80) || "anime";

const GENRE_MAP = {
  action: "Acción",
  adventure: "Aventura",
  comedy: "Comedia",
  drama: "Drama",
  ecchi: "Ecchi",
  fantasy: "Fantasía",
  horror: "Terror",
  "sci-fi": "Ciencia Ficción",
  "science fiction": "Ciencia Ficción",
  slice_of_life: "Recuerdos",
  "slice of life": "Recuerdos",
  sports: "Deportes",
  supernatural: "Sobrenatural",
  thriller: "Suspenso",
  mystery: "Misterio",
  romance: "Romance",
  music: "Música",
  mecha: "Mecha",
  psychological: "Psicológico",
  historical: "Histórico",
  school: "Escolares",
  isekai: "Isekai",
  harem: "Harem",
  josei: "Josei",
  seinen: "Seinen",
  shounen: "Shounen",
  shoujo: "Shoujo",
  gore: "Gore",
  martial_arts: "Lucha",
  "martial arts": "Lucha",
  military: "Militar",
  space: "Espacio",
  cars: "Carreras",
  racing: "Carreras",
  donghua: "Donghua",
  parody: "Parodia",
  demons: "Demonios",
  magic: "Magia",
  game: "Juegos",
  "game of thrones": "Juegos",
};

const translateGenre = (value) => {
  const raw = clean(value);
  if (!raw) return "";
  const mapped = GENRE_MAP[raw.toLowerCase()] || GENRE_MAP[raw.toLowerCase().replace(/\s+/g, "_")];
  if (mapped) return mapped;
  return raw
    .split(/\s+/)
    .map((word) => (word.length > 2 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(" ");
};

const MOOD_RULES = [
  { mood: "Para maratón", genres: ["Acción", "Aventura", "Lucha", "Deportes", "Mecha", "Carreras", "Comedia", "Isekai"] },
  { mood: "De noche", genres: ["Misterio", "Terror", "Suspenso", "Sobrenatural", "Gore", "Cyberpunk", "Demonios", "Psicológico"] },
  { mood: "Para sentir", genres: ["Romance", "Recuerdos", "Música", "Escolares", "Josei", "Shoujo", "Slice of Life"] },
  { mood: "Para pensar", genres: ["Drama", "Psicológico", "Ciencia Ficción", "Histórico", "Militar", "Seinen"] },
  { mood: "Épicas", genres: ["Fantasía", "Aventura", "Mecha", "Histórico", "Isekai", "Magia"] },
  { mood: "Para llorar", genres: ["Drama", "Romance", "Josei", "Música", "Recuerdos"] },
];

const moodsFor = (genres) => {
  const set = new Set(genres);
  return MOOD_RULES.filter((rule) => rule.genres.some((genre) => set.has(genre))).map(
    (rule) => rule.mood,
  );
};

const CLASSIC_PATTERNS = [
  /dragon ball/i,
  /naruto/i,
  /one piece/i,
  /sailor moon/i,
  /neon genesis evangelion/i,
  /death note/i,
  /fullmetal alchemist/i,
  /shingeki no kyojin/i,
  /attack on titan/i,
  /kimetsu no yaiba/i,
  /demon slayer/i,
  /jujutsu kaisen/i,
  /bleach/i,
  /hunter x hunter/i,
  /gintama/i,
  /code geass/i,
  /cowboy bebop/i,
  /steins gate/i,
  /monster/i,
  /sousou no frieren/i,
  /frieren/i,
  /chainsaw man/i,
  /vinland saga/i,
  /cyberpunk edgerunners/i,
  /dandadan/i,
  /slam dunk/i,
  /inuyasha/i,
  /ranma/i,
  /yu yu hakusho/i,
  /samurai champloo/i,
  /mushishi/i,
  /clannad/i,
  /toradora/i,
  /shigatsu wa kimi no uso/i,
  /violet evergarden/i,
  /made in abyss/i,
  /mob psycho/i,
  /one punch man/i,
  /spy x family/i,
  /oshi no ko/i,
];

const isClassic = (title) => CLASSIC_PATTERNS.some((pattern) => pattern.test(title));

/* ------------------------------------------------------------------ */
/* Fichas JiruPlus                                                     */
/* ------------------------------------------------------------------ */

const loadProvider = async () => {
  const url = pathToFileURL(path.join(SERVER, "providers", "jiruplus.mjs")).href;
  return import(url);
};

const mapLimit = async (items, limit, worker) => {
  let cursor = 0;
  let done = 0;
  const total = items.length;
  const results = new Array(total);
  const runners = Array.from({ length: Math.min(limit, total) }, async () => {
    while (cursor < total) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
      done += 1;
      if (done % 100 === 0 || done === total) {
        process.stdout.write(`  fichas ${done}/${total}\r`);
      }
    }
  });
  await Promise.all(runners);
  process.stdout.write("\n");
  return results;
};

const loadDetailCache = async () => {
  if (REFRESH) return {};
  const data = await readJson(CACHE_FILE, { details: {} });
  return data.details || {};
};

const saveDetailCache = async (details) => {
  await mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await writeFile(CACHE_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), details }));
};

const pickDetail = (detail, includeEpisodes) => {
  if (!detail || detail.warning) return null;
  const genres = [...new Set((detail.genres || []).map(clean).filter(Boolean))];
  const description = clean(detail.description);
  const episodes = includeEpisodes
    ? (detail.episodeGroups || []).flatMap((group) =>
        (group.episodes || []).map((episode) => ({
          number: episode.number,
          title: clean(episode.name || episode.title || `Episodio ${episode.number}`),
          cover: episode.cover || "",
          url: episode.url || "",
        })),
      )
    : [];
  if (!genres.length && !description && !episodes.length) return null;
  return {
    description,
    altTitle: clean(detail.altTitle),
    genres,
    year: detail.year || null,
    totalEpisodes: detail.episodesCount || null,
    episodes,
    episodesIncluded: Boolean(includeEpisodes),
    fetchedAt: new Date().toISOString(),
  };
};

/* ------------------------------------------------------------------ */
/* Normalización                                                       */
/* ------------------------------------------------------------------ */

const flattenLatinoEpisodes = (anime) => {
  const groups = Array.isArray(anime.episodes) ? anime.episodes : [];
  const out = [];
  for (const group of groups) {
    for (const item of group.urls || []) {
      const match = String(item.name || "").match(/(\d+)/);
      out.push({
        number: match ? Number(match[1]) : out.length + 1,
        title: clean(item.name || `Episodio ${out.length + 1}`),
        cover: "",
        url: item.url || "",
      });
    }
  }
  return out.sort((a, b) => a.number - b.number);
};

const buildLatinoSource = (anime) => ({
  provider: "jirulatino",
  providerName: "JiruHub Latino",
  id: String(anime.id),
  title: clean(anime.title),
  cover: anime.cover || "",
  language: "Latino",
  year: null,
  url: `https://github.com/jephersonRD/JiruHub/blob/main/extensions/anime_db.json`,
  description: clean(anime.description),
  genres: String(anime.genres || "")
    .split(",")
    .map(translateGenre)
    .filter(Boolean),
  episodes: flattenLatinoEpisodes(anime),
});

const main = async () => {
  const started = Date.now();
  console.log("JIRUHUB · generador de catálogo real");
  console.log("Leyendo snapshots de JiruHub…");

  const catalog = await readJson(CATALOG_FILE, { items: [] });
  const animeDb = await readJson(ANIME_DB_FILE, { animes: {} });
  const rawItems = Array.isArray(catalog.items) ? catalog.items : [];
  if (!rawItems.length) throw new Error(`Catálogo vacío: ${CATALOG_FILE}`);

  const latinoAnimes = Object.values(animeDb.animes || {});
  console.log(`  JiruPlus: ${rawItems.length} registros · JiruHub Latino: ${latinoAnimes.length} fichas`);

  console.log("Leyendo portada real de Latanime…");
  const provider = await loadProvider();
  let homeCards;
  try {
    homeCards = await provider.getHomeCards();
    console.log(
      `  tendencias ${homeCards.trending?.length || 0} · populares ${homeCards.popular?.length || 0} · episodios ${homeCards.latestEpisodes?.length || 0}`,
    );
  } catch (error) {
    console.warn("  No se pudo leer la portada; se usará el orden del catálogo.", error.message);
    homeCards = { trending: [], popular: [], latestEpisodes: [], recentSeries: [] };
  }

  const rawById = new Map(rawItems.map((item) => [item.id, item]));

  /* Ids que conservan la lista completa de episodios. */
  const fullIds = new Set(rawItems.slice(0, 420).map((item) => item.id));
  for (const list of [homeCards.trending, homeCards.popular, homeCards.recentSeries]) {
    for (const card of list || []) fullIds.add(card.id);
  }
  for (const episode of homeCards.latestEpisodes || []) fullIds.add(episode.animeId);
  const classicIds = [];
  for (const item of rawItems) {
    if (!isClassic(item.title)) continue;
    if (classicIds.length >= 24) break;
    classicIds.push(item.id);
    fullIds.add(item.id);
  }
  // Dragon Ball es una franquicia con muchas temporadas largas y siempre debe
  // conservar la lista completa de episodios, aunque no entre en el cupo clásico.
  for (const item of rawItems) {
    if (/dragon ball/i.test(item.title)) fullIds.add(item.id);
  }

  /* Fichas en vivo. */
  const cache = await loadDetailCache();
  const ids = rawItems.map((item) => item.id);
  const needsEpisodes = (id) => fullIds.has(id) && !cache[id]?.episodesIncluded;
  const missing = ids.filter((id) => !cache[id] || needsEpisodes(id));
  const cachedCount = ids.filter((id) => cache[id]).length;
  console.log(`Fichas en vivo: ${missing.length} pendientes de ${ids.length} (caché ${cachedCount})`);

  let sinceSave = 0;
  await mapLimit(missing, CONCURRENCY, async (id) => {
    try {
      const detail = await provider.getDetail(id);
      const picked = pickDetail(detail, fullIds.has(id));
      if (picked) {
        cache[id] = picked;
        sinceSave += 1;
      }
    } catch {
      /* Se reintenta en la próxima ejecución. */
    }
    if (sinceSave >= 120) {
      sinceSave = 0;
      await saveDetailCache(cache);
    }
  });
  await saveDetailCache(cache);
  console.log(`  fichas completas: ${Object.keys(cache).length}`);

  /* Agrupar por título base (Latino/Castellano y proveedores). */
  const groups = new Map();
  const order = [];

  const ensureGroup = (key, seed) => {
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        title: seed.title,
        titles: new Set(),
        covers: [],
        descriptions: [],
        genres: new Set(),
        year: null,
        languages: new Set(),
        sources: [],
        episodes: new Map(),
        catalogOrder: seed.catalogOrder ?? 999999,
        rank: seed.rank ?? 999999,
        classic: false,
      });
      order.push(key);
    }
    return groups.get(key);
  };

  rawItems.forEach((item, index) => {
    const detail = cache[item.id];
    const base = displayTitle(item.title);
    const key = titleKey(base) || `id:${item.id}`;
    const group = ensureGroup(key, { title: base, catalogOrder: index, rank: index });
    group.titles.add(clean(item.title));
    if (item.cover) group.covers.push(item.cover);
    group.languages.add(item.language || "Latino");
    if (item.year && !group.year) group.year = Number(item.year) || null;
    if (detail?.description) group.descriptions.push(detail.description);
    for (const genre of detail?.genres || []) group.genres.add(genre);
    const source = {
      provider: "jiruplus",
      providerName: "JiruPlus",
      id: item.id,
      title: clean(item.title),
      cover: item.cover || "",
      language: item.language || "Latino",
      year: Number(item.year) || null,
      url: item.url || `https://latanime.org/anime/${item.id}`,
      description: detail?.description || "",
      genres: detail?.genres || [],
    };
    group.sources.push(source);
    if (detail?.episodes?.length && (fullIds.has(item.id) || detail.episodes.length <= 30)) {
      group.episodes.set(`jiruplus:${item.id}`, {
        provider: "jiruplus",
        providerName: "JiruPlus",
        language: item.language || "Latino",
        url: source.url,
        episodes: detail.episodes.filter((episode) => episode.number),
      });
    }
    if (detail?.totalEpisodes) {
      group.episodesKnown = Math.max(group.episodesKnown || 0, detail.totalEpisodes);
    }
    if (isClassic(base) || classicIds.includes(item.id)) group.classic = true;
  });

  for (const anime of latinoAnimes) {
    const base = displayTitle(anime.title);
    const key = titleKey(base) || `latino:${anime.id}`;
    const group = ensureGroup(key, { title: base, catalogOrder: -1, rank: -1 });
    group.titles.add(clean(anime.title));
    if (anime.cover) group.covers.unshift(anime.cover);
    group.languages.add("Latino");
    if (anime.description) group.descriptions.unshift(clean(anime.description));
    const genres = String(anime.genres || "")
      .split(",")
      .map(translateGenre)
      .filter(Boolean);
    for (const genre of genres) group.genres.add(genre);
    const source = buildLatinoSource(anime);
    group.sources.push(source);
    if (source.episodes.length) {
      group.episodes.set(`jirulatino:${anime.id}`, {
        provider: "jirulatino",
        providerName: "JiruHub Latino",
        language: "Latino",
        url: source.url,
        episodes: source.episodes,
      });
      group.episodesKnown = Math.max(group.episodesKnown || 0, source.episodes.length);
    }
  }

  /* Ítems finales. */
  const items = [];
  const bySourceId = new Map();

  for (const key of order) {
    const group = groups.get(key);
    if (!group) continue;
    const sources = group.sources.filter(
      (source, index, list) =>
        list.findIndex(
          (item) => item.provider === source.provider && item.id === source.id,
        ) === index,
    );
    const primary = sources.find((source) => source.provider === "jiruplus") || sources[0];
    const genres = [...group.genres];
    const languageList = [...group.languages];
    const descriptions = [...new Set(group.descriptions)].filter(Boolean);
    const description =
      descriptions.sort((a, b) => b.length - a.length)[0] || "";
    const latinoSource = sources.find((source) => source.provider === "jirulatino");
    const metadataStatus = description && genres.length ? "detallada" : "índice";
    const episodeSources = [...group.episodes.values()].filter(
      (source) => source.episodes.length,
    );
    const episodesKnown = Math.max(
      group.episodesKnown || 0,
      episodeSources.reduce((total, source) => total + source.episodes.length, 0),
    );
    const cover = primary.cover || group.covers[0] || latinoSource?.cover || "";
    const episodeCover = episodeSources.flatMap((source) => source.episodes).find((episode) => episode.cover)?.cover;
    const id = `${primary.provider}:${primary.id}`;
    const item = {
      id,
      title: displayTitle(group.title),
      originalTitle: "",
      year: group.year || primary.year || latinoSource?.year || 0,
      status: "Desconocido",
      format: "Serie",
      ageRating: "",
      genres,
      moods: moodsFor(genres),
      synopsis:
        description ||
        "Ficha del catálogo real. La sinopsis y los episodios se consultan en la fuente original.",
      longSynopsis: description ? [description] : [],
      poster: cover,
      backdrop: episodeCover || cover,
      rating: 0,
      votes: 0,
      popularity: 100000 - items.length,
      studio: "",
      director: "",
      releaseNote:
        sources.length > 1
          ? `${sources.map((source) => source.providerName).join(" · ")}`
          : primary.providerName,
      seasonLength: episodesKnown ? `${episodesKnown} episodios` : "Episodios en la fuente",
      isClassic: group.classic,
      isNew: group.catalogOrder >= 0 && group.catalogOrder < 60,
      source: {
        kind: "extension",
        assetUrl: null,
      },
      providerIds: [...new Set(sources.map((source) => source.provider))],
      sources: sources.map((source) => ({
        provider: source.provider,
        providerName: source.providerName,
        id: source.id,
        title: source.title,
        cover: source.cover,
        language: source.language,
        year: source.year,
        url: source.url,
      })),
      language: languageList.join(" / "),
      metadataStatus,
      episodesKnown,
      episodes: episodeSources,
      externalUrl: primary.url || latinoSource?.url || "",
      catalogRank: group.rank,
      seasons: episodeSources.length
        ? [
            {
              number: 1,
              title: "Episodios disponibles",
              year: group.year || primary.year || 0,
              episodes: episodeSources[0].episodes.map((episode) => ({
                id: `${id}-e${episode.number}`,
                number: episode.number,
                season: 1,
                title: episode.title,
                synopsis: "",
                duration: 0,
                airDate: "",
                cover: episode.cover || "",
                externalUrl: episode.url || "",
                provider: episodeSources[0].provider,
              })),
            },
          ]
        : [],
    };
    items.push(item);
    bySourceId.set(id, item);
    for (const source of sources) bySourceId.set(`${source.provider}:${source.id}`, item);
  }

  /* Portada: ids reales de Latanime resueltos al grupo. */
  const resolveId = (rawId, provider = "jiruplus") =>
    bySourceId.get(`${provider}:${rawId}`)?.id || null;

  const latestEpisodes = (homeCards.latestEpisodes || [])
    .map((episode) => {
      const item = bySourceId.get(`jiruplus:${episode.animeId}`) || bySourceId.get(`jiruplus:${episode.id}`);
      if (!item) return null;
      return {
        animeId: item.id,
        title: item.title,
        episode: episode.episode || 1,
        episodeTitle: clean(episode.title),
        cover: episode.cover || item.poster,
        date: clean(episode.date),
        language: clean(episode.language) || item.language,
        url: episode.url || item.externalUrl,
      };
    })
    .filter(Boolean);

  const uniqueResolved = (ids) => [...new Set(ids.map((id) => resolveId(id)).filter(Boolean))];

  let trending = uniqueResolved((homeCards.trending || []).map((card) => card.id));
  let popular = uniqueResolved((homeCards.popular || []).map((card) => card.id));
  let recent = uniqueResolved((homeCards.recentSeries || []).map((card) => card.id));
  const classics = uniqueResolved(classicIds).filter((id) => {
    const item = items.find((entry) => entry.id === id);
    return item && item.episodes.length;
  });

  const detailed = items.filter((item) => item.metadataStatus === "detallada");
  const withEpisodes = items.filter((item) => item.episodes.length);

  if (trending.length < 8) {
    trending = [...new Set([...trending, ...detailed.slice(0, 24).map((item) => item.id)])];
  }
  if (popular.length < 8) {
    popular = [...new Set([...popular, ...withEpisodes.slice(0, 24).map((item) => item.id)])];
  }
  if (recent.length < 8) {
    recent = [...new Set([...recent, ...detailed.slice(0, 24).map((item) => item.id)])];
  }

  const hero = [];
  const seenGenres = new Set();
  for (const id of [...trending, ...recent, ...withEpisodes.map((item) => item.id)]) {
    if (hero.length >= 4) break;
    if (hero.includes(id)) continue;
    const item = items.find((entry) => entry.id === id);
    if (!item || !item.synopsis || !item.genres.length || !item.poster) continue;
    const genre = item.genres[0];
    if (seenGenres.has(genre) && hero.length < 2) continue;
    seenGenres.add(genre);
    hero.push(id);
  }
  for (const item of items) {
    if (hero.length >= 4) break;
    if (hero.includes(item.id)) continue;
    if (item.metadataStatus === "detallada" && item.poster) hero.push(item.id);
  }

  const recommended = [];
  const usedGenres = new Set();
  for (const item of detailed) {
    if (recommended.length >= 10) break;
    const genre = item.genres.find((entry) => !usedGenres.has(entry));
    if (!genre) continue;
    usedGenres.add(genre);
    recommended.push(item.id);
  }
  for (const item of detailed) {
    if (recommended.length >= 10) break;
    if (!recommended.includes(item.id)) recommended.push(item.id);
  }

  /* Proveedores y totales. */
  const providers = [
    {
      id: "jiruplus",
      name: "JiruPlus",
      site: "https://latanime.org",
      language: "Latino / Castellano",
      description: "Catálogo real de Latanime. Metadatos y enlaces a la fuente original.",
      count: items.filter((item) => item.providerIds.includes("jiruplus")).length,
      ok: true,
    },
    {
      id: "jirulatino",
      name: "JiruHub Latino",
      site: "https://github.com/jephersonRD/JiruHub",
      language: "Latino",
      description: "Catálogo anime_db.json de JiruHub Latino, con enlaces Terabox externos.",
      count: items.filter((item) => item.providerIds.includes("jirulatino")).length,
      ok: true,
    },
  ];

  const payload = {
    generatedAt: new Date().toISOString(),
    sources: {
      jiruplus: {
        catalog: "latanime-catalog.json",
        home: "latanime.org",
        updatedAt: catalog.generatedAt || null,
      },
      jirulatino: {
        catalog: "extensions/anime_db.json",
        updatedAt: animeDb.updated || null,
        version: animeDb.version || null,
      },
      detailsCached: Object.keys(cache).length,
      fullEpisodes: fullIds.size,
    },
    totals: {
      titles: items.length,
      detailed: detailed.length,
      basic: items.length - detailed.length,
      genres: new Set(items.flatMap((item) => item.genres)).size,
      episodes: items.reduce((total, item) => total + item.episodesKnown, 0),
    },
    providers,
    home: {
      hero,
      trending: trending.slice(0, 18),
      popular: popular.slice(0, 18),
      recent: recent.slice(0, 18),
      classics: classics.slice(0, 8),
      recommended: recommended.slice(0, 10),
      latestEpisodes: latestEpisodes.slice(0, 18),
    },
    items: items.sort((a, b) => {
      const aDetail = a.metadataStatus === "detallada" ? 0 : 1;
      const bDetail = b.metadataStatus === "detallada" ? 0 : 1;
      if (a.catalogRank < 0 && b.catalogRank >= 0) return -1;
      if (b.catalogRank < 0 && a.catalogRank >= 0) return 1;
      if (aDetail !== bDetail && (a.catalogRank < 60 || b.catalogRank < 60)) return aDetail - bDetail;
      return a.catalogRank - b.catalogRank;
    }),
  };

  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(payload));
  const mb = ((await readFile(OUT_FILE)).length / 1024 / 1024).toFixed(2);
  console.log(`\nListo: ${items.length} títulos · ${detailed.length} fichas ampliadas · ${payload.totals.episodes} episodios`);
  console.log(`Salida: ${OUT_FILE} (${mb} MB) en ${((Date.now() - started) / 1000).toFixed(1)}s`);
};

main().catch((error) => {
  console.error("\nError generando el catálogo:", error);
  process.exitCode = 1;
});
