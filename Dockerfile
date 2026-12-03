# Build stage: compile the static site
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG PAGES_BASE=/
ENV PAGES_BASE=$PAGES_BASE
RUN npm run build

# Serve stage: static files only
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
