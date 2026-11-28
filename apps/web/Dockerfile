# The web app. Build context is the repository root: the app needs packages/shared.
#   docker build -f apps/web/Dockerfile --build-arg API_URL=http://api:4000 --build-arg NEXT_PUBLIC_API_URL=https://api.example.com .
FROM node:24-slim

WORKDIR /app

# Manifests first, so the dependency layer is rebuilt only when they change.
# Every workspace's package.json is needed for the lockfile to be accepted.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace web --workspace @mezbon/shared

COPY packages/shared packages/shared
COPY apps/web apps/web

# Both addresses are fixed at build time:
#   API_URL              where the server forwards /api and /uploads (may be a private address)
#   NEXT_PUBLIC_API_URL  where the browser opens the WebSocket (must be public)
ARG API_URL
ARG NEXT_PUBLIC_API_URL
ENV API_URL=$API_URL NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build -w @mezbon/shared && npm run build -w web

ENV NODE_ENV=production
WORKDIR /app/apps/web

CMD ["sh", "-c", "npx next start -p ${PORT:-3000}"]
