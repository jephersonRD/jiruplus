# JIRUHUB — Archivo de historias

Frontend editorial en React + Vite + Tailwind para explorar el catálogo real de
**JiruPlus (Latanime)** y **JiruHub Latino**.

## Desarrollo

```bash
npm install
npm run server   # API de extracción/proxy en http://localhost:8787
npm run dev      # web en http://127.0.0.1:5173 (proxya /api a 8787)
```

Abre `http://127.0.0.1:5173/`.

En producción, `npm run server` también sirve `dist/` desde el mismo puerto
8787, de modo que el vídeo pasa por el mismo origen que la web. Los orígenes
permitidos por CORS se configuran con `ALLOWED_ORIGINS` (lista separada por
comas).

## Datos reales

El catálogo se sirve como snapshot estático desde `public/data/catalog.json`.
La app lo carga en tiempo de ejecución, lo cachea en Cache Storage y ofrece
reintento y actualización manual.

Para regenerarlo:

```bash
npm run data
```

El generador lee:

- `../JiruHub/Web/server/data/latanime-catalog.json`
- `../JiruHub/extensions/anime_db.json`
- fichas públicas de `latanime.org` (sinopsis, géneros, episodios)

Caché de fichas: `scripts/cache/latanime-details.json`. Log: `scripts/build.log`.

Cifras actuales del snapshot: 2.873 títulos únicos, 48 géneros, 2.866 fichas
ampliadas, 342 títulos con episodios enlazados (6.042 enlaces) y 46.290
episodios anunciados.

## Producción

```bash
npm run build
```

Publica el contenido de `dist/` en cualquier hosting estático:

- `index.html` (JS y CSS embebidos)
- `data/catalog.json`
- `logo.png`

El servidor debe entregar `data/catalog.json`; si el sitio vive en un subdirectorio,
la ruta relativa del snapshot se resuelve desde `document.baseURI`.

## Alcance

JIRUHUB no aloja, distribuye ni reproduce contenido audiovisual. Muestra
metadatos, portadas y enlaces externos a la fuente original. Los streams
protegidos no se extraen ni se resuelven.
