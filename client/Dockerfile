FROM node:24-alpine AS build
# Mirrors the repo layout: Orval reads ../server/openapi.json
WORKDIR /app/client
COPY package.json package-lock.json ./
# Scripts skipped: postinstall (API hooks) needs the sources, so it runs below
RUN npm ci --ignore-scripts
COPY --from=server openapi.json ../server/openapi.json
COPY . .
RUN npm run api:generate
# stage | prod (Vite mode → .env.stage / .env.prod)
ARG VITE_MODE=prod
RUN npx tsc -b && npx vite build --mode ${VITE_MODE}

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
