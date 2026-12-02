# ScholarSecure

ScholarSecure is a React, Express and MongoDB application for scholarship submission, tracking, document verification and officer decisions.

Muhammad Uzair (23F-3032) was assigned application submission. Ikram Ali (23F-3064) was assigned application tracking and officer decisions.

## Run locally

Use Node.js 22.12 or later, npm and a locally running MongoDB. To start an isolated MongoDB with Docker:

```bash
docker run -d --rm --name scholarsecure-mongo -p 127.0.0.1:27017:27017 mongo:8
```

From the project root:

```bash
npm ci
npm ci --prefix server
export MONGODB_URI=mongodb://127.0.0.1:27017/scholarsecure_demo
export JWT_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
npm run server:seed
npm run server
```

Set the environment explicitly as shown when running from a checkout with an older `server/.env`. You can also set these values in `server/.env` using `server/.env.example`. The setup script inserts sample records and accounts without clearing the database. Run it against a local demo database before first startup.

In a second terminal, run `npm run dev` and open **http://localhost:5173**. The browser calls same-origin `/api` paths that Vite proxies to Express on port 5000. Set `SCHOLARSECURE_API_TARGET` before starting Vite if you changed the backend port.

To run a built copy, execute `npm run build` and start Express with `SERVE_FRONTEND=1 npm run server` in the configured server terminal. Open **http://127.0.0.1:5000**. A shared-host deployment needs the UI and its API on the same HTTPS origin. Production mode sets the session cookie's Secure flag. Keep the demo accounts and seed routine in a local demo database.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | `student@scholarsecure.demo` | `Student123!` |
| Second student | `areeba@scholarsecure.demo` | `Student123!` |
| Officer | `officer@scholarsecure.demo` | `Officer123!` |

Students can use **Dashboard**, **Apply** and **Track**. Officers use **Review queue**. The public landing page links to **Exposure assessment** at `/assessment`.

## Repeat verification

With the seeded server and frontend running:

```bash
npm run test:backend
npx playwright install chromium
npm run test:browser
npm run build
```

The test suites add synthetic records. Use a dedicated local database. Set `SCHOLARSECURE_TEST_URL` and `SCHOLARSECURE_BROWSER_URL` to override the default local ports. Set `SCHOLARSECURE_EVIDENCE` to write browser screenshots to a different directory.

The [final activity report](submission/FINAL_ACTIVITY_8.md) and [submission index](submission/README.md) contain the final results, evidence and updated Activities 1–7. The [security specification](SECURITY_AUTH_SPECIFICATION.md) documents authentication and failure behavior.
