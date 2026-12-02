# Testing evidence

Evidence was captured on 29 November 2026 using separate local MongoDB databases for the baseline and final implementations. Browser images show synthetic records.

| File | What it shows |
|---|---|
| [Baseline API](baseline.txt) | Original status codes, exposed-field checks, seed ownership, logout state and discarded attachment |
| [Final API results](api-tests.txt) | S01–S15 with expected and actual results |
| [Browser results](browser-tests.txt) | B01–B08 through the integrated UI |
| [Database inspection](database.txt) | Hash format, TTL index, distinct seed owners and stored attachments |
| [Dependency audit](dependencies.txt) | Final npm audit output for both lockfiles |
| [Build output](build.txt) | Successful Vite production compilation |
| [01 · WSES dashboard](01-wses-dashboard.png) | Component weights, scores and final ranks |
| [02 · Unsupported file](02-unsupported-file.png) | Client rejects a text file |
| [03 · Oversized file](03-oversized-file.png) | Client rejects a PDF exceeding the limit |
| [04 · Student submission](04-student-submission.png) | New application reference and successful submission |
| [05 · Safe rendering](05-safe-statement-rendering.png) | Markup displayed literally in the student's record |
| [06 · Officer review](06-officer-review.png) | Attachment and completed document and decision updates |
| [07 · Final tracking](07-student-tracking-after-review.png) | Student sees the persisted verified and approved record |
