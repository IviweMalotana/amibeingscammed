FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

# Playwright's bundled Chromium matches the browser version the scrapers send
# as their user-agent. The Debian chromium package (v156) was being served a
# degraded TikTok page (related-feed items only, no profile posts).
RUN npx playwright-core install --with-deps chromium

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx next start -p ${PORT:-3000}"]
