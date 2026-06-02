# Railway Deployment Guide — Roots

This guide walks through deploying the three Roots services (auth-service, user-service, api-gateway) on Railway.

---

## Prerequisites

- Railway account: https://railway.app
- Railway CLI (optional but helpful): `npm install -g @railway/cli`
- A CloudAMQP account (free tier works): https://www.cloudamqp.com

---

## Architecture on Railway

```
Internet
    │
    ▼
api-gateway   (Railway service)  ──► auth-service  (Railway service)
                                  └──► user-service  (Railway service)
                                            │
                                    Postgres (Railway plugin)
                                    RabbitMQ (CloudAMQP)
```

Both auth-service and user-service share a **single** Railway Postgres database but use separate schemas (`roots_auth` and `roots_users`).

---

## Step 1 — Create a Railway Project

1. Go to https://railway.app → **New Project**
2. Choose **Empty Project**
3. Name it `roots`

---

## Step 2 — Add PostgreSQL

1. In your Railway project, click **New** → **Database** → **PostgreSQL**
2. Wait for provisioning
3. Click the Postgres service → **Connect** tab → note the **Private URL** (looks like `postgres://postgres:password@postgres.railway.internal:5432/railway`)
   - `DB_HOST` = the hostname (e.g. `postgres.railway.internal`)
   - `DB_PORT` = `5432`
   - `DB_USERNAME` = `postgres`
   - `DB_PASSWORD` = the password shown
   - `DB_NAME` = `railway`
4. Both auth-service and user-service use the same Postgres instance (different schemas). Set identical DB vars on both services.

---

## Step 3 — Set Up RabbitMQ via CloudAMQP

1. Go to https://www.cloudamqp.com → Create a free instance (Little Lemur plan)
2. After creation, copy the **AMQP URL** from the dashboard (looks like `amqps://user:password@hare.rmq.cloudamqp.com/vhost`)
3. This becomes `RABBITMQ_URL` for all services

---

## Step 4 — Deploy auth-service

1. In Railway project, click **New** → **GitHub Repo**
2. Select your `roots` repo
3. Set **Root Directory**: `apps/auth-service` (or leave blank if using Nixpacks)
4. Under **Settings** → **Build Command**: 
   ```
   pnpm build:auth-service:prod
   ```
5. **Start Command**:
   ```
   pnpm start:auth-service
   ```
6. Go to **Variables** tab and add these environment variables:

   | Variable | Value |
   |----------|-------|
   | `NODE_ENV` | `production` |
   | `AUTH_PORT` | `3002` |
   | `PORT` | `3002` |
   | `JWT_SECRET` | Generate: `openssl rand -hex 32` |
   | `INTERNAL_SECRET` | Generate: `openssl rand -hex 16` |
   | `AUTH_DB_HOST` | Postgres private host from Step 2 |
   | `AUTH_DB_PORT` | `5432` |
   | `AUTH_DB_USERNAME` | `postgres` |
   | `AUTH_DB_PASSWORD` | Postgres password from Step 2 |
   | `AUTH_DB_NAME` | `railway` |
   | `RABBITMQ_URL` | CloudAMQP URL from Step 3 |
   | `SMTP_HOST` | Your SMTP provider (e.g. `smtp.sendgrid.net`) |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | SMTP username |
   | `SMTP_PASS` | SMTP password |
   | `SMTP_FROM` | `noreply@yourdomain.com` |
   | `APP_URL` | Your frontend URL (e.g. `https://roots-app.vercel.app`) |
   | `CORS_ORIGIN` | Same as `APP_URL` |
   | `GOOGLE_CLIENT_ID` | (optional) |
   | `GOOGLE_CLIENT_SECRET` | (optional) |

7. Click **Deploy**

---

## Step 5 — Deploy user-service

Same process as Step 4, but with these values:

- **Build Command**: `pnpm build:user-service:prod`
- **Start Command**: `pnpm start:user-service`

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `USER_PORT` | `3001` |
| `PORT` | `3001` |
| `JWT_SECRET` | **Same value** as auth-service |
| `INTERNAL_SECRET` | **Same value** as auth-service |
| `DB_HOST` | Postgres private host from Step 2 |
| `DB_PORT` | `5432` |
| `DB_USERNAME` | `postgres` |
| `DB_PASSWORD` | Postgres password from Step 2 |
| `DB_NAME` | `railway` |
| `RABBITMQ_URL` | Same CloudAMQP URL |
| `CORS_ORIGIN` | Your frontend URL |

---

## Step 6 — Deploy api-gateway

- **Build Command**: `pnpm build:api-gateway:prod`
- **Start Command**: `pnpm start:api-gateway`

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `GATEWAY_PORT` | `3000` |
| `PORT` | `3000` |
| `JWT_SECRET` | **Same value** as other services |
| `INTERNAL_SECRET` | **Same value** as other services |
| `AUTH_SERVICE_URL` | Railway internal URL of auth-service (e.g. `http://auth-service.railway.internal:3002`) |
| `USER_SERVICE_URL` | Railway internal URL of user-service (e.g. `http://user-service.railway.internal:3001`) |
| `CORS_ORIGIN` | Your frontend URL |

> **Note on internal URLs**: Railway services on the same project can communicate using their private railway.internal hostnames. Go to each service → **Settings** → **Networking** → copy the **Private Domain**.

---

## Step 7 — Run Database Migrations

Migrations must be run **once** before the services can accept traffic.

### Option A — Railway CLI (recommended)

```bash
# Login
railway login

# Link to your project
railway link

# Run auth-service migration
railway run --service auth-service pnpm migration:run:auth-service

# Run user-service migration
railway run --service user-service pnpm migration:run:user-service
```

### Option B — Railway shell

In Railway dashboard → **auth-service** → **Settings** → **Shell**:
```bash
pnpm migration:run:auth-service
```

The auth-service migration creates all schemas and seeds the 3 base roles (ADMIN, HOST, USER). The user-service migration creates the same `roots_users` tables idempotently (`IF NOT EXISTS`), so order doesn't matter.

---

## Step 8 — Expose the API Gateway

1. Click **api-gateway** service → **Settings** → **Networking** → **Generate Domain**
2. You'll get a public URL like `https://api-gateway-production.up.railway.app`
3. Update `AUTH_SERVICE_URL` and `USER_SERVICE_URL` in gateway vars to use the private Railway URLs (not the public ones — internal routing is faster and free)
4. Point your frontend to the gateway's public URL

---

## Step 9 — Verify Deployment

```bash
# Health check
curl https://api-gateway-production.up.railway.app/api/v1/health

# Register a user
curl -X POST https://api-gateway-production.up.railway.app/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234","firstName":"Test","lastName":"User"}'
```

---

## Environment Variable Checklist

Before going live, verify:
- [ ] `JWT_SECRET` is identical across all 3 services and is at least 32 characters
- [ ] `INTERNAL_SECRET` is identical across all 3 services
- [ ] `CORS_ORIGIN` matches your actual frontend URL (no trailing slash)
- [ ] `APP_URL` matches your frontend URL (used in email links)
- [ ] `RABBITMQ_URL` is set on auth-service AND user-service
- [ ] Auth-service DB vars start with `AUTH_DB_*`
- [ ] User-service DB vars start with `DB_*`
- [ ] Migrations have been run at least once

---

## Scaling

Railway auto-scales replicas. For the RabbitMQ queues to work correctly with multiple replicas of the same service, the queues are declared as `durable: true` which means messages survive restarts and are distributed across replicas automatically.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| 500 errors on auth routes | Check `AUTH_DB_*` vars and run `migration:run:auth-service` |
| JWT invalid on user-service | Verify `JWT_SECRET` is identical on all services |
| RabbitMQ connection refused | Verify `RABBITMQ_URL` is correct and CloudAMQP instance is active |
| CORS error from frontend | Check `CORS_ORIGIN` matches your frontend domain exactly |
| Roles always return `['USER']` | Check RabbitMQ is running and `user_service_queue` is receiving messages |
