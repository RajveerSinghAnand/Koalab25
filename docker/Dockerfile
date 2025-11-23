# ====== Base image ======
FROM node:25-alpine AS base
WORKDIR /app
RUN apk add --no-cache bash postgresql-client dos2unix

COPY package*.json ./

# ====== Development image ======
FROM base AS dev
ENV NODE_ENV=development
RUN npm install
COPY . .
RUN dos2unix docker/entrypoint-dev.sh
ENTRYPOINT ["bash", "docker/entrypoint-dev.sh"]

# ====== Production build ======
FROM base AS build
ENV NODE_ENV=production
RUN npm install --production
COPY . .

# ====== Production runtime ======
FROM node:25-alpine AS prod
WORKDIR /app
COPY --from=build /app /app
RUN apk add --no-cache bash postgresql-client
RUN dos2unix docker/entrypoint-prod.sh
ENTRYPOINT ["bash", "docker/entrypoint-prod.sh"]

EXPOSE 3000
CMD ["node", "dist/index.js"]
