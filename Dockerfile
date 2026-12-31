# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Stage 1: Build Vite React application
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder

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
# Stage 2: Serve static SPA via unprivileged Nginx
# -----------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

LABEL org.opencontainers.image.title="Payment Workbench" \
      org.opencontainers.image.description="Open-source ISO 8583, EMV, HSM & PIN engineering workbench" \
      org.opencontainers.image.url="https://paybench.dev" \
      org.opencontainers.image.source="https://github.com/mahabub-bd/paymentstools"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
