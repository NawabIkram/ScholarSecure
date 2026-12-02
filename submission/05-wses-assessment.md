# Development Activity 5 — WSES assessment

Open **Exposure assessment** on the homepage, or visit `/assessment`. The dashboard calculates each score and displays the factors and rank. Its formula follows the course example with weights of 2 for accessibility, 3 for data sensitivity, 2 for past incidents and 1 for complexity.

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

Sign-in and sessions score **(5 × 2) + (5 × 3) + (1 × 2) + (5 × 1) = 32**. Documents score **(3 × 2) + (5 × 3) + (1 × 2) + (5 × 1) = 28**. The highest-ranked components handle authentication and confidential evidence. The ratings reflect the current design and are qualitative coursework judgments.

[WSES dashboard screenshot](evidence/01-wses-dashboard.png) · [B01 navigation and score check](evidence/browser-tests.txt)
