# =========================================
# Stage 1: Build TypeScript & Prisma Client
# =========================================
FROM node:22-alpine AS builder

WORKDIR /app

# OpenSSL is required by Prisma query engine on Alpine Linux
RUN apk add --no-cache openssl

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# =========================================
# Stage 2: Lightweight Production Runtime
# =========================================
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Install OpenSSL for Prisma runtime and create non-root user
RUN apk add --no-cache openssl \
  && addgroup -g 1001 -S nodejs \
  && adduser -S appuser -u 1001 -G nodejs

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder --chown=appuser:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=appuser:nodejs /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder --chown=appuser:nodejs /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder --chown=appuser:nodejs /app/prisma ./prisma
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist

RUN mkdir -p /app/node_modules/.bin \
  && ln -sf ../prisma/build/index.js /app/node_modules/.bin/prisma \
  && chown -R appuser:nodejs /app

USER appuser

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/src/server.js"]
