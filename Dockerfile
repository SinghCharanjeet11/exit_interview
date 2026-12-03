# Exit Interview web app. The engine shells out to git, so the image needs git as well as Node.
# Debian 13 (trixie) for a current git, since the server runs git on repositories from anyone;
# upgrade picks up security fixes released after the base image was published.
FROM node:22-trixie-slim

RUN apt-get update \
  && apt-get upgrade -y --no-install-recommends \
  && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Install workspace dependencies first so they cache between builds.
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
COPY packages/mcp/package.json packages/mcp/
RUN npm ci

COPY . .
# The public address, for social preview images. Pages are prerendered, so it is needed at build time.
ARG SITE_URL
RUN npm run build -w apps/web

ENV NODE_ENV=production \
    PORT=3000 \
    EXIT_INTERVIEW_CACHE_DIR=/app/.cache
# Run as the unprivileged node user. It may write only the clone cache and Next's own cache.
RUN mkdir -p /app/.cache /app/apps/web/.next/cache \
  && chown -R node:node /app/.cache /app/apps/web/.next/cache
USER node
EXPOSE 3000
# next start reads PORT, which hosts such as Render, Railway and Fly set for you.
CMD ["npm", "start", "-w", "apps/web"]
