# Postman API Testing Checklist

Set `baseUrl` to `http://localhost:5000`. Save the login response's `data.token` as `token`, and use `Authorization: Bearer {{token}}` on protected requests. Use a second account and its token for ownership tests.

| # | Request | Expected result |
|---|---|---|
| 1 | `GET {{baseUrl}}/api/health` | `200`, `success: true` |
| 2 | `POST /api/auth/register` with valid name, email, and 8+ character password | `201`; no password in response |
| 3 | Repeat registration with same email | `409` |
| 4 | `POST /api/auth/login` with valid credentials | `200`; save `data.token` |
| 5 | Login with wrong password | `401` |
| 6 | `GET /api/tasks` without Authorization | `401` |
| 7 | `GET /api/tasks` with `Bearer invalid-token` | `401` |
| 8 | `POST /api/tasks` with title and valid status | `201`; save `data.task.id` |
| 9 | `GET /api/tasks` with token | `200`; only current user's tasks |
| 10 | `GET /api/tasks/{{taskId}}` | `200`; expected task |
| 11 | `PUT /api/tasks/{{taskId}}` with title/status changes | `200`; changed task |
| 12 | `DELETE /api/tasks/{{taskId}}` | `200`; success message |
| 13 | `GET /api/tasks/not-an-id` | `400` |
| 14 | `POST /api/tasks` with `{ "title": "" }` | `400`; validation errors |
| 15 | `POST /api/tasks` with `{ "title": "Bad", "status": "done" }` | `400`; validation errors |
| 16 | Use second user's token on first user's task ID | `404`; no task data leaked |
| 17 | `GET /api/tasks/{{deletedTaskId}}` after deletion | `404` |

Also verify that requests containing unknown fields return `400`, malformed JSON returns `400`, missing required environment variables prevent startup, and a database outage is reported as a startup error rather than a false success.

Example task request:

```json
{
  "title": "Learn Node.js",
  "description": "Complete REST API project",
  "status": "pending"
}
```

Example validation error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title is required" }
  ]
}
```
