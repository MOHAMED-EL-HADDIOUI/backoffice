# syntax=docker/dockerfile:1

# ---- Build stage ----
FROM node:22-slim AS build
WORKDIR /app

# pnpm is installed via corepack so the pinned "packageManager" version is used.
RUN corepack enable

# Install all dependencies (build needs vite + esbuild).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile

# Copy sources and build the production bundle.
COPY . .
RUN pnpm build

# ---- Runtime stage ----
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN corepack enable

# The server bundle is built with --packages=external, so production
# node_modules are required at runtime.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile --prod

COPY --from=build /app/dist ./dist
COPY --from=build /app/drizzle ./drizzle

# Run as an unprivileged user: the app only serves static files, reads
# DATABASE_URL config and writes logs to stdout — nothing here needs root.
USER node

EXPOSE 3000
CMD ["node", "dist/index.js"]
