# Final Activity 8 — Project completion and security validation

**ScholarSecure · Secure Software Development**  
**Muhammad Uzair (23F-3032) and Ikram Ali (23F-3064)**  
**Evidence date: 29 November 2026 · Environment: Node.js 22, Express, MongoDB 8, React/Vite and local Chromium**

ScholarSecure now supports a complete student-to-officer workflow. A signed-in student can create an application with a supporting document, retrieve it by reference and track its outcome. An officer can view the statement, download the attachment, record document verification and update the application decision. Saved outcomes appear in the student's tracking page. The final run passed **15 API checks** and **8 browser checks**. The [evidence index](evidence/README.md) links to raw output and captured screenshots.

## Part A — Module completion

| Assigned module | Incomplete work found | Final implementation and verification |
|---|---|---|
| **Muhammad Uzair · 23F-3032** — Scholarship application submission | The selected file was discarded when posting the application. A whitespace-only CGPA could be stored as zero. Sequential IDs were calculated from a list of all records and could collide on concurrent writes. | The Apply form sends an optional attachment with validated form data. The API validates again, issues an atomic reference, and inserts data and file bytes together. S06, S07, S09 and S13 verified rejection, persistence and concurrent submissions. B04–B05 verified the form. |
| **Ikram Ali · 23F-3064** — Application tracking and officer decisions | The student response contained internal notes and raw contact values. Seed applications for three people shared one owner. The API lacked owner-checked detail and download routes. The officer queue could decide on applications but had no actual attachment review. | Student list, detail and download queries enforce ownership. Response mapping masks fields at the server. Demo records have distinct owners. The officer can review a stored statement and attachment, update document status and record a decision. S03, S04, S10–S12 and S15 verified boundaries and updates. B06–B08 verified the integrated flow. |
| **Shared integration** — Authentication and frontend/API state | The previous client held the token and profile in Web Storage. Its logout removed local state only. API body errors fell through to a generic 500. | Login uses a signed JWT in an HttpOnly cookie and a revocable MongoDB session. Logout invalidates the session. Reload reloads the authorized profile. JSON parsing and size errors use appropriate statuses and safe messages. S01–S02, S05, S06, S14 and B02–B03 verified these behaviors. |

The established workflow includes submission, read access and officer updates. Both modules share the existing React application and MongoDB application record.

## Part B — Final security tests

The baseline and final implementations were run on loopback against separate disposable MongoDB databases. The browser evidence was captured from the integrated application with synthetic users and records.

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| S01 | List applications without authentication | 401 | 401 |
| S02 | Change a signature byte in a local session JWT | 401 | 401 |
| S03 | Student decision and officer submission | Both 403 | 403 and 403 |
| S04 | Query a different student's reference | Owner 200, other student 404, record absent from other list | 200, 404 and absent |
| S05 | Log out and reuse the prior session value | 204 then 401 | 204 then 401 |
| S06 | Submit empty, overlong, unexpected and malformed fields | 400 for all six cases | Six 400 responses |
| S07 | Submit a PDF and a statement containing literal markup | 201; owner detail preserves the text and attachment metadata | 201 then 200; stored literal text and filename confirmed |
| S08 | Send an object where email must be text or use an invalid reference | Both 400 | 400 and 400 |
| S09 | Submit unsupported type, mismatched content and oversized file | Three 400 responses | Three 400 responses |
| S10 | Read the primary student's sample record | Masked contact fields and absence of internal fields | Both identifiers masked; notes, internal IDs and file bytes absent |
| S11 | Download attachment as owner, officer and another student | 200, 200, 404; downloads match stored contents | 200, 200, 404; bytes match and response forces download |
| S12 | Attempt student document update, then officer verification and approval | Student 403; both changes persist and appear to the student | 403; writes and follow-up read 200; status Approved and Verified |
| S13 | Submit four applications concurrently | Four 201s and distinct references | Four 201s and four distinct references |
| S14 | Send a non-JSON mutation and an oversized authentication body | 415 and 413 | 415 and 413 |
| S15 | Update with unsupported status or an absent application ID | 400 and 404 | 400 and 404 |

Browser verification covered WSES navigation, the protected route redirect, login validation and password feedback, session restoration, role-aware routes and browser storage, file selection and validation, submission, safe rendering, officer review, status tracking and logout. The literal markup case confirmed that the browser created no HTML element from the submitted statement. SQL injection was inapplicable because ScholarSecure uses MongoDB. S08 verifies rejection of unexpected query input types and formats.

### Weaknesses and corrections

| Component | Discovery and baseline result | Possible impact | Correction and retest |
|---|---|---|---|
| Student data API and demo ownership | Baseline student JSON included raw phone, CNIC and notes, and listed the second student's demo record. | Private details or another applicant's record could be exposed. | Server response mapping omits internal fields and masks contact data. The demo seeder associates distinct users. The owner filter also applies to new detail and download routes. S04, S10 and S11 passed. |
| Authentication and logout | Baseline login returned a token to the browser client. The original frontend saved it in Web Storage. The API logout route returned 404 and the earlier token still authenticated. | Browser scripts could read the stored token, and locally clearing it could leave the server accepting it. | HttpOnly cookie, validated JWT and MongoDB-backed revocation. Logout returns 204 and the same credential then receives 401. S05 and B03 passed. |
| CGPA and request parsing | Baseline recorded whitespace CGPA as 0.00 and returned 500 for malformed JSON. | Invalid academic data could enter the database, and client input errors appeared as server failures. | Strict decimal validation, early type checks and safe parser responses. S06 and S14 passed. |
| Supporting evidence | The baseline form selected a file, and the backend response contained no stored attachment. | Students could believe evidence was sent while officers could not retrieve or verify it. | Checked and persisted uploads, permission-checked downloads and officer review updates. S07, S09, S11–S12 and B04–B08 passed. |
| Project dependencies | The local npm audit flagged packages brought in by the older routing, build and password-hashing dependencies. | Known dependency problems could affect the application or its development tools. | Updated React Router, Vite and bcrypt, rebuilt the application, repeated the API and browser suites, and reran the audit for both lockfiles. |
| Application references | Code review found allocation from a collection scan before insert. Competing requests could choose the same reference. | Valid parallel submissions could fail with a duplicate reference. | An atomic MongoDB increment and a unique index allocate references. Four parallel creates passed S13. |

The original API's baseline behavior is documented in the [before evidence](evidence/baseline.txt). The [API results](evidence/api-tests.txt) and [browser results](evidence/browser-tests.txt) record the final retest without including credentials. The [dependency audit](evidence/dependencies.txt) records the final package check.

### Evidence from the final workflow

1. The student submits the form, and the interface confirms the new reference. [Submission screenshot](evidence/04-student-submission.png)
2. The student expands the record and sees literal angle-bracket text and the attachment link. [Tracking screenshot](evidence/05-safe-statement-rendering.png)
3. The officer downloads and verifies the evidence and approves the application. [Officer screenshot](evidence/06-officer-review.png)
4. The student sees the persisted Approved and Verified values. [Final outcome screenshot](evidence/07-student-tracking-after-review.png)

## Part C — Updated activities and group demonstration

The [submission index](README.md) links to all seven activity write-ups and the setup files. The [WSES assessment](05-wses-assessment.md) records the scores and links to the original dashboard evidence. The [project README](../README.md) explains local launch, setup and repeat verification.

| Member | Assignment demonstrated | Evidence to review during the individual demonstration |
|---|---|---|
| Muhammad Uzair (23F-3032) | Show the form and explain client/server validation, reference allocation and attachment persistence. | Submit one valid application and describe S06, S07, S09 and S13. |
| Ikram Ali (23F-3064) | Show tracking and officer review, and explain the role checks, owner-filtered reads, data minimization and decision updates. | Retrieve the same reference, review its document and describe S03, S04 and S10–S12. |

The assignments are taken from the existing repository. The recorded runs are automated local verification. Each group member must confirm their personal contributions and complete the instructor-required individual demonstration and joint validation.

The application checks file format indicators and size, and its officer verification is manual. The submission uses a local coursework environment with synthetic data. Activity numbering follows the attached Final Activity 8 sheet.
