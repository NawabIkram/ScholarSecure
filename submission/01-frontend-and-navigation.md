# Development Activity 1 — Frontend and navigation

The original ScholarSecure prototype has been updated in the same React and Vite project. The homepage introduces the scholarship workflow. Its sections describe the workflow and security controls, link to sign-in and open the WSES dashboard. Sign-in shows a password visibility toggle, inline validation, password-strength feedback and the result of backend verification.

| Path | Access | Page and primary interaction |
|---|---|---|
| `/` | Public | Landing page with workflow, sign-in and assessment links |
| `/login` | Public | Submit credentials and continue to the matching role interface |
| `/assessment` | Public | Inspect weighted component exposures and rankings |
| `/dashboard` | Student | Search scholarships and see the latest application and total |
| `/apply` | Student | Complete the application form and optionally attach evidence |
| `/applications` | Student | Search and filter applications, expand details and download own evidence |
| `/officer` | Officer | Find submitted records, inspect evidence and record review outcomes |

`App.jsx` defines routes and the shared route guard. `Topbar.jsx` presents role-appropriate navigation and logout. An unsigned visitor opening a protected path goes to sign-in. A signed-in user who opens the other role's path goes to their own dashboard. Reloading a protected route restores the profile through the session endpoint before the route guard resolves.

**Evidence.** B01 checks home-to-assessment navigation. B02 checks direct navigation to the protected Apply page. B03 checks reload and the role guard. B05–B08 follow the two users through the main workflow. [Browser results](evidence/browser-tests.txt)
