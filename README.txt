MR. AND MS. CAREER GUIDANCE 2026 — SIX-JUDGE SCORING SYSTEM

This package updates the supplied static Firebase web app while retaining its existing visual theme, header/navigation, font treatment, background animation files, candidate lists, profile-photo support, and two official award criteria sets.

NEW JUDGING STRUCTURE
- One administrator account.
- Six individual judge accounts.
- Judges 1–3 are permanently assigned to Mr. Career Guidance.
- Judges 4–6 are permanently assigned to Ms. Career Guidance.
- A judge sees only the candidate roster for their assigned division.
- Each judge scores every active candidate in both award categories in one scoring sheet. All five criteria are visible, but only the criteria assigned to that judge are editable.
- Each judge submits the entire sheet once using SUBMIT ALL SCORES.
- The browser saves an unfinished draft locally on that device. A submitted sheet is stored in Firebase and locked.
- Only the administrator can reopen a submitted sheet.

OFFICIAL CRITERIA PRESERVED FROM THE EXISTING app.js
BEST IN PRODUCTION NUMBER — 100 POINTS
- Dance Performance and Execution — 30
- Stage Presence and Projection — 25
- Candidate Introduction and Delivery — 20
- Deportment and Bearing — 15
- Overall Presentation — 10

BEST IN PROFESSIONAL WEAR — 100 POINTS
- Accuracy and Relevance of Profession — 25
- Costume and Professional Attire — 25
- Props and Accessories — 15
- Creativity and Presentation — 20
- Bearing, Confidence, and Deportment — 15

The source ZIP did not contain the CRITERIA.docx referenced by its old README. The criteria above were taken from the constants embedded in the supplied app.js. No replacement criteria were invented. The original four-judge assignment model distributed five criteria as 2 / 1 / 1 / 1. To preserve its additive 100-point calculation with three judges per division, the default assignment is 2 / 2 / 1. The administrator can reassign criteria, but each award must retain exactly two criteria for Judge 1, two for Judge 2, and one for Judge 3.

TALLY METHODOLOGY
- Each judge scores both 100-point awards for every active candidate in their division.
- The award leaderboard adds the points awarded across the three judges' assigned criteria (maximum 100). Each criterion is assigned to exactly one judge, so no criterion is double-counted.
- The division Top 5 is calculated separately for Mr. and Ms. using the combined points across both awards divided by two (maximum 100).
- Standings are provisional until all three judges in that division have submitted their complete sheet. They then become final.
- Ties use competition ranking: 1, 1, 3. If a tie occurs at the fifth-place cutoff, all candidates tied at that cutoff are included so no tied candidate is silently excluded; the finalist count may therefore exceed five.
- The two division leaderboards and Top 5 selections never combine candidates across divisions.

FIREBASE DATA STRUCTURE
- roles/{uid}: { role: "admin" } or { role: "judge", division: "mr"|"ms", judgeIndex: 0..5, divisionJudgeIndex: 0..2 }
- cfg/judges: six judge display names, UIDs, and division assignments
- cfg/mr and cfg/ms: candidate maps keyed by candidate ID (e.g. c1)
- cfg/criteria: official criterion names, descriptions, maximum points, and division-local judge assignment
- cfg/activeCounts/{mr|ms}: number of eligible candidates in each division
- privateSubmissions/{division}/{judgeUid}: one complete scoring sheet; readable only by the administrator and that judge
- publicResults/{division}: sanitized aggregate leaderboard and Top 5 data written by the signed-in administrator dashboard (Spark-plan workflow)
- show: public display visibility toggle; the administrator dashboard removes publicResults while scores are hidden and rebuilds them when shown. Rules permit publicResults reads only while scores are shown (admins retain access).

SECURITY NOTES
- A judge can create only their own first submission and only under their assigned division. Realtime Database Rules do not expose a child-count method, so the browser enforces complete-sheet submission; rules validate every submitted score and its assigned criterion, range, candidate, and division.
- A submitted sheet cannot be edited by that judge. The administrator can reopen it by removing that judge's submission node.
- Realtime Database rules validate division, account ownership, one-time submission, all active candidate entries, both award categories, the assigned criteria for that judge, numeric values, and criterion maximums.
- Candidate roster or eligibility changes clear the affected division's submissions because every sheet must cover the same active candidate list. The administrator is warned before roster edits; disqualification and removal explicitly clear that division's submissions.
- The public leaderboard reads only sanitized publicResults. Raw privateSubmissions are readable only by the administrator and the matching judge. On the free Spark plan, keep the administrator dashboard signed in and open during judging: it watches privateSubmissions and publishes sanitized publicResults from the admin browser. No Cloud Functions or Blaze billing are used.
- Firebase client configuration is not a secret. Never place account passwords or service-account keys in this project.

ACCOUNT CREATION LIMITATION
The static browser app does not create Firebase Authentication users. Create the six judge users and the admin user in Firebase Authentication (Email/Password), then use the Admin page to save the six judge UIDs and assign their divisions. Admin account role is assigned once in Realtime Database by the project owner. Keep the administrator dashboard open during the event so it can publish publicResults from private submissions. This workflow does not require Cloud Functions or Blaze billing.

FILES
- index.html: app shell and Firebase SDK imports
- app.js: six-judge scoring, account routing, leaderboards, Top 5, candidate/admin controls
- The administrator browser performs score consolidation and publishes sanitized public leaderboard results on the Spark plan
- firebase.json and .firebaserc: Firebase Hosting / Database configuration
- tests/: local smoke tests for scoring completeness and score validation
- TEST-REPORT.txt: verified checks and unverified live Firebase tests
- .gitignore: excludes generated Firebase and Node dependency folders
- styles.css / animations.css: retained theme plus responsive scoring-sheet styling
- firebase-config.js: existing Firebase Web App configuration
- database.rules.json: updated Realtime Database rules
- storage.rules: profile-photo upload rules
- SETUP-INSTRUCTIONS.txt: complete Firebase setup
- GITHUB-SETUP.txt: deployment steps
- LIVE-SCORES-UPDATE.txt: leaderboard behavior and operational notes

ROUTES
- Public leaderboard: #/
- Judge sign-in: #/judge
- Admin sign-in: #/admin

BACKUP AND MIGRATION
Back up the Realtime Database before deploying. The old project used four judge indexes and per-candidate score/submission nodes. The new project uses six division-specific judge roles and one submission node per judge. Old score records are not automatically converted because their four-judge criterion assignments do not map safely to the new three-judge-per-division scoring method. Keep the backup for historical reference.

JUDGE UID CONFIGURATION
The Admin dashboard pre-fills the six Firebase Authentication UIDs supplied for this project, in the order Judge 1 through Judge 6. Verify the mapping and click Save judge assignments to write the role records to Realtime Database. The first three judges are assigned to Mr. Career Guidance; the last three are assigned to Ms. Career Guidance.
