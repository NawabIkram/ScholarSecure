# ScholarSecure authentication and authorization specification

## Login and persistence

The Express login endpoint validates a string email and password, compares the submitted password against the bcrypt hash, and responds with a short user profile. The User model hashes seeded passwords before saving at bcrypt cost 12. Login errors use a common credential message, and failed attempts are rate-limited.

The server signs the JWT with HS256. The claims carry the user subject, a random session ID, issuer, audience and expiration. MongoDB holds the session with its user ID and expiration. The cookie uses HttpOnly, SameSite=Strict and the `/api` path. Production mode adds Secure for HTTPS deployments. API responses use `Cache-Control: no-store`.

React reloads the profile through `GET /api/auth/me` at startup and holds it in memory. Startup also removes storage keys used in earlier versions. Browser JavaScript accesses only the public session profile after authentication.

## Authorization

Every protected request requires a signed, unexpired JWT, a matching unexpired session record and an existing user with a supported role. The backend looks up the role from MongoDB. `authorize()` applies route-level role checks. Student ownership is an additional database query constraint for lists, details and document downloads. Student responses contain masked contact fields and omit internal notes.

## Explicit logout and expiry

`POST /api/auth/logout` deletes the current session before clearing its cookie. Later use of that session fails even if the original cookie value is retained. The server checks expiration before the MongoDB TTL index removes expired sessions. The default lifetime is 7,200 seconds.

## Failure behavior

| Condition | Behavior |
|---|---|
| Missing, modified, expired or revoked session | API returns 401 with a sign-in message. The client drops the profile and redirects after a protected request receives 401. |
| Wrong role | API returns 403. A direct protected-route visit through React redirects to the user's authorized dashboard. |
| Missing or other-owned record | API returns 404 for both, including document downloads. |
| Malformed JSON or invalid fields | API returns 400 with a short validation message. |
| Oversized body or unsupported mutation content type | API returns 413 or 415. Mutations use JSON and the same-origin API. |
| Unexpected server failure | API returns generic 500 JSON. A failed logout shows a retry message. |

Verification details appear in the [API results](submission/evidence/api-tests.txt) and [browser results](submission/evidence/browser-tests.txt).
