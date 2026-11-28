# The API. Build context is the repository root: the app needs packages/shared.
#   docker build -f apps/api/Dockerfile .
FROM node:24-slim

# Prisma's migration engine needs OpenSSL and CA certificates.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Manifests first, so the dependency layer is rebuilt only when they change.
# Every workspace's package.json is needed for the lockfile to be accepted.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace api --workspace @mezbon/shared

COPY packages/shared packages/shared
COPY apps/api apps/api

# `prisma generate` only reads the schema, but its config file wants the variable to exist.
RUN npm run build -w @mezbon/shared \
  && DATABASE_URL="postgresql://build:build@localhost:5432/build" npm run build -w api

ENV NODE_ENV=production
WORKDIR /app/apps/api

# Bring the database up to date, optionally load the demo data, then serve.
# SEED_DEMO needs SEED_PASSWORD (see prisma/seed.ts); leave both unset for a real launch.
CMD ["sh", "-c", "npx prisma migrate deploy && if [ -n \"$SEED_DEMO\" ]; then npx prisma db seed; fi && node dist/main"]
