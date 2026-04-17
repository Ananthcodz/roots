# Users & Profiles API Documentation (v1)

## Base URL

```
/api/v1
```

---

## Authentication

All endpoints (except token generation) require:

```
Authorization: Bearer <access_token>
```

---

# Standard Response Format

## Success Response

### Normal Response

```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-01-01T00:00:00.000Z",
  "path": "/api/v1/users/me"
}
```

---

### Paginated Response

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  },
  "timestamp": "...",
  "path": "/api/v1/users"
}
```

---

## Error Response

```json
{
  "success": false,
  "statusCode": 404,
  "error": "User with ID 1 not found",
  "timestamp": "...",
  "path": "/api/v1/users/1"
}
```

---

# Users Module

## 1. Generate Test Token (Temporary)

**POST** `/users/generate-test-token`

> For testing only. Will be moved to Auth module.

---

## 2. List Users (Admin Only)

**GET** `/users`

### Query Params

| Param  | Type   | Description                        |
| ------ | ------ | ---------------------------------- |
| page   | number | Default: 1                         |
| limit  | number | Default: 20 (max: 100)             |
| search | string | Search across name & email         |
| sortBy | string | `createdAt` | `email` | `fullName` |
| order  | string | `asc` | `desc`                     |

---

## 3. Get Current User

**GET** `/users/me`

---

## 4. Get User by ID

**GET** `/users/{userId}`

---

## 5. Update Current User

**PATCH** `/users/me`

---

## 6. Update User (Admin Only)

**PATCH** `/users/{userId}`

---

# Profiles Module

## 1. Get Current Profile

**GET** `/profiles/me`

---

## 2. Get Profile by User ID

**GET** `/profiles/{userId}`

---

## 3. Update Profile (Admin Only)

**PATCH** `/profiles/{userId}`

---

## 4. Update Own Profile

**PATCH** `/profiles/me`

---

# Notes

* All routes are protected via `JwtGuard`
* Admin routes require role-based guard (to be implemented)
* Pagination uses `skip` and `take`
* Search uses case-insensitive matching (`ILIKE`)

---

# Future Enhancements

* Move auth routes to `/auth`
* Add RBAC (roles & permissions)
* Add delete endpoints
* Add password management APIs
* Add email verification flow

---
