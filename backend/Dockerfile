# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Stage 1: Build NestJS TypeScript backend
# -----------------------------------------------------------------------------
FROM node:24-alpine AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

RUN pnpm run build

# -----------------------------------------------------------------------------
# Stage 2: Production runtime (NestJS + PostgreSQL)
# -----------------------------------------------------------------------------
FROM node:24-alpine AS runtime

LABEL org.opencontainers.image.title="Payment Workbench API" \
      org.opencontainers.image.description="NestJS + PostgreSQL backend for Payment Workbench (Bug Reports, Feedback, Subscribers, Visitors, Announcements & Admin API)" \
      org.opencontainers.image.source="https://github.com/mahabub-bd/paymentstools"

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile && pnpm store prune

COPY --from=builder --chown=node:node /app/dist ./dist

ENV NODE_ENV=production \
    PORT=8080

USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/health >/dev/null 2>&1 || exit 1

CMD ["node", "dist/main.js"]
