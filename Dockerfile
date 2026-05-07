FROM node:22-slim AS build

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json ./
COPY artifacts ./artifacts
COPY lib ./lib
COPY scripts ./scripts
COPY supabase ./supabase

RUN pnpm install --frozen-lockfile
RUN pnpm run typecheck:libs
RUN pnpm --filter @workspace/api-server build
RUN pnpm --filter @workspace/restaurant build

FROM node:22-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV STATIC_DIR=/app/artifacts/restaurant/dist/public

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=build /app/artifacts/restaurant/dist/public ./artifacts/restaurant/dist/public

CMD ["node", "--enable-source-maps", "artifacts/api-server/dist/index.mjs"]
