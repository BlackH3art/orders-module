FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# stage | production (Vite mode → .env.stage / .env.production)
ARG VITE_MODE=production
RUN npx tsc -b && npx vite build --mode ${VITE_MODE}

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
