# Development Activity 3 — Modules and integration

| Existing assignment | Final implementation | Main verification |
|---|---|---|
| Muhammad Uzair (23F-3032), scholarship application submission | The Apply form calls `POST /api/applications`. Express checks the student's role, validates fields and screens an optional document. An atomic MongoDB counter allocates the reference. The record and attachment are inserted together. | S06, S07, S09, S13 and B04–B05 |
| Ikram Ali (23F-3064), application tracking and officer decisions | The Track page reads the student's records through `GET /api/applications` and supports search, filtering and details. The officer queue reads records for review, downloads evidence and uses separate PATCH routes for document review and application decisions. | S03–S04, S10–S12, S15 and B06–B08 |

The application reference returned by the submission form is the lookup key across the two views. The database keeps a common application state, with separate fields for the scholarship decision and document review. A workflow demonstrated in the browser submitted a document, located it by reference, marked it Verified and Approved as the officer and confirmed both values when signed back in as a student.

Submission validates scholarship and study level against known values, accepts decimal CGPA from 0–4, and trims a required 20–500 character statement. Tracking restricts search length and displays statements using React text rendering. Protected reads enforce ownership in the query. The documented project scope uses creation, retrieval and officer updates. Student record deletion and edits after submission are outside the established workflow.

[Student submission](evidence/04-student-submission.png) · [Review outcome](evidence/07-student-tracking-after-review.png)
