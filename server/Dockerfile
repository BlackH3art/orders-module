# One image for all server apps; docker compose picks the app via `command`.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# `npm run build` runs `prisma generate` first (client + zod schemas).
# This stage keeps dev dependencies: compose's `migrate` service runs the Prisma CLI from it.
RUN npm run build

FROM build AS prod-deps
RUN npm prune --omit=dev

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
# Overridden per service: node dist/apps/<api|worker|notifications>/main
CMD ["node", "dist/apps/api/main"]
