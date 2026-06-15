# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Roots is an Nx monorepo (pnpm workspaces) containing three NestJS services and shared libraries:

- **`apps/api-gateway`** (port 3000) — the only publicly-facing service. Authenticates requests (JWT) and proxies them to `auth-service`/`user-service`.
- **`apps/auth-service`** (port 3002) — registration, login/logout, token issuance & refresh rotation, password reset, email verification, Google OAuth.
- **`apps/user-service`** (port 3001) — user profiles and role/permission management.
- **`libs/shared-types`** — shared DTOs, decorators (`@CurrentUser`, `@Roles`), guards, the global `HttpExceptionFilter`, and `TransformInterceptor` used by all services.
- **`libs/shared-utils`** — shared utility package.

Each service has its own Postgres schema (`roots_auth`, `roots_users`) and its own TypeORM migrations — there is no shared database access between services.

## Commands

### First-time setup
```bash
make setup       # copies .env, starts infra, runs migrations, seeds roles
```

### Infrastructure (Postgres + RabbitMQ via docker-compose.dev.yml)
```bash
pnpm infra        # or: make infra
pnpm infra:down   # stop, keep volumes
pnpm infra:clean  # stop and wipe volumes (full reset)
```

### Running services locally
```bash
pnpm dev          # all 3 services in parallel via nx serve
pnpm dev:gateway  # api-gateway only (nx serve)
pnpm dev:auth     # auth-service only
pnpm dev:user     # user-service only

# Alternative that bypasses `nx serve` (build then run dist/ directly —
# use this if `nx serve` hangs/produces no output in your environment)
pnpm run:api-gateway
pnpm run:auth-service
pnpm run:user-service
```

### Build
```bash
pnpm build:<service>          # development config
pnpm build:<service>:prod      # production config
# or for all:
pnpm nx run-many -t build --configuration=production --parallel=3
```

### Lint & Test
```bash
pnpm nx run-many -t lint test build   # all projects
pnpm nx lint <project>
pnpm nx test <project>
pnpm nx test <project> --testFile=<path>   # single test file
pnpm nx test <project> -t "<test name pattern>"  # single test by name
pnpm nx affected -t lint,test,build --base=<sha> --head=<sha>  # CI-style, affected only
```

### Database migrations
Each service has its own migration set, run against its own `*_DB_*` env vars:
```bash
pnpm migration:generate:auth-service   # or :user-service
pnpm migration:run:auth-service
pnpm migration:revert:auth-service
```
`make migrate` runs both services' migrations. `make seed` inserts the base roles (`ADMIN`, `HOST`, `USER`) into `roots_users.roles`.

### Running on Railway
Migrations against a deployed Railway Postgres must be run from inside Railway's network (the DB host is `*.railway.internal`, unreachable from a local machine) — use the Railway dashboard's web Shell for the service, or `railway run` from within that network. See `docs/RAILWAY_DEPLOYMENT.md` and `docs/API_TESTING_GUIDE.md`.

## Architecture Notes

### Request flow
All client traffic hits `api-gateway` at `/api/v1/...` (global prefix `api` + URI versioning). The gateway's `ProxyService` (`apps/api-gateway/src/app/proxy/proxy.service.ts`) forwards requests to auth-service/user-service over HTTP, using `AUTH_SERVICE_URL`/`USER_SERVICE_URL`. It forwards the `Authorization` header and injects trust headers (`x-user-id`, `x-user-email`, `x-user-roles`, `x-internal-secret`) derived from the validated JWT so downstream services don't need to re-verify tokens themselves.

The gateway wraps each downstream call in a per-service `CircuitBreaker` (`apps/api-gateway/src/app/circuit-breaker/circuit-breaker.ts`, CLOSED/OPEN/HALF_OPEN) with retry + exponential backoff for retryable (5xx) failures only.

### Auth model
- Auth-service issues JWT access tokens (15 min expiry, `@nestjs/jwt`) and refresh tokens with rotation + family IDs (reuse detection invalidates the whole family).
- Passwords hashed with argon2 — note `argon2.verify(hash, plaintext)` (hash first).
- Each service has its own `JwtGuard`/`JwtAuthGuard` (Passport JWT strategy) + `RolesGuard` + `@Roles()` decorator (from `@org/shared-types`) for RBAC. `@CurrentUser()` extracts the authenticated user from the request.
- `@Public()` decorator marks routes that skip the JWT guard (e.g. health, register, login).

### Inter-service communication (RabbitMQ)
- **RPC**: auth-service calls `get_user_roles` on user-service (`ClientProxy.send`, `@MessagePattern` in `apps/user-service/.../roles.controller.ts`) when issuing tokens. On failure/timeout it falls back to `['USER']` — see `getUserRoles` in `apps/auth-service/src/app/app.service.ts`.
- **Events**: user-service emits `user_roles_changed`; auth-service consumes it via `@EventPattern`.
- Requires `amqp-connection-manager` as a real dependency of `@nestjs/microservices`'s `ClientRMQ` (not just `amqplib`) — keep `pnpm-lock.yaml` in sync whenever deps change (`pnpm install` without `--frozen-lockfile`, then commit the lockfile).

### Cross-cutting concerns (shared via `libs/shared-types`)
- `HttpExceptionFilter` — global filter producing `{ success, statusCode, error, timestamp, path }`. It extracts messages from `HttpException` responses, including the `{status, info, error, details}` shape thrown by `@nestjs/terminus` health checks.
- `TransformInterceptor` — wraps successful responses in a consistent envelope.
- Each `main.ts` uses `bufferLogs: false` (not the default `true`) so startup/TypeORM errors print immediately instead of being silently buffered if `NestFactory.create()` hangs.

### Health checks
- auth-service / user-service expose a shallow `/api/v1/health` (DB connectivity via `dataSource.isInitialized`).
- api-gateway exposes a deep `/api/v1/health` (`@nestjs/terminus`) that pings both downstream services plus memory/disk checks. Disk threshold is intentionally relaxed (95%) since containers commonly report high baseline disk usage.

### Config
Each service uses `@nestjs/config` with namespaced factories (e.g. `apps/api-gateway/src/app/config/gateway.config.ts`, `jwt.config.ts`), reading env vars directly with sensible localhost defaults. Key env var groups (see `.env.example`):
- `GATEWAY_PORT` / `AUTH_PORT` / `USER_PORT`
- `AUTH_DB_*` (auth-service) vs `DB_*` (user-service) — **different prefixes per service**
- `JWT_SECRET` and `INTERNAL_SECRET` must be identical across all three services
- `AUTH_SERVICE_URL`, `USER_SERVICE_URL` — gateway → downstream service URLs (local: `http://localhost:300x`; Railway: private `*.railway.internal:PORT`, not the public domain)
- `RABBITMQ_URL`, `CORS_ORIGIN`, SMTP_*, GOOGLE_CLIENT_*

## Nx specifics
- `api-gateway` and `auth-service`/`user-service` all build via `@nx/webpack:webpack` (target `build`) and serve via `@nx/js:node` (target `serve`), with `inspect: false` set explicitly (Nx 22's `@nx/js:node` defaults `inspect: true` regardless of build config, causing duplicate debugger-listening output).
- Test/lint/build targets are inferred via the `@nx/jest`, `@nx/eslint`, and `@nx/js/typescript` Nx plugins configured in `nx.json` — no per-project target boilerplate needed beyond `serve`/`build`.
