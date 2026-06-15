# API Endpoints Documentation

**Base URL:** `http://localhost:3000/api` (local) — replace host with the deployed `api-gateway` URL in other environments.

All routes are versioned: the full path is `/api/v1/<resource>/...`.

## Authentication

Endpoints marked **🔒 Bearer** require an `Authorization: Bearer <accessToken>` header, where `<accessToken>` comes from `/auth/register` or `/auth/login`.

- Access tokens expire after **15 minutes** — use `POST /auth/refresh` with the `refreshToken` to get a new pair.
- Endpoints marked **🔒 Bearer (ADMIN)** additionally require the caller's JWT to include the `ADMIN` role; `(ADMIN, USER)` means either role is accepted (typically restricted to the caller's own resource).
- Endpoints with no lock are **public** — no token needed.

---

## Auth Endpoints (`/auth`)

| Method | Endpoint | Auth | Request Body |
|---|---|---|---|
| POST | `/auth/register` | Public | `{ "email": "user@example.com", "password": "Test1234", "firstName": "Jane", "lastName": "Doe" }` |
| POST | `/auth/login` | Public | `{ "email": "user@example.com", "password": "Test1234" }` |
| POST | `/auth/refresh` | Public (requires refresh token in body) | `{ "refreshToken": "<refreshToken>" }` |
| POST | `/auth/forgot-password` | Public | `{ "email": "user@example.com" }` |
| POST | `/auth/reset-password` | Public (requires reset token from email) | `{ "token": "<uuid-from-email>", "newPassword": "NewPass123" }` |
| POST | `/auth/verify-email` | Public (requires verification token from email) | `{ "token": "<verification-token>" }` |
| POST | `/auth/google` | Public | `{ "code": "<google-oauth-code>", "redirectUri": "<redirect-uri>" }` |
| POST | `/auth/logout` | 🔒 Bearer | `{ "userId": 1, "refreshToken": "<refreshToken>" }` |
| POST | `/auth/logout-all` | 🔒 Bearer | — |
| POST | `/auth/change-password` | 🔒 Bearer | `{ "userId": 1, "currentPassword": "OldPass123", "newPassword": "NewPass123" }` |
| GET | `/auth/sessions` | 🔒 Bearer | — |
| DELETE | `/auth/sessions/:tokenId` | 🔒 Bearer | — |

**Password rules** (register, reset, change): minimum 8 characters, at least one uppercase letter, one lowercase letter, and one digit.

**Response shape** for register/login/refresh:
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "email": "user@example.com", "fullName": "Jane Doe" },
    "accessToken": "<jwt>",
    "refreshToken": "<uuid>"
  }
}
```

---

## User Endpoints (`/users`)

| Method | Endpoint | Auth | Request Body |
|---|---|---|---|
| GET | `/users` | 🔒 Bearer (ADMIN) | — (supports query params for search/pagination) |
| GET | `/users/me` | 🔒 Bearer (ADMIN, USER) | — |
| GET | `/users/:userId` | 🔒 Bearer (ADMIN, USER) | — |
| PATCH | `/users/me` | 🔒 Bearer (ADMIN, USER) | `{ "firstName"?, "lastName"?, "email"?, "status"?, "emailVerified"? }` (all optional) |
| PATCH | `/users/:userId` | 🔒 Bearer (ADMIN) | same fields as above |

---

## Profile Endpoints (`/profiles`)

| Method | Endpoint | Auth | Request Body |
|---|---|---|---|
| GET | `/profiles/me` | 🔒 Bearer (ADMIN, USER) | — |
| GET | `/profiles/:userId` | 🔒 Bearer (ADMIN, USER) | — |
| PATCH | `/profiles/me` | 🔒 Bearer (ADMIN, USER) | `{ "bio"?, "location"?, "age"?, "gender"?, "photoUrl"?, "vitalStatus"? }` (all optional) |
| PATCH | `/profiles/:userId` | 🔒 Bearer (ADMIN) | same fields as above |

---

## Role Endpoints (`/roles`)

| Method | Endpoint | Auth | Request Body |
|---|---|---|---|
| GET | `/roles` | 🔒 Bearer | — (supports pagination query params) |
| GET | `/roles/user/:userId` | 🔒 Bearer | — |
| POST | `/roles/user/:userId` | 🔒 Bearer | `{ "roleName": "ADMIN" }` |
| DELETE | `/roles/user/:userId` | 🔒 Bearer | `{ "roleName": "ADMIN" }` |

Valid role names: `ADMIN`, `HOST`, `USER`.

---

## Health & Metrics

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/health` | Public | Deep health check — pings auth-service & user-service, plus memory/disk checks |
| GET | `/metrics` | Public | Placeholder for Prometheus metrics |

---

## Standard Error Response

All errors (from the global `HttpExceptionFilter`) follow this shape:

```json
{
  "success": false,
  "statusCode": 401,
  "error": "Invalid or expired token",
  "timestamp": "2026-06-15T05:00:00.000Z",
  "path": "/api/v1/users/me"
}
```

| Status | Meaning |
|---|---|
| 400 | Validation error (check request body against the DTO fields above) |
| 401 | Missing/invalid/expired access token — login again or use `/auth/refresh` |
| 403 | Authenticated, but missing the required role for this endpoint |
| 404 | Route or resource not found (often means wrong HTTP method — check the table above) |
| 503 | Gateway can't reach a downstream service or the database |

---

## Authentication Flow

1. `POST /auth/register` or `POST /auth/login` → receive `accessToken` (15 min) + `refreshToken` (7 days)
2. Send `Authorization: Bearer <accessToken>` on every 🔒 endpoint
3. When `/users/me` (or similar) returns `401`, call `POST /auth/refresh` with the `refreshToken` to get a new `accessToken`/`refreshToken` pair
4. `POST /auth/logout` (with the current `refreshToken`) revokes that session; `POST /auth/logout-all` revokes every session for the user
