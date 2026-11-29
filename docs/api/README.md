# INTAM SOLUTIONS – API Reference

> **Base URL (dev):** `http://localhost:4000/api/v1`  
> **Interactive docs (dev):** `http://localhost:4000/docs` (Swagger UI)

## Authentication

All protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

### Auth Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | Public | Login with email/password |
| POST | `/auth/register` | Public | Create a new account |
| GET | `/auth/profile` | JWT | Get authenticated user profile |

### Request: `POST /auth/login`
```json
{ "email": "user@example.com", "password": "password123" }
```

### Response: `200 OK`
```json
{
  "success": true,
  "data": {
    "tokens": { "accessToken": "...", "refreshToken": "...", "expiresIn": 900 },
    "user": { "id": "uuid", "email": "...", "firstName": "...", "role": "viewer" }
  },
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

---

## Enquiries (Public)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/enquiries` | Public | Submit a contact enquiry |
| GET | `/enquiries` | Admin | List all enquiries |
| PATCH | `/enquiries/:id/read` | Admin | Mark enquiry as read |

### Request: `POST /enquiries`
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+91-9876543210",
  "subject": "Project Inquiry",
  "message": "We'd like to discuss a new project.",
  "serviceType": "web-development"
}
```

---

## Products

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products` | Public | List products (paginated) |
| GET | `/products/:id` | Public | Get product by ID |
| POST | `/products` | Admin | Create product |
| PATCH | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete product |

---

## Projects

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/projects` | Public | List portfolio projects |
| GET | `/projects/:id` | Public | Get project detail |
| POST | `/projects` | Admin | Create project |
| PATCH | `/projects/:id` | Admin | Update project |

---

## Careers

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/careers` | Public | List open positions |
| GET | `/careers/:id` | Public | Get job detail |
| POST | `/careers` | Admin | Create job posting |
| PATCH | `/careers/:id` | Admin | Update job posting |

---

## Standard Error Response

```json
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-01-01T00:00:00.000Z",
  "path": "/api/v1/auth/login",
  "message": {
    "statusCode": 400,
    "message": ["email must be an email"],
    "error": "Bad Request"
  }
}
```
