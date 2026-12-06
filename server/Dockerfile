# Imagen alineada con la versión de playwright del package.json.
FROM mcr.microsoft.com/playwright:v1.65.2-jammy

ENV NODE_ENV=production \
    PORT=8787 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

RUN useradd --create-home --uid 10001 appuser \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 8787

CMD ["npm", "start"]
