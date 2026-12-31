# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Stage 1: Build Vite React application
# -----------------------------------------------------------------------------
FROM node:24-alpine AS builder

WORKDIR /app

# Enable pnpm via Corepack for reproducible lockfile installs
RUN corepack enable && corepack prepare pnpm@latest --activate

# Install dependencies first for optimal Docker layer caching
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Copy web source and build production bundle
COPY index.html tsconfig.json tsconfig.node.json vite.config.ts postcss.config.js tailwind.config.js ./
COPY public ./public
COPY images ./images
COPY src ./src

RUN pnpm run build

# -----------------------------------------------------------------------------
# Stage 2: Serve static SPA + embedded SQLite /api/visits server
# -----------------------------------------------------------------------------
FROM node:24-alpine AS runtime

LABEL org.opencontainers.image.title="Payment Workbench" \
      org.opencontainers.image.description="Open-source ISO 8583, EMV, HSM & PIN engineering workbench" \
      org.opencontainers.image.url="https://paybench.dev" \
      org.opencontainers.image.source="https://github.com/mahabub-bd/paymentstools"

WORKDIR /app

# Persistent SQLite directory (mount a Docker/Dokploy volume at /data)
RUN mkdir -p /data && chown -R node:node /app /data

COPY --chown=node:node server/index.mjs ./server/index.mjs
COPY --from=builder --chown=node:node /app/dist ./dist

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    DIST_DIR=/app/dist \
    DB_PATH=/data/visits.db

USER node

VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["node", "server/index.mjs"]
