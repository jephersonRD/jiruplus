# Extractores JIRUHUB — lectura previa de las extensiones

Documento de referencia escrito **antes** de programar el servidor. Todo lo que
aparece aquí sale de los fuentes que existen en el workspace. No hay dominios,
rutas ni parámetros inventados.

## Fuentes leídas

| Extensión | Archivo leído |
| --- | --- |
| JiruPlus (Latanime) | `C:\Users\RDP\Documents\JiruHub\extensions\jiruplus.js` (v0.1.7) |
| JiruHub Latino | `C:\Users\RDP\Documents\JiruHub\extensions\jiruhublatino.js` (v0.3.5) |

Nota: en este workspace no hay fuentes Kotlin de las extensiones; lo que está en
`extensions/` son los bundles JavaScript que consume Miru/Aniyomi. El flujo se ha
leído de esos bundles, que son el código real que hoy funciona en la app.

Ambas extensiones resuelven el vídeo **por HTTP**, sin `evaluateJavascript` y sin
usar un WebView. No hay ningún `videoListParse`, `videoListRequest` ni
`extractVideo` con esos nombres en los fuentes: la entrada de vídeo es `watch(url)`
y, en JiruPlus, `resolveEmbed(embed, referer)`.

---

## JiruPlus (`latanime.org`)

### Constantes y cabeceras

```js
const SITE = "https://latanime.org";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
```

Cabeceras de las peticiones a Latanime (`reqHeaders(ref)`):

```js
{
  "Miru-Url": ref,
  Referer: ref,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
  "User-Agent": UA
}
```

`Miru-Url` es una cabecera propia del motor Miru que indica la URL a pedir; en un
cliente HTTP normal se traduce a pedir directamente esa URL. El resto se reenvía
tal cual.

### Flujo del episodio

1. `watch(url)` recibe la página del episodio, p. ej.
   `https://latanime.org/ver/oshi-no-ko-s3-latino-episodio-1`.
2. Descarga esa página con `reqHeaders(full)`.
3. Extrae los servidores de los botones `data-player` (base64):

   ```js
   /<a\b[^>]*\bdata-player=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
   ```

   Si no hay `data-player`, prueba `data-video` con el mismo patrón.
   El atributo se decodifica como base64 (variante URL-safe `-`/`_` incluida).
   Un ejemplo real de la página de Oshi no Ko S3 (episodio 1):

   ```text
   dsvplay  -> https://playmogo.com/e/9fjtv095xam4
   hexload  -> https://hexload.com/embed-388kp03zk6ah
   savefiles-> https://savefiles.com/e/5vfkaad8pgzw
   ok       -> https://mega.nz/embed/#!AAwGhS5a!b_4OK4DJDn_SL4R1eXTbTVirNIeXhZHruAuXfyT7a6A
   mixdrop  -> https://mixdrop.top/e/dkkvdwxef73e80l
   voe      -> https://voe.sx/e/rzsbqbu613mp
   byse     -> https://bysewihe.com/e/hqdcvcuhxset
   ```

4. Orden de fiabilidad (`rankHost`):

   ```text
   0  byse*, filemoon*
   1  voe*, derricknationtop, ashleyhardat
   2  mixdrop*, mxdrop*
   3  mp4upload
   4  dood, playmogo, ds2
   9  resto
   ```

5. `resolveEmbed` prueba, en este orden: URL ya `.m3u8`/`.mp4`; Byse/Filemoon;
   VOE; si no, descarga el embed con `Referer: <embed>` y `User-Agent: UA` y
   prueba DoodStream, MixDrop, el *packer* de Filemoon y un `findStream` genérico.

### Byse / Filemoon (API de playback cifrada)

Detección:

```js
/(byse[a-z0-9]*\.|filemoon\.|filemooon|moonplayer|398fitus)/i
```

Host e id salen de `origin` y del patrón `/(?:e|v|embed)/([A-Za-z0-9]+)/`.
Endpoints (todos relativos al host del embed, que puede redirigir a otro host
`io` mediante `embed_frame_url`):

```text
GET  <origin>/api/videos/<id>/embed/details
GET  <io>/api/videos/<id>/embed/settings
POST <io>/api/videos/<id>/embed/captcha
POST <io>/api/videos/<id>/embed/playback
```

Cabeceras base:

```js
{
  "User-Agent": UA,
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
  "X-Requested-With": "XMLHttpRequest",
  "Origin": origin,
  "Referer": <origin>/e/<id>
}
```

Para `settings` y posteriores: `Origin`/`Referer` pasan a ser los del iframe
(`embed_frame_url`) y se añade `x-embed-parent: <origin>/e/<id>`.
`captcha` y `playback` llevan además cookies de sesión generadas en el momento:

```text
byse_viewer_id=<16+16 alfanuméricos>; byse_device_id=<16+16 alfanuméricos>
```

`captcha` devuelve `pow_token`; `playback` se pide con
`X-Captcha-Token: <pow_token>` y cuerpo:

```json
{"fingerprint":{"token":"<pow_token>","viewer_id":"<viewer>","device_id":"<device>"}}
```

La respuesta relevante es `playback.playback`:

```json
{
  "algorithm": "AES-256-GCM",
  "iv": "<base64url 12 bytes>",
  "payload": "<base64url>",
  "key_parts": ["<base64url>", "..."],
  "version": 10,
  "expires_at": "..."
}
```

Descifrado que hace la extensión: se eligen dos partes de `key_parts` según
`version` (`a = version`, `b = 31 - version`, índices `a-1` y `b-1`), se
concatenan como clave de 32 bytes, se toma el payload sin los últimos 16 bytes
(tag GCM) y se descifra en modo CTR con IV = `iv` + `00000002` (16 bytes),
`NoPadding`. El JSON resultante tiene `sources[]` con `url`, `mime_type`; se
prefiere el `mime_type` que contiene `mpegurl`.

Cabeceras del stream devuelto:

```js
{ Referer: origin + "/", "User-Agent": UA }
```

### VOE

Detección:

```js
/(voe\.sx|v-?o-?e\.|voe-video|johnfullwonder|charlestoughrace|derricknationtop|timmaybealready|richardquestionbuilding|nicolehappyoutside|rebeccapracticeloss|jenniferperformer|reitshof|ashleyhardat)/i
```

Espejos probados además del host recibido:

```text
ashleyhardat.com, derricknationtop.com, johnfullwonder.com,
charlestoughrace.com, timmaybealready.com, richardquestionbuilding.com,
nicolehappyoutside.com, rebeccapracticeloss.com
```

Página: `https://<host>/e/<id><query original>`, con `Referer: https://google.com/`,
`User-Agent: UA`, `Accept` HTML y `Accept-Language` español. Si la respuesta trae
`window.location.href = "..."`, se sigue ese espejo conservando `Referer` de la
página anterior.

Formatos de config soportados:

1. `<script type="application/json">["<cadena>"]</script>` → `voeDecode`.
2. `decodeURI('<cadena>')` (variante 2025): `decodeURIComponent`, restar 3 al
   código de cada carácter, invertir, extraer base64 de 50+ caracteres y
   `JSON.parse`.
3. Regex directa de `.m3u8` en el HTML.

`voeDecode` literal: ROT13 sobre letras, eliminar los separadores
`@$ ^^ ~@ %? *~ !! #&`, base64 → restar 3 a cada byte → invertir → base64 → UTF-8
→ JSON. Se lee `source` o `file`.

Cabeceras del stream: `{ Referer: <origin>/ , "User-Agent": UA }`.
Si la URL original tenía query (`?t=...`), se añade al stream cuando no lo lleva.

### MixDrop

Se busca `MDCore`, se desempaca el *packer* Dean Edwards y se lee
`Core.wurl` o `wurl`. Devuelve MP4 con:

```js
{ Referer: "https://mixdrop.co/", "User-Agent": UA }
```

### DoodStream

Se busca `/pass_md5/` en el HTML, se toma el token final del path y se pide
`<host>/pass_md5/<md5>` con `Referer: <embed>` y `User-Agent: UA`. La URL final es
la respuesta (sin espacios) + 10 caracteres aleatorios +
`?token=<token>&expiry=<Date.now()>`. Cabeceras: `Referer: <host>/`,
`User-Agent: UA`.

### Filemoon / genérico

- `filemoon`: localiza el `<script>` con `m3u8`, desempaca y lee `file: "..."`.
- `findStream`: busca en el HTML `src: "...mp4..."`, luego cualquier
  `http...mp4`, luego `http...m3u8`; si hay *packer*, lo desempaca y busca
  `file: "..."`.

---

## JiruHub Latino (`1024terabox.com`)

### Constantes

```js
const API_URL = "https://raw.githubusercontent.com/jephersonRD/JiruHub/main/extensions/anime_db.json";
const PAGE_SIZE = 20;
```

`@webSite`: `https://www.1024terabox.com`.

Los episodios del catálogo son enlaces de Terabox con forma
`https://1024terabox.com/s/<surl>`.

### Credenciales embebidas

La extensión trae un `cookie` completo y un `browserid` fijos para poder
reproducir sin login. Nombres de cookie usados:

```text
browserid, ndus, csrfToken, ndut_fmt, ndut_fmv, ab_sr, lang=en
```

El servidor las conserva **solo en el extractor**; nunca se envían al navegador.

### Flujo `watch(url)`

1. Si la URL termina en `.mp4`, se devuelve tal cual con cabeceras Terabox.
2. Se extrae `surl` con `/\/s\/([a-zA-Z0-9_-]+)/`.
3. Metadata:

   ```text
   GET https://www.1024terabox.com/api/shorturlinfo
       ?shorturl=<surl>&root=1&app_id=250528&web=1&channel=dubox&clienttype=0
   ```

   Cabeceras: `Cookie`, `User-Agent`, `Referer: https://www.1024terabox.com/`,
   `Origin: https://www.1024terabox.com`.

   JSON leído: `errno === 0`, `list[0].fs_id`, `shareid`, `uk`.

4. Firma HMAC-SHA1:

   ```text
   key      = "iuuPc64E4Fhn0rTXEzrnbLph0o5qyEEa"
   mensaje  = "0dubox" + browserid + timestamp_segundos
   sign     = hex(HMAC-SHA1(key, mensaje))
   ```

5. URL de streaming:

   ```text
   https://www.1024terabox.com/share/streaming
     ?uk=<uk>
     &shareid=<shareid>
     &type=M3U8_FLV_264_360
     &fid=<fs_id>
     &sign=<sign>
     &timestamp=<ts>
     &esl=1&isplayer=1&ehps=1&clienttype=0&app_id=250528&web=1&channel=dubox
   ```

6. Devuelve `type: "hls"` con cabeceras:

   ```js
   {
     "User-Agent": UA,
     "Referer": "https://www.1024terabox.com/",
     "Origin": "https://www.1024terabox.com",
     "Cookie": <cookie embebido>
   }
   ```

La respuesta del endpoint `share/streaming` es una playlist HLS
(`application/x-mpegURL`) con segmentos absolutos en `v4.freeterabox.com`.
Comprobado en vivo: los segmentos responden 200 sin la cookie, solo con
`User-Agent`, `Referer` y `Origin` de Terabox.

`dlink` (descarga directa) viene vacío en la API y no se usa. No hay firma de
Terabox alternativa en el fuente.

---

## Comprobaciones en vivo (nivel 1)

| Fuente | Entrada real | Resultado |
| --- | --- | --- |
| JiruPlus | `https://latanime.org/ver/oshi-no-ko-s3-latino-episodio-1` | 200; 7 servidores `data-player`; Byse resuelve `master.m3u8` |
| JiruPlus | Byse `https://bysewihe.com/e/hqdcvcuhxset` | details/settings/captcha/playback 200; descifrado AES-CTR correcto |
| JiruPlus | `master.m3u8` del CDN `edge1-vienna-sprintcdn.owphbf24.com` | 200 `application/vnd.apple.mpegurl` |
| JiruHub Latino | `https://1024terabox.com/s/1YN9Dl6o2yrwr6c924FZDNg` | `shorturlinfo` 200; `share/streaming` 200 `application/x-mpegURL` |
| JiruHub Latino | segmento de `v4.freeterabox.com` | 200 `application/octet-stream`, 687704 bytes |

## Diferencias y límites conocidos

- No hay `evaluateJavascript` en ninguna de las dos extensiones. El nivel 3 de la
  escalera queda implementado como mecanismo genérico, pero hoy no se usa.
- Las extensiones no publican subtítulos `.vtt`; el proxy acepta cualquier URL
  `.vtt` por si una fuente futura los expone.
- JiruPlus depende de terceros (Byse, VOE, MixDrop, Dood, MP4Upload). El servidor
  los prueba en el orden de la extensión y cae al navegador headless si el HTTP
  directo falla.
- JiruHub Latino depende de Terabox y de cookies estáticas de la extensión. Si
  Terabox invalida esas cookies, el extractor devolverá el error de Terabox y
  habrá que renovarlas en el bundle de la extensión.
