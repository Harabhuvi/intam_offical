# ── Build stage ───────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Install all dependencies (including devDependencies needed for tsc/nest build)
COPY package*.json ./
RUN npm ci --ignore-scripts

COPY . .
RUN npm run build

# ── Runtime stage ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

# Security: run as non-root user
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nestjs \
 && mkdir -p /tmp/uploads \
 && chown -R nestjs:nodejs /tmp/uploads

ENV NODE_ENV=production
ENV PORT=4000

# Copy compiled output and package manifests
COPY --from=builder /app/dist          ./dist
COPY --from=builder /app/package*.json ./

# Install only production dependencies — reduces image size and attack surface
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force \
 && chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 4000

# Docker-level HEALTHCHECK supporting dynamic Cloud Run PORT
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-4000}/api/v1/health/ready" || exit 1

CMD ["node", "dist/main"]
