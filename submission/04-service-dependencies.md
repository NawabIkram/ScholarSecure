# Development Activity 4 — Dependencies and failure analysis

Rows consume the column services. **R** indicates a direct runtime dependency. **C** applies when a user supplies or requests an attachment. A dash indicates no direct dependency. Document handling is code inside the application service and persists file content in MongoDB.

| Consumer | React navigation | Session service | Application service | Document handling | MongoDB |
|---|---|---|---|---|---|
| Public homepage and WSES | R | — | — | — | — |
| Sign-in and route guard | R | R | — | — | — |
| Student submission | R | R | R | C | — |
| Student tracking | R | R | R | C | — |
| Officer queue and decisions | R | R | R | C | — |
| Session service | — | — | — | — | R |
| Application service | — | R | — | C | R |
| Document handling | — | — | — | — | R |

### Dependency graph

Arrows point from the consumer to its dependency.

```mermaid
flowchart LR
  React["React navigation and views"] --> Auth["Express session service"]
  React --> App["Express application service"]
  App --> Auth
  App --> Docs["Document validation and download"]
  Auth --> Mongo["MongoDB users and sessions"]
  App --> Records["MongoDB applications and counter"]
  Docs --> Records
```

### Failure modes

| Failure | Propagation and user effect | Control or recovery | Verification |
|---|---|---|---|
| MongoDB unreachable at startup | API startup fails. Protected workflows are unavailable. | Startup requires a database connection and initialized indexes. Health endpoint reports readiness once started. Start the instance and restart the API. | Source review of `server/index.js` |
| Session missing, invalid or revoked | Protected reads and writes stop before application access. | JWT and session checks return 401. The browser returns to sign-in after a protected request fails with 401. | S01, S02, S05, B08 |
| API or proxy unavailable | Browser cannot load live scholarship records or submit data. | Read and write pages show request failures. Public routes remain available after the initial session check completes. | Source review of the page and API error paths |
| Validation rejects a document or field | Student receives a validation message. No application is inserted. | Client-side checks and server-side limits run before the write. Application and file contents are stored in one document. | S06, S09, S14, B04 |
| Counter allocation races | Simultaneous submissions compete to assign references. | Atomic increment and a unique index protect reference identity. A failed write can leave a gap. | S13 |
| A decision targets a missing record | Officer receives a failure and the screen keeps its prior state. | Atomic update by reference returns 404 if no record matches. The view updates only from a successful response. | S15 and source review |
| Legacy seeded ownership was mapped incorrectly | The primary student's list could include other demo students' records. | The local seed assigns separate owners and repairs the known original fixtures. API queries filter by authenticated owner ID. | Baseline, S04 and MongoDB inspection |

MongoDB is a shared dependency for sign-in, tracking, submissions and decisions. Local testing uses one isolated database instance. [Baseline](evidence/baseline.txt) · [API results](evidence/api-tests.txt)
