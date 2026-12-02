# Development Activity 2 — Role-based interfaces

The login API establishes the role using the matching MongoDB account. The server reloads the current role for protected requests. React uses the authenticated profile to display relevant navigation and route users to the correct interface.

| Operation | Anonymous | Student | Scholarship officer |
|---|---|---|---|
| Browse public information and WSES | Allowed | Allowed | Allowed |
| View application list | 401 | Own records only | All records in the review queue |
| Open a record or download its attachment | 401 | Own records only | Allowed for review |
| Create applications | 401 | Allowed | 403 |
| View raw contact fields and internal notes | 401 | Masked fields and no internal notes | Allowed for review |
| Record application or document decisions | 401 | 403 | Allowed |

The student dashboard links to the submission and tracking pages. Tracking supports reference, scholarship and status searches, a status filter and expandable records. The officer queue supports searches by name, reference, scholarship or status. Officers can inspect a statement and supporting document, record document verification, and approve or reject the application. React uses the server response to refresh the displayed record after a successful update.

Role and ownership rules apply at the API level. S03 checked both wrong-role mutations. S04 used distinct student records to check isolation by list and identifier. S10 checked response-level masking. B03 checked student redirection from the officer route. [API results](evidence/api-tests.txt) · [Browser results](evidence/browser-tests.txt)
