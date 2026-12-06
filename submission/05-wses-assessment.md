# Development Activity 5 — WSES assessment

The table records ScholarSecure’s Weighted Security Exposure Score (WSES) for grading. Its formula follows the course example with weights of 2 for accessibility, 3 for data sensitivity, 2 for past incidents and 1 for complexity. Possible totals range from 8 to 40.

Scores use **1 (low)**, **3 (medium)** and **5 (high)**. For accessibility, the scale corresponds to restricted, authenticated and public access. Data sensitivity goes from public information to credentials or personal documents. Complexity goes from static content to multi-stage checks and persistence. Available records describe development findings and contain no documented operational incidents, so the past-incident factor is set to 1 throughout.

| Rank | Component | Accessibility | Sensitivity | Past incidents | Complexity | WSES |
|---|---|---:|---:|---:|---:|---:|
| 1 | Sign-in and sessions | 5 | 5 | 1 | 5 | 32 |
| 2 | Supporting documents | 3 | 5 | 1 | 5 | 28 |
| 3 | Officer review queue | 1 | 5 | 1 | 5 | 24 |
| 4 | MongoDB persistence | 1 | 5 | 1 | 3 | 22 |
| 5 | Scholarship submission | 3 | 3 | 1 | 3 | 20 |
| 5 | Application tracking | 3 | 3 | 1 | 3 | 20 |
| 7 | Public landing page | 5 | 1 | 1 | 1 | 16 |

Sign-in and sessions score **(5 × 2) + (5 × 3) + (1 × 2) + (5 × 1) = 32**. Documents score **(3 × 2) + (5 × 3) + (1 × 2) + (5 × 1) = 28**. The highest-ranked components handle authentication and confidential evidence. The ratings reflect the design evaluated for the coursework.

The assessment covers the public sign-in entry point for passwords, JWTs and revocable sessions, as well as document uploads, access-controlled downloads and officer verification. It also covers the officer queue for personal data and decisions, student submission and tracking, MongoDB storage of password hashes, sessions and records, and public information on the landing page.

[Archived WSES dashboard screenshot](evidence/01-wses-dashboard.png) · [Original B01 navigation and score check](evidence/browser-tests.txt)
