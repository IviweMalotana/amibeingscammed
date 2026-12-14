FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Chromium for Playwright. The app drives public pages only; no bundled browser
# download is needed, so the image stays smaller than a full Playwright install.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
     chromium ca-certificates fonts-liberation tzdata \
  && rm -rf /var/lib/apt/lists/*
ENV PLAYWRIGHT_EXECUTABLE_PATH=/usr/bin/chromium

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx next start -p ${PORT:-3000}"]
