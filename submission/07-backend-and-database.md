# Development Activity 7 — Backend, database and authentication

React uses the shared client in `src/api.js` to call same-origin endpoints. Vite proxies API calls during development. Express can also serve the built frontend. Mongoose validates persisted records and queries MongoDB.

| Method and endpoint | Access | Operation |
|---|---|---|
| GET `/api/health` | Public | Database readiness status |
| POST `/api/auth/login` | Public, rate-limited | Validate credentials and establish a cookie-backed JWT session |
| GET `/api/auth/me` | Authenticated | Return current profile and effective role |
| POST `/api/auth/logout` | Authenticated | Revoke the session, clear the cookie and return 204 |
| GET `/api/applications` | Student or officer | List records, scoped to the authenticated student when applicable |
| POST `/api/applications` | Student | Create an application and optional document, return 201 |
| GET `/api/applications/:appId` | Owner or officer | Return a role-appropriate record |
| GET `/api/applications/:appId/document` | Owner or officer | Download a stored attachment |
| PATCH `/api/applications/:appId/status` | Officer | Update the scholarship decision |
| PATCH `/api/applications/:appId/document` | Officer | Verify or reject the stored supporting document |

Applications preserve their existing `APP-` identifiers. At startup, the counter advances to at least the highest existing reference. New submissions increment it atomically. MongoDB stores document bytes with the application, excludes them from ordinary queries, and retrieves them explicitly on download. A compound index supports student-owned listings, and the user and application reference indexes enforce uniqueness.

User passwords are stored as bcrypt hashes. Sessions store the user and expiration and have a TTL index. The HS256 JWT uses fixed issuer and audience, carries a session ID and expires after two hours by default. Protected requests verify the JWT and compare the linked session and current user role. Incorrect identity or credentials yield 401, the wrong role yields 403, and absent or other-owned records yield 404.

Install, seed and run using the [project README](../README.md). See the [security specification](../SECURITY_AUTH_SPECIFICATION.md) for cookie settings and failure behavior, and the [API results](evidence/api-tests.txt) for final verification.
