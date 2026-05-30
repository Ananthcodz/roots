FROM node:20-alpine AS deps
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/auth-service/package.json apps/auth-service/ 2>/dev/null || true
COPY libs/shared-types/package.json libs/shared-types/ 2>/dev/null || true
COPY libs/shared-utils/package.json libs/shared-utils/ 2>/dev/null || true
RUN pnpm install --frozen-lockfile

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm install -g pnpm
RUN pnpm nx build auth-service --configuration=production

FROM node:20-alpine AS prod-deps
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist/apps/auth-service ./dist
EXPOSE 3002
CMD ["node", "dist/main.js"]
