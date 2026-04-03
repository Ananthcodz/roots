# Roots Monorepo

Enterprise-style Nx monorepo for the **Roots** platform, organized around multiple backend services and shared libraries.

## Table of Contents

- [1. Executive Summary](#1-executive-summary)
- [2. Architecture Overview](#2-architecture-overview)
- [3. Technology Stack](#3-technology-stack)
- [4. Repository Structure](#4-repository-structure)
- [5. Services and Libraries](#5-services-and-libraries)
- [6. API Surface](#6-api-surface)
- [7. Local Development Guide](#7-local-development-guide)
- [8. Build, Test, Lint, and Quality Gates](#8-build-test-lint-and-quality-gates)
- [9. Configuration and Environment Variables](#9-configuration-and-environment-variables)
- [10. Database and Persistence Layer](#10-database-and-persistence-layer)
- [11. Authentication and Authorization Model](#11-authentication-and-authorization-model)
- [12. Deployment Workflow (Dev)](#12-deployment-workflow-dev)
- [13. CI Workflow](#13-ci-workflow)
- [14. Operational Notes](#14-operational-notes)
- [15. Troubleshooting](#15-troubleshooting)
- [16. Roadmap Recommendations](#16-roadmap-recommendations)

---

## 1. Executive Summary

Roots is an Nx-managed monorepo containing:

- `user-service` (primary production-focused NestJS service)
- `auth-service` (NestJS auth API scaffold with DTOs/entities/guards wired)
- `gateway` (NestJS gateway scaffold)
- `api` (Express product API sample)
- Shared libraries for DTOs, models, and utilities

The repository includes CI and a **dev deployment pipeline to Render**, making it suitable for iterative enterprise delivery with branch-based deployment controls.

---

## 2. Architecture Overview

### Monorepo characteristics

- **Tooling:** Nx workspace with TypeScript projects and centralized task orchestration.
- **Service style:** Backend services are primarily NestJS (except sample Express API app).
- **Shared contracts:** DTOs/response types are centralized in shared libraries to reduce duplication and contract drift.

### Current service orientation

- **Actively configured for deployment:** `apps/user-service`
- **In scaffold/expansion state:** `apps/auth-service`, `apps/gateway`
- **Reference/sample API:** `apps/api`

---

## 3. Technology Stack

- **Runtime:** Node.js 20 (CI/deploy workflows)
- **Package manager:** pnpm (workspace)
- **Monorepo orchestration:** Nx
- **Backend framework:** NestJS (user/auth/gateway)
- **Database ORM:** TypeORM
- **Database:** PostgreSQL (Render managed Postgres in dev)
- **Auth:** JWT with Passport strategy/guard pattern
- **Testing:** Jest and Vitest (workspace-level mixed setup)
- **Linting/formatting:** ESLint + Prettier
- **Deployment target:** Render
- **Automation:** GitHub Actions

---

## 4. Repository Structure

```text
.
├── apps/
│   ├── api/
│   │   └── src/main.ts
│   ├── auth-service/
│   │   └── src/
│   │       ├── main.ts
│   │       └── app/
│   ├── gateway/
│   │   └── src/
│   │       ├── main.ts
│   │       └── app/
│   └── user-service/
│       ├── project.json
│       └── src/
│           ├── main.ts
│           ├── app/
│           │   ├── app.module.ts
│           │   └── modules/
│           │       ├── users/
│           │       └── profiles/
│           ├── dto/
│           ├── entities/
│           ├── guards/
│           └── strategies/
├── libs/
│   ├── shared/
│   │   ├── models/
│   │   └── test-utils/
│   ├── shared-types/
│   │   └── src/lib/user/
│   └── shared-utils/
├── .github/workflows/
│   ├── ci.yml
│   └── deploy-dev.yml
├── ENDPOINTS.md
├── render.yaml
├── nx.json
├── package.json
├── tsconfig.base.json
└── pnpm-workspace.yaml
```

---

## 5. Services and Libraries

### apps/user-service

Primary service with:

- Global `/api` prefix
- CORS and global validation pipe
- TypeORM PostgreSQL configuration via `ConfigService`
- Feature modules:
  - `users` (read/update user details)
  - `profiles` (read/update profile details)
- JWT guard + strategy integration

### apps/auth-service

Auth-oriented Nest app scaffold with endpoints for:

- register, login, logout
- refresh token
- Google login flow
- forgot/reset/change password

> Note: The controller contracts exist and route handlers call `AuthService`; ensure service methods and persistence integrations are production-complete before release.

### apps/gateway

Gateway scaffold following standard Nest app bootstrap pattern.

### apps/api

Standalone Express API sample exposing product endpoints and typed responses from shared model libs.

### Shared libraries

- `libs/shared-types`: API response DTO contracts (notably user/profile response shapes)
- `libs/shared-utils`: common utility package placeholder
- `libs/shared/models`: shared domain models used by sample API
- `libs/shared/test-utils`: reusable testing helper package

---

## 6. API Surface

Detailed endpoint catalog is maintained in:

- `ENDPOINTS.md`

Coverage includes:

- Authentication endpoints
- User profile endpoints
- Family member and relationship endpoints
- Invitation flows

Use that document as the functional API contract baseline while this README remains architecture/operations focused.

---

## 7. Local Development Guide

### Prerequisites

- Node.js 20+
- pnpm 8+
- PostgreSQL (for user-service local runtime)

### Setup

```bash
pnpm install
cp .env.example .env
```

### Start services

```bash
# User service (primary)
pnpm nx serve user-service

# Optional: Auth service scaffold
pnpm nx serve auth-service

# Optional: Gateway scaffold
pnpm nx serve gateway

# Optional: Express sample API
pnpm nx serve api
```

### Build service artifacts

```bash
pnpm build:user-service
pnpm start:user-service
```

---

## 8. Build, Test, Lint, and Quality Gates

### Project-focused commands (user-service)

```bash
pnpm lint:user-service
pnpm test:user-service
pnpm test:user-service:watch
pnpm test:user-service:cov
pnpm build:user-service
```

### Nx workspace-style commands

```bash
pnpm nx run-many -t lint test build
pnpm nx graph
```

> Note: Keep command style consistent per pipeline (some workflows use pnpm+nx, others use npm+npx).

---

## 9. Configuration and Environment Variables

Base template is provided in `.env.example`.

Important groups:

- App runtime: `NODE_ENV`, `PORT`, `LOG_LEVEL`
- CORS: `CORS_ORIGIN`
- Database:
  - URL style: `DATABASE_URL`
  - discrete fields: `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`

### `user-service` consumption note

`AppModule` currently reads `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_NAME` keys. Ensure your runtime environment exposes matching keys, or align naming conventions across `.env`, Render, and module configuration.

---

## 10. Database and Persistence Layer

`user-service` uses TypeORM with PostgreSQL and entity registration for:

- `User`
- `Profile`

Key operational settings:

- `synchronize: false`
- `migrationsRun: true`
- migration path target: `dist/migrations/*.js`

Migrations helper scripts are available via package scripts:

```bash
pnpm migration:generate:user-service
pnpm migration:run:user-service
pnpm migration:revert:user-service
```

---

## 11. Authentication and Authorization Model

- JWT-based auth with Passport strategy pattern
- Route protection in `user-service` via `JwtGuard`
- Auth endpoints exposed by `auth-service` controller
- Shared DTO contracts for user/profile responses via `@org/shared-types`

Recommended enterprise hardening:

- token rotation policy documentation
- refresh-token storage/invalidation strategy documentation
- centralized auth/audit event logging

---

## 12. Deployment Workflow (Dev)

The repository includes a **development deployment workflow** that targets Render.

### Trigger conditions

`deploy-dev.yml` runs on:

- push to `dev` branch
- manual trigger (`workflow_dispatch`)

With path ignores:

- Markdown docs
- `docs/**`
- `.vscode/**`

### Job 1: `test` (quality gate)

Runs:

1. checkout
2. setup pnpm and Node 20
3. install dependencies (`pnpm install --frozen-lockfile`)
4. lint `user-service`
5. test `user-service` with coverage
6. build `user-service` (development config)
7. upload coverage artifact

### Job 2: `deploy` (Render)

Runs after successful `test` job and only when ref is `refs/heads/dev`.

Steps:

1. checkout
2. call Render API `POST /v1/services/{id}/deploys`
3. capture deployment ID from response
4. poll service status until success or timeout

### Required GitHub Secrets

- `RENDER_API_KEY`
- `RENDER_USER_sERVICE_DEV_ID` *(as currently referenced in workflow env)*
- `RENDER_USER_SERVICE_DEV_ID` *(as currently referenced in wait step)*

> Important: there are currently inconsistencies in secret naming and shell condition syntax in `deploy-dev.yml`. Normalize keys and shell expressions to avoid deployment failures.

### Render blueprint

`render.yaml` provisions:

- `user-service-db-dev` (Postgres)
- `user-service-dev` (Node web service)

With:

- build command: `pnpm install --frozen-lockfile && pnpm build:user-service`
- start command: `pnpm start:user-service`
- health check path: `/api/health`

---

## 13. CI Workflow

`ci.yml` executes on:

- push to `main`
- pull requests

Core steps:

1. checkout with full history
2. setup Node 20
3. install dependencies via `npm ci`
4. install Playwright shell browser
5. run Nx targets: `lint test build typecheck e2e`
6. run `nx fix-ci` always

This workflow validates overall workspace quality and preserves high confidence for merges.

---

## 14. Operational Notes

- Health endpoint expected at `/api/health` for Render checks.
- `user-service` logs startup metadata for URL/environment/health check.
- CORS defaults to wildcard if not configured.

For production readiness, consider:

- strict CORS allow-lists per environment
- structured logging format (JSON)
- centralized log aggregation and alerting

---

## 15. Troubleshooting

### Common startup issues

1. **DB connection failure**
   - verify env key name alignment (`DB_*` vs `DATABASE_*`)
   - verify database host/credentials and network reachability

2. **JWT errors**
   - ensure `JWT_SECRET` exists for user-service

3. **Nx project resolution warnings**
   - validate tsconfig paths and workspace config consistency

4. **Render deployment not triggering**
   - validate secret names and ID values in GitHub Actions
   - inspect shell condition syntax in deployment script

---

## 16. Roadmap Recommendations

To achieve enterprise-grade maturity, prioritize:

- environment key standardization across services/workflows
- OpenAPI/Swagger generation for each service
- migration discipline and rollback runbooks
- service-level ownership and on-call docs
- SLOs, dashboards, and alert thresholds
- security baseline (dependency scan, secrets scan, SAST)
- release versioning/changelog automation

---

## Appendix: Useful References

- Endpoint details: `ENDPOINTS.md`
- Dev deployment workflow: `.github/workflows/deploy-dev.yml`
- CI workflow: `.github/workflows/ci.yml`
- Render service spec: `render.yaml`
- Nx workspace config: `nx.json`
- User service project config: `apps/user-service/project.json`
