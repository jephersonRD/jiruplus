# Servidor JIRUHUB

API de extracción (`/api/extract`), proxy de bytes (`/api/proxy`) y health check
(`/healthz`). No sirve el frontend; Pages sigue siendo estático.

## Variables de entorno

| Variable | Defecto | Uso |
| --- | --- | --- |
| `PORT` | `8787` | Puerto HTTP. El proceso escucha en `0.0.0.0`. |
| `ALLOWED_ORIGINS` | `https://jephersonrd.github.io` (+ localhost en desarrollo) | Orígenes CORS separados por comas. Nunca `*`. |
| `CACHE_TTL_MS` | `600000` | TTL de extracciones y cabeceras de proxy. |
| `CACHE_MAX_ENTRIES` | `500` | Tamaño máximo de la caché en memoria. |
| `PLAYWRIGHT_MAX_CONCURRENCY` | `1` | Navegadores Chromium simultáneos. |
| `EXTRACT_TIMEOUT_MS` | `25000` | Tiempo máximo por extracción y espera de semáforo. |

Copia `server/.env.example` a `server/.env` solo para desarrollo. No subas `.env`.

## Docker local

```bash
docker build -f server/Dockerfile server
docker run --rm -p 8787:8787 --env-file server/.env jiruhub-api
curl http://localhost:8787/healthz
```

`/healthz` responde `{"ok":true}` sin lanzar Playwright.

## Render (recomendado para empezar)

`render.yaml` de la raíz crea el servicio con Docker, plan free, health check en
`/healthz` y las variables del servidor.

1. Entra en <https://dashboard.render.com/blueprints>.
2. **New Blueprint Instance** → conecta el repo `jephersonRD/jiruplus`.
3. Render detecta `render.yaml` y crea `jiruhub-api`.
4. Espera el primer build (5–10 min la primera vez; después ~2–4 min).
5. La URL queda como `https://jiruhub-api.onrender.com`.
6. En GitHub → repo → Settings → Secrets and variables → Actions → Variables,
   crea `API_BASE` con esa URL **sin barra final**.
7. Relanza el workflow de Pages (push o *Run workflow*).

Tiempos: primera puesta en marcha 5–10 min; redeploy 2–4 min. El plan free de
Render **duerme** el servicio tras ~15 min sin tráfico. La primera petición
puede tardar 30–60 s en despertar; el cliente muestra “Iniciando servidor, un
momento…” y reintenta la extracción una vez.

## Fly.io (alternativa)

```bash
cd server
fly launch --no-deploy   # usa el fly.toml existente y cambia `app`
fly secrets set ALLOWED_ORIGINS=https://jephersonrd.github.io
fly deploy
```

`fly.toml` fija `internal_port = 8787`, `auto_stop_machines = false` y una
máquina mínima de 1 GB (Chromium necesita memoria). Tiempo: 3–6 min por deploy.
Fly ya no tiene un plan gratuito permanente; revisa el coste antes de usarlo.

## VPS con nginx

```bash
# En el VPS, con Docker instalado:
git clone https://github.com/jephersonRD/jiruplus.git
cd jiruplus
docker build -f server/Dockerfile server -t jiruhub-api
docker run -d --restart unless-stopped --name jiruhub-api \
  -p 127.0.0.1:8787:8787 \
  -e ALLOWED_ORIGINS=https://jephersonrd.github.io \
  jiruhub-api
```

```nginx
server {
    listen 443 ssl http2;
    server_name api.tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Range $http_range;
        proxy_set_header If-Range $http_if_range;
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_read_timeout 300s;
        client_max_body_size 0;
    }
}
```

Tiempo: 5–15 min si el VPS ya existe. Es la opción más estable y sin cold starts.

## Conectar Pages

El workflow `.github/workflows/deploy.yml` inyecta `VITE_API_BASE` desde la
variable de repositorio `API_BASE`. No hay URLs de túneles en el cliente.

Para desarrollo, si `VITE_API_BASE` no está definida, el cliente usa
`http://localhost:8787`.

## Comprobar

```bash
curl -s http://localhost:8787/healthz
curl -s "http://localhost:8787/api/extract?source=jiruLatino&url=<episodio>"
curl -i -H "Range: bytes=0-1023" "http://localhost:8787/api/proxy?u=<streamUrl>&r=<referer>"
```
