# Roots API — Quick Testing Guide (Postman)

Base URL for all requests:
```
https://api-gateway-production-92ef.up.railway.app
```

---

## What is a "Bearer Token"?

When you **login** or **register**, the API gives you back an `accessToken` (a long string of letters/numbers). This token proves "I am this user" to the server.

For any endpoint that needs you to be logged in, add this header to your request:

```
Key:    Authorization
Value:  Bearer <paste your accessToken here>
```

Example:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

In Postman, you can also go to the **Authorization** tab → type **Bearer Token** → paste the token (no need to type "Bearer" yourself, Postman adds it).

⚠️ The access token **expires after 15 minutes**. After that, `/users/me` (and similar) will return `401 Unauthorized`. Use the **refresh** endpoint to get a new one without logging in again.

---

## 1. Health Check

Checks if the whole system (gateway + auth + users + database) is alive.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/v1/health` |
| **Auth needed?** | No |
| **Body** | None |

✅ Success looks like: all services show `"status": "up"`.

---

## 2. Register (Create an account)

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/v1/auth/register` |
| **Auth needed?** | No |
| **Body type** | raw → JSON |

**Body:**
```json
{
  "email": "yourname@example.com",
  "password": "Test1234",
  "firstName": "Ananth",
  "lastName": "Test"
}
```

**Password rules:** at least 8 characters, must contain at least 1 uppercase letter, 1 lowercase letter, and 1 number.

**Response:** You'll get back a user object plus `accessToken` and `refreshToken`. Save both — you'll need them next.

---

## 3. Login

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/v1/auth/login` |
| **Auth needed?** | No |
| **Body type** | raw → JSON |

**Body:**
```json
{
  "email": "yourname@example.com",
  "password": "Test1234"
}
```

**Response:** Same as register — `accessToken` + `refreshToken`. Copy the new `accessToken` for the next step.

---

## 4. Get My Profile (`/users/me`)

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/v1/users/me` |
| **Auth needed?** | ✅ Yes — Bearer Token |
| **Body** | None |

**How to call it:**
1. Go to the **Authorization** tab in Postman
2. Type: **Bearer Token**
3. Paste the `accessToken` you got from login/register

**Response:** Your account details (email, name, roles, etc.)

If you get `401 Unauthorized`, your token has expired (15 min lifetime) — go to step 5 to get a new one.

---

## 5. Refresh Token (Get a new access token)

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/v1/auth/refresh` |
| **Auth needed?** | No (uses refresh token in the body instead) |
| **Body type** | raw → JSON |

**Body:**
```json
{
  "refreshToken": "<paste the refreshToken you saved earlier>"
}
```

**Response:** A brand new `accessToken` (and usually a new `refreshToken` too — replace your old one with this new one). Use this new `accessToken` for `/users/me` and other protected endpoints going forward.

---

## 6. Get a User's Roles

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/v1/roles/user/1` |
| **Auth needed?** | ✅ Yes — Bearer Token |
| **Body** | None |

`1` here is the **user ID** — replace it with whatever user's ID you want to check (e.g. your own user ID, found in the `/users/me` response).

**Response:** A list of roles assigned to that user, e.g. `["USER"]` or `["ADMIN", "USER"]`.

---

## Suggested Order to Test in Postman

1. `POST /api/v1/auth/register` → save `accessToken` + `refreshToken`
2. `GET /api/v1/health` → confirm everything is "up"
3. `GET /api/v1/users/me` (with Bearer token) → confirm your profile loads
4. `GET /api/v1/roles/user/<your-id>` (with Bearer token) → confirm roles show up
5. Wait 15+ minutes (or just to test now), then `POST /api/v1/auth/refresh` with your `refreshToken` → get a new `accessToken`
6. `POST /api/v1/auth/login` anytime to get a fresh pair of tokens

---

## Common Errors & What They Mean

| Error | What it means |
|---|---|
| `401 Unauthorized` | Your access token is missing, wrong, or expired. Get a new one via login or refresh. |
| `404 Not Found` (`Cannot GET ...`) | You used the wrong HTTP method (e.g. `GET` instead of `POST`). Check the table above. |
| `403 Forbidden` | You're logged in, but don't have permission for this action (e.g. non-admin trying an admin-only route). |
| `503 Service Unavailable` | One of the backend services or the database is down — check `/health`. |
