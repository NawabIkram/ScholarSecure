# Development Activity 6 — Secure coding implementation

| Practice | How the final implementation applies it | Verification |
|---|---|---|
| Validate sign-in | React trims email and checks required values. Express requires scalar strings, validates the email, sets a 200-character email bound and a 72-byte bcrypt input bound, and uses the same error for incorrect credentials. | B02 and S08 |
| Validate application input | Scholarship and study level use server-side allowlists. CGPA requires a decimal in range with up to two decimal places. The statement is trimmed and limited to 20–500 characters. The API handles empty, long or incorrectly typed fields and malformed JSON. | S06 and B04 |
| Safely render submitted text | The statement is displayed as a React text child on tracking and officer views. A fixture containing literal angle-bracket markup round-tripped through MongoDB. Browser inspection confirmed the text displayed literally and created no nested element. | S07 and B06 |
| Screen file selections | The form permits PDF, DOC and DOCX files up to 5 MiB and reports invalid selections. The server checks filename, size, canonical base64 and basic file signatures with entry-name checks for DOCX. Stored files download as attachments after access checks. | S09, S11 and B04 |
| Minimize browser and API data | JWT travels in an HttpOnly cookie. User profile lives in memory and older application storage keys are removed. The student serializer masks contact data and omits internal notes. Logout revokes the current session. | S05, S10, B03 and B08 |
| Integrate provided password checker | `index.html` loads the supplied `password_strength_helper.js`. The login field calls it when the value changes and displays feedback. The supplied function is unchanged. | B02 observed Weak, Moderate and Strong |

The frontend and backend lockfiles were updated in response to the npm dependency audit. The final [audit output](evidence/dependencies.txt) accompanies the application test evidence.

The attachment checks screen obvious type and size mismatches. The workflow uses manual officer review. MongoDB is the database, so SQL injection testing is inapplicable. S08 instead checked that unexpected object and reference inputs are rejected before querying MongoDB.

[API results](evidence/api-tests.txt) · [Browser results](evidence/browser-tests.txt) · [Safe rendering screenshot](evidence/05-safe-statement-rendering.png)
