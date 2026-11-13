# Task Manager REST API

A secure, modular REST API for user authentication and personal task management, built with Node.js, Express, PostgreSQL, JWT, and bcryptjs.

## Features

- Registration and JWT login with bcrypt password hashing
- Authenticated task CRUD with strict user ownership
- PostgreSQL parameterized queries and foreign-key cascades
- express-validator request validation and unknown-field rejection
- Consistent JSON responses, centralized errors, CORS, and health check

## Technology stack

Node.js, Express.js, PostgreSQL, `pg`, bcryptjs, jsonwebtoken, dotenv, express-validator, cors, and nodemon.

## Architecture

`server.js` configures the application and startup checks. Routes apply authentication and validation middleware before controllers. Controllers contain database operations through `config/db.js`. `database/schema.sql` initializes the schema.

## Prerequisites

- Node.js 18+
- PostgreSQL 13+
- A PostgreSQL user permitted to create the `taskmanager` database

If PostgreSQL is not installed, install PostgreSQL Server, pgAdmin 4, and Command Line Tools from the [official Windows installer page](https://www.postgresql.org/download/windows/). Use port `5432` unless your local installation requires another port.

## Installation and database setup

```powershell
cd task-manager-api
npm install
psql -U postgres -f database/schema.sql
Copy-Item .env.example .env
```

The schema creates `taskmanager` if it does not exist and uses `IF NOT EXISTS` for its tables and index, so rerunning it does not delete existing data. Edit `.env` and set your real local PostgreSQL password and a long random `JWT_SECRET`. Do not commit `.env`.

## Running

```powershell
npm start
# Development:
npm run dev
# Database-independent checks:
npm test
```

The default server URL is `http://localhost:5000`. Startup succeeds only after PostgreSQL connectivity is verified.

`npm test` runs the repeatable database-independent checks. PostgreSQL integration and full CRUD verification are pending until PostgreSQL is installed and configured. The database-independent validation completed so far is documented in [runtime-validation-report.md](runtime-validation-report.md).

## Response format

Success responses use `{ "success": true, "message": "...", "data": {} }`. Errors use `{ "success": false, "message": "...", "errors": [] }`.

## API documentation

All JSON requests should include `Content-Type: application/json`. Protected endpoints also require `Authorization: Bearer <token>`.

### Health check

* `GET /api/health`
* Authentication: none
* Headers/body: none
* Success (`200`): `{ "success": true, "message": "Service is healthy", "data": { "database": "connected" } }`
* Error: `500` if startup cannot establish database connectivity (the server does not report startup success).

### Register

* `POST /api/auth/register`
* Authentication: none
* Headers: `Content-Type: application/json`
* Body: `{ "name": "John", "email": "john@example.com", "password": "password123" }`
* Success (`201`): `{ "success": true, "message": "User registered successfully", "data": { "user": { "id": 1, "name": "John", "email": "john@example.com", "createdAt": "..." } } }`
* Errors: `400` validation/unknown fields; `409` duplicate email; `500` unexpected server error.

### Login

* `POST /api/auth/login`
* Authentication: none
* Headers: `Content-Type: application/json`
* Body: `{ "email": "john@example.com", "password": "password123" }`
* Success (`200`): `{ "success": true, "message": "Login successful", "data": { "token": "<jwt>", "user": { "id": 1, "name": "John", "email": "john@example.com", "createdAt": "..." } } }`
* Errors: `400` malformed input; `401` invalid credentials; `500` unexpected server error.

### Create task

* `POST /api/tasks`
* Authentication: required — `Authorization: Bearer <token>`
* Headers: `Content-Type: application/json`
* Body: `{ "title": "Learn Node.js", "description": "Complete REST API project", "status": "pending" }`. `description` and `status` are optional; status is `pending`, `in_progress`, or `completed`.
* Success (`201`): `{ "success": true, "message": "Task created successfully", "data": { "task": { "id": 1, "title": "Learn Node.js", "description": "...", "status": "pending", "user_id": 1, "created_at": "...", "updated_at": "..." } } }`
* Errors: `400` validation/unknown fields; `401` missing or invalid JWT; `500` unexpected server error.

### List tasks

* `GET /api/tasks`
* Authentication: required — `Authorization: Bearer <token>`
* Headers/body: bearer header; no body
* Success (`200`): `{ "success": true, "message": "Tasks retrieved successfully", "data": { "tasks": [] } }` containing the authenticated user's tasks only.
* Errors: `401` missing or invalid JWT; `500` unexpected server error.

### Get task

* `GET /api/tasks/:id`
* Authentication: required — `Authorization: Bearer <token>`
* Headers/body: bearer header; no body
* Success (`200`): `{ "success": true, "message": "Task retrieved successfully", "data": { "task": { "id": 1, "title": "Learn Node.js", "status": "pending", "...": "..." } } }`
* Errors: `400` invalid ID; `401` missing/invalid JWT; `404` missing or another user's task; `500` unexpected server error.

### Update task

* `PUT /api/tasks/:id`
* Authentication: required — `Authorization: Bearer <token>`
* Headers: `Content-Type: application/json` and bearer header
* Body: one or more of `{ "title": "Updated title", "description": "Updated details", "status": "completed" }`; unknown fields are rejected.
* Success (`200`): `{ "success": true, "message": "Task updated successfully", "data": { "task": { "...": "updated task" } } }`
* Errors: `400` invalid ID/body; `401` missing/invalid JWT; `404` missing or another user's task; `500` unexpected server error.

### Delete task

* `DELETE /api/tasks/:id`
* Authentication: required — `Authorization: Bearer <token>`
* Headers/body: bearer header; no body
* Success (`200`): `{ "success": true, "message": "Task deleted successfully", "data": {} }`
* Errors: `400` invalid ID; `401` missing/invalid JWT; `404` missing or another user's task; `500` unexpected server error.

Invalid JSON always returns `400`. Production responses never expose credentials, secrets, or stack traces.

## Postman testing

1. Start PostgreSQL and run the schema, then start the API.
2. Create a Postman environment with `baseUrl` = `http://localhost:5000` and `token`.
3. Register a user, log in, and save `data.token` as `token`.
4. Add `Authorization` type `Bearer Token` using `{{token}}` to task requests.
5. Follow the complete checklist in [tests/api-tests.md](tests/api-tests.md), including a second user for ownership checks.

## GitHub preparation

```powershell
git init
git add .
git commit -m "Build secure Task Manager REST API"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Review `.gitignore` before publishing. Do not execute `git push` without confirming the remote and permission.
