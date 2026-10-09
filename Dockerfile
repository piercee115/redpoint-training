# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Base Image: Debian Bookworm Slim with Node 22 for glibc & native addon stability
# -----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS base
WORKDIR /app

# -----------------------------------------------------------------------------
# Stage 1: Dependencies (includes build tools for better-sqlite3 native compilation)
# -----------------------------------------------------------------------------
FROM base AS deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Stage 2: Builder
# -----------------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set dummy env vars for static generation during build if needed
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Production Runner
# -----------------------------------------------------------------------------
FROM base AS runner
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3027
ENV HOSTNAME="0.0.0.0"

# Create directory for persistent SQLite database and set permissions
RUN mkdir -p /app/data && chown -R node:node /app

# Copy dependencies and build output
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node ["/app/Training Modules", "./Training Modules/"]
COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/next.config.ts ./next.config.ts

USER node

EXPOSE 3027

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:3027/api/modules || exit 1

CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3027"]
