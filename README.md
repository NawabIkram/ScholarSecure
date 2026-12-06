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

## Student signup

Open `/signup` to create a student account with email and a password. The password must contain at least 12 characters and fit within bcrypt's 72-byte UTF-8 limit. Students can then sign in at `/login`.

To enable Google on both pages, create a Google OAuth client of type **Web application**. Add the frontend origin under **Authorized JavaScript origins**, such as `https://scholarsecure.vercel.app` for production. For local Vite development, add `http://localhost` and `http://localhost:5173`, then open the app using `localhost`. Set `GOOGLE_CLIENT_ID` to that client ID in `server/.env` locally or in Railway's API service variables for production. The Google button uses a popup and the server verifies the ID token against this client ID. [Google Identity Services setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

Google accounts and password accounts use their original sign-in method. If an address is already in use, registration with the other method is blocked. An unset `GOOGLE_CLIENT_ID` leaves email signup and login available.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | `student@scholarsecure.demo` | `Student123!` |
| Second student | `areeba@scholarsecure.demo` | `Student123!` |
| Officer | `officer@scholarsecure.demo` | `Officer123!` |

Students can use **Dashboard**, **Apply** and **Track**. Officers use **Review queue**. The [SSD exposure assessment](submission/05-wses-assessment.md) is part of the coursework documentation.

## Scholarship deadlines

Scholarship deadlines are calendar dates in `Asia/Karachi` (Pakistan Standard Time). A scholarship stays open through its deadline date and closes when the next day starts in Karachi. The browser and API use the same catalog and date rule. The API uses the server clock when it accepts a submission. Existing applications remain available after a scholarship closes.

## Repeat verification

Use a dedicated local database with the demo seed. The verification server fixes the scholarship date to 10 December 2026, the last day of the Digital Skills Access Scholarship. Session expiry still uses real time. Build the app and start the verification server with the configured local database and session settings:

```bash
npm run build
(cd server && SERVE_FRONTEND=1 GOOGLE_CLIENT_ID= node --experimental-test-module-mocks --import ../tests/scholarship-clock.mjs index.js)
```

From another terminal:

```bash
export SCHOLARSECURE_BROWSER_URL=http://127.0.0.1:5000
export SCHOLARSECURE_EVIDENCE="$(mktemp -d)"
npm run test:backend
npx playwright install chromium
npm run test:browser
npm run test:portal
npm run test:signup
```

The test suites add synthetic records. Use a dedicated local database. Set `SCHOLARSECURE_TEST_URL` and `SCHOLARSECURE_BROWSER_URL` to override the default local ports. Set `SCHOLARSECURE_EVIDENCE` to write browser screenshots to a different directory.

The signup suite starts its own API against a temporary database name on the local MongoDB server. Set `MONGODB_URI` to use a different local MongoDB port. It verifies real session and token validation code with synthetic Google credentials, and replaces the Google widget in Chromium to exercise both signup and returning sign-in.

The [final activity report](submission/FINAL_ACTIVITY_8.md) and [submission index](submission/README.md) contain the final results, evidence and updated Activities 1–7. The [security specification](SECURITY_AUTH_SPECIFICATION.md) documents authentication and failure behavior.
