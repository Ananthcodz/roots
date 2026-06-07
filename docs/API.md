# Roots — API Reference

All requests go through the **API Gateway** (`http://localhost:3000` locally).  
Base path: `/api/v1`  
Auth: `Authorization: Bearer <access_token>` on protected routes.

---

## Authentication (`/api/v1/auth`)

### Public endpoints (no token required)

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | `{ email, password, firstName, lastName }` | Create a new account. Returns tokens + user. Sends verification email. |
| `POST` | `/auth/login` | `{ email, password }` | Authenticate. Returns access/refresh tokens. |
| `POST` | `/auth/refresh` | `{ refreshToken }` | Rotate a refresh token. Returns new pair. Reuse of a revoked token invalidates the entire token family. |
| `POST` | `/auth/forgot-password` | `{ email }` | Send password reset email (always returns same message to prevent enumeration). |
| `POST` | `/auth/reset-password` | `{ token, newPassword }` | Complete reset using the UUID token from the email. Revokes all sessions. |
| `POST` | `/auth/verify-email` | `{ token }` | Mark email as verified using the token from the welcome email. |
| `POST` | `/auth/google` | `{ code, redirectUri }` | OAuth2 authorization-code login via Google. |

### Protected endpoints (`Authorization: Bearer <token>`)

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/auth/logout` | `{ userId, refreshToken }` | Revoke a single refresh token. |
| `POST` | `/auth/logout-all` | — | Revoke ALL refresh tokens for the current user. |
| `POST` | `/auth/change-password` | `{ userId, currentPassword, newPassword }` | Change password. Revokes all sessions. |
| `GET`  | `/auth/sessions` | — | List all active (non-revoked, non-expired) sessions. |
| `DELETE` | `/auth/sessions/:tokenId` | — | Revoke a specific session by refresh token ID. |

#### Token format
```json
{
  "user": { "id": 1, "email": "user@example.com", "fullName": "Jane Doe" },
  "accessToken": "eyJ...",
  "refreshToken": "550e8400-e29b..."
}
```
Access tokens expire in **15 minutes**. Refresh tokens expire in **7 days**.

#### Account lockout
5 consecutive failed login attempts lock the account for **15 minutes**.

---

## Users (`/api/v1/users`)

All routes require a valid JWT.

| Method | Path | Roles | Body / Query | Description |
|--------|------|-------|--------------|-------------|
| `GET` | `/users` | `ADMIN` | `?search=&sortBy=createdAt&order=desc&page=1&limit=20` | Paginated list of all users (excludes soft-deleted). |
| `GET` | `/users/me` | `ADMIN`, `USER` | — | Get own profile details. |
| `GET` | `/users/:userId` | `ADMIN` (any user), `USER` (own only) | — | Get user details by ID. |
| `PATCH` | `/users/me` | `ADMIN`, `USER` | `{ firstName?, lastName?, email? }` | Update own details. |
| `PATCH` | `/users/:userId` | `ADMIN` | `{ firstName?, lastName?, email?, status?, emailVerified? }` | Admin update any user. `status` and `emailVerified` are admin-only fields. |

#### User response shape
```json
{
  "id": 1,
  "firstName": "Jane",
  "lastName": "Doe",
  "fullName": "Jane Doe",
  "email": "jane@example.com",
  "status": "ACTIVE",
  "emailVerified": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### User status values
- `ACTIVE` — normal account
- `SUSPENDED` — admin-suspended, cannot login
- `DELETED` — soft-deleted, excluded from all queries

---

## Profiles (`/api/v1/profiles`)

All routes require a valid JWT.

| Method | Path | Roles | Body | Description |
|--------|------|-------|------|-------------|
| `GET` | `/profiles/me` | `ADMIN`, `USER` | — | Get own profile. |
| `GET` | `/profiles/:userId` | `ADMIN`, `USER` | — | Get profile for any user. |
| `PATCH` | `/profiles/me` | `ADMIN`, `USER` | `{ bio?, location?, age?, gender?, photoUrl?, vitalStatus? }` | Update own profile. |
| `PATCH` | `/profiles/:userId` | `ADMIN` | Same fields as above | Admin update any user's profile. |

#### Profile response shape
```json
{
  "id": 1,
  "bio": "Event enthusiast",
  "location": "San Francisco, CA",
  "age": 28,
  "gender": "FEMALE",
  "photoUrl": "https://cdn.example.com/photos/1.jpg",
  "vitalStatus": "available",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### Gender values: `MALE`, `FEMALE`, `OTHERS`

---

## Roles (`/api/v1/roles`)

All routes require a valid JWT.

| Method | Path | Roles | Body | Description |
|--------|------|-------|------|-------------|
| `GET` | `/roles` | Any | `?page=1&limit=20` | List all available roles with pagination. |
| `GET` | `/roles/user/:userId` | Any | — | Get roles assigned to a specific user. |
| `POST` | `/roles/user/:userId` | `ADMIN` | `{ roleName: "USER" }` | Assign a role to a user. Triggers session invalidation via RabbitMQ. |
| `DELETE` | `/roles/user/:userId` | `ADMIN` | `{ roleName: "USER" }` | Remove a role from a user. Triggers session invalidation via RabbitMQ. |

#### Available roles
- `ADMIN` — Full platform access
- `HOST` — Can create and manage events
- `USER` — Standard registered user

---

## Health (`/api/v1/health`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | Public | Deep health check: downstream service pings + memory + disk. |

#### Health response shape
```json
{
  "status": "ok",
  "info": {
    "auth-service": { "status": "up" },
    "user-service": { "status": "up" },
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" },
    "disk": { "status": "up" }
  }
}
```

---

## Response envelope

All successful responses (except auth token responses) are wrapped:

```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/v1/users/me"
}
```

Paginated responses include `meta`:
```json
{
  "success": true,
  "data": [ ... ],
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 },
  "timestamp": "...",
  "path": "..."
}
```

Error responses:
```json
{
  "success": false,
  "statusCode": 401,
  "error": "Invalid or expired token",
  "timestamp": "...",
  "path": "..."
}
```

---

## Rate limits (applied at API Gateway)

| Tier | TTL | Limit | Applied to |
|------|-----|-------|------------|
| `global` | 60s | 120 req | All routes |
| `auth` | 15 min | 10 req | `login`, `register`, `forgot-password`, `reset-password` |
| `short` | 60s | 20 req | `refresh` |

---

## Swagger UI

Available at `/api/docs` in development mode only.

- Auth service: `http://localhost:3002/api/docs`
- User service: `http://localhost:3001/api/docs`
- API Gateway: `http://localhost:3000/api/docs`
