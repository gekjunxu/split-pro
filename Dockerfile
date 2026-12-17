ARG ALPINE_VERSION=3.24
ARG NODE_VERSION=22.23.5

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS base

ARG APP_VERSION
ARG GIT_SHA
ARG NEXT_PUBLIC_APP_BASE_PATH
ARG NEXTAUTH_URL

ENV SKIP_ENV_VALIDATION="true"
ENV DOCKER_OUTPUT=1
ENV NEXT_TELEMETRY_DISABLED=1
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

ENV NEXT_PUBLIC_APP_VERSION=${APP_VERSION}
ENV NEXT_PUBLIC_GIT_SHA=${GIT_SHA}
ENV NEXT_PUBLIC_APP_BASE_PATH=${NEXT_PUBLIC_APP_BASE_PATH}
# Needed at build time so next.config.js can inline it into the client bundle;
# next-auth's browser client reads process.env.NEXTAUTH_URL to derive its API
# basePath and otherwise falls back to root-relative /api/auth.
ENV NEXTAUTH_URL=${NEXTAUTH_URL}

RUN apk update && apk add --no-cache libc6-compat

WORKDIR /app
RUN npm i -g corepack@latest && corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma/ ./

RUN pnpm install --frozen-lockfile

COPY . .

# Without an APP_VERSION build arg (local builds), fall back to package.json.
RUN NEXT_PUBLIC_APP_VERSION="${NEXT_PUBLIC_APP_VERSION:-v$(node -p "require('./package.json').version")}" pnpm build

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS release
ARG NEXT_PUBLIC_APP_BASE_PATH

ENV NODE_ENV=production
ENV DOCKER_OUTPUT=1
ENV NEXT_PUBLIC_APP_BASE_PATH=${NEXT_PUBLIC_APP_BASE_PATH}

WORKDIR /app

RUN apk update \
    && apk add --no-cache libc6-compat \
    && rm -rf /var/cache/apk/*

COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public
COPY --from=base /app/prisma ./prisma
COPY --from=base /app/prisma.config.ts ./prisma.config.ts
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package.json ./package.json

# Prepare persistent receipt storage for non-root container users.
RUN mkdir -p /app/uploads && chown node:node /app/uploads

# set this so it throws error where starting server
ENV SKIP_ENV_VALIDATION="false"

COPY ./start.sh ./start.sh

CMD ["sh", "start.sh"]
