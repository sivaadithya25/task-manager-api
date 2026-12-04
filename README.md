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

If PostgreSQL is not installed, install PostgreSQL Server, pgAdmin 4, and Command Line Tools from the [official Windows installer page](https://www.postgresql.org/download/windows/). Use port `5432` unless your local installation requires another port.

## Installation and database setup

```powershell
cd task-manager-api
npm install
psql -U postgres -c "CREATE DATABASE taskmanager;"
psql -U postgres -d taskmanager -f database/schema.sql
Copy-Item .env.example .env
```

The schema creates tables and an index with `IF NOT EXISTS` in the database to which `psql` connects. It does not create, drop, or switch databases, making it suitable for managed databases where database-creation privileges are restricted. Edit `.env` with local database settings and a long random `JWT_SECRET`. Do not commit `.env`.

## Running

```powershell
npm start
# Development:
npm run dev
# Database-independent checks:
npm test
```

The default server URL is `http://localhost:5000`. Startup succeeds only after PostgreSQL connectivity is verified.

Development CORS permits `http://localhost:3000` and `http://localhost:5173` in addition to configured origins. Set `CLIENT_URL` to one exact frontend origin or set comma-separated `CORS_ORIGIN` values for multiple origins. Production accepts only configured origins. Authentication uses bearer JWT headers rather than cookies, so credentialed cookies are not enabled; CORS handles `OPTIONS` preflight requests.

`npm test` runs the repeatable database-independent checks. PostgreSQL integration and full CRUD verification are pending until PostgreSQL is installed and configured. The database-independent validation completed so far is documented in [runtime-validation-report.md](runtime-validation-report.md).

## Render deployment

The API is configured for Render Web Services:

- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`
- Public API URL: `https://task-manager-api-y8yg.onrender.com`
- Health URL: `https://task-manager-api-y8yg.onrender.com/api/health`
- Database probe: `https://task-manager-api-y8yg.onrender.com/test-db`

Set these variables in the Render service dashboard; never add real values to this repository:

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | Yes | Set to `production`; enables PostgreSQL TLS by default |
| `DATABASE_URL` | Yes for Render | Render PostgreSQL connection URL; takes precedence over split `DB_*` settings |
| `JWT_SECRET` | Yes | Long, randomly generated signing secret |
| `CLIENT_URL` | Yes | Exact deployed Vercel origin, such as `https://your-app.vercel.app` |
| `CORS_ORIGIN` | Optional | Comma-separated exact browser origins; combined with `CLIENT_URL` |
| `PORT` | No | Assigned by Render; the application falls back to `5000` for local use |
| `DB_POOL_MAX` | No | Maximum PostgreSQL pool size; defaults to `10` |

When `DATABASE_URL` is set, the API configures `pg` to connect through it and enables TLS in production. For local setup, the existing `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD`, and `DB_PORT` variables remain supported. `DB_NAME` and other split `DB_*` settings are used only when `DATABASE_URL` is not set.

Create a Render PostgreSQL instance, create the Web Service from this repository's `main` branch, add the environment variables above, and deploy. Use the database's **internal** connection URL as `DATABASE_URL` when the service and database are in the same Render region. In the Web Service Shell, with the Render URL configured as an environment variable, run `psql -f database/schema.sql` to initialize the connected database. The script is idempotent and preserves existing rows. Then verify `users`, `tasks`, the primary/unique/foreign-key/check constraints, and `tasks_user_id_idx` using the Render database tools or SQL client. Never paste connection URLs or secrets into source files, commits, tickets, or chat.

After deployment, verify `https://task-manager-api-y8yg.onrender.com/api/health`; a healthy response includes `data.database: "connected"`. The endpoint executes `SELECT 1`, so it checks database connectivity as well as API availability. `GET https://task-manager-api-y8yg.onrender.com/test-db` executes `SELECT NOW()` and returns the database timestamp on success.

Both `/api/health` and `/test-db` currently report success against the deployed Render service. The hosted database URL and schema cannot be inspected from this repository; confirm `DATABASE_URL` in Render and apply the schema if it has not already been initialized. Verify registration and CRUD with a test account, not production user data.

## Response format

Success responses use `{ "success": true, "message": "...", "data": {} }`. Errors use `{ "success": false, "message": "...", "errors": [] }`.

## API documentation

All JSON requests should include `Content-Type: application/json`. Protected endpoints also require `Authorization: Bearer <token>`.

### Health check

* `GET /api/health`
* Authentication: none
* Headers/body: none
* Success (`200`): `{ "success": true, "message": "Service is healthy", "data": { "database": "connected" } }`
* Error: `503` if the database is unavailable; startup also fails if it cannot establish database connectivity.

### Database connectivity test

* `GET /test-db`
* Authentication: none
* Success (`200`): `{ "success": true, "message": "PostgreSQL Connected Successfully!", "time": "..." }`
* Error (`503`): `{ "success": false, "message": "PostgreSQL Connection Failed" }`
* The endpoint executes `SELECT NOW()` and does not expose database connection details.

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
git status
git add server.js middleware/errorMiddleware.js package.json package-lock.json tests/route-validation.test.js tests/test-helpers.js .env.example .gitignore README.md
git commit -m "Configure production API deployment"
git push origin main
```

`.env`, `.env.local`, and other `.env.*` files are ignored; `.env.example` contains placeholders only. Review staged files before committing and never commit credentials.
