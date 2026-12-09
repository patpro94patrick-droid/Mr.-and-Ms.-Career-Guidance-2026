MR. AND MS. CAREER GUIDANCE 2026 — MERGED SIX-JUDGE SPARK EDITION

MERGED VERSION NOTE
This edition keeps the working six-judge Spark-plan scoring and publishing logic, while retaining the updated visual theme and responsive layout from the latest uploaded project. The latest uploaded project used a different four-judge scoring data model; its incompatible scoring JavaScript and database rules are intentionally not used. The updated styling is retained, together with the six-judge scoring-grid styles.

This package updates the supplied static Firebase web app while retaining its visual theme, header/navigation, font treatment, background animation files, and profile-photo support. Candidate rosters, judge UIDs, and criteria start blank so the event administrator can enter the correct data.

NEW JUDGING STRUCTURE
- One administrator account.
- Six individual judge accounts.
- Judges 1–3 are permanently assigned to Mr. Career Guidance.
- Judges 4–6 are permanently assigned to Ms. Career Guidance.
- A judge sees only the candidate roster for their assigned division.
- Each judge scores every active candidate in both award categories in one scoring sheet. Only the criteria assigned to that judge are displayed.
- Each judge submits the entire sheet once using SUBMIT ALL SCORES.
- The browser saves an unfinished draft locally on that device. A submitted sheet is stored in Firebase and locked.
- Only the administrator can reopen a submitted sheet.

CRITERIA SETUP
- The clean package does not prefill criterion names, descriptions, maximum points, or assignments.
- The administrator enters the five official criteria for each award using the event organizers' approved scoring guide.
- Each award's criterion maximums must total exactly 100 points.
- The default judge allocation is 2 criteria for Judge 1, 2 for Judge 2, and 1 for Judge 3 in each division. The administrator may reassign criteria while keeping this 2 / 2 / 1 distribution.

TALLY METHODOLOGY
- Each judge scores both 100-point awards for every active candidate in their division.
- Once all three judges submit, each award score is the sum of the five assigned criterion scores (maximum 100). During provisional judging, the app normalizes earned points against the maximum points actually submitted so far, producing a provisional score out of 100.
- The division Top 5 is calculated separately for Mr. and Ms. by averaging the available normalized award scores (maximum 100). Once both awards are fully scored, this is the average of the two 100-point award totals.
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
- Realtime Database rules validate division, account ownership, one-time submission, candidate eligibility, both award categories, criterion ownership, numeric values, and criterion maximums. The browser checks that every active candidate and assigned criterion is completed; Realtime Database Rules do not provide a child-count method to independently prove full-sheet completeness.
- Candidate roster or eligibility changes clear the affected division's submissions because every sheet must cover the same active candidate list. The administrator is warned before roster edits; disqualification and removal explicitly clear that division's submissions.
- The public leaderboard reads only sanitized publicResults. Raw privateSubmissions are readable only by the administrator and the matching judge. On the free Spark plan, keep the administrator dashboard signed in and open during judging: it watches privateSubmissions and publishes sanitized publicResults from the admin browser. No Cloud Functions or Blaze billing are used.
- Firebase client configuration is not a secret. Never place account passwords or service-account keys in this project.

ACCOUNT CREATION LIMITATION
The static browser app does not create Firebase Authentication users. Create the six judge users and the admin user in Firebase Authentication (Email/Password), then use the Admin page to save the six judge UIDs and assign their divisions. Admin account role is assigned once in Realtime Database by the project owner. Keep the administrator dashboard open during the event so it can publish publicResults from private submissions. This workflow does not require Cloud Functions or Blaze billing.

FILES
- index.html: app shell and Firebase SDK imports
- app.js: six-judge scoring, account routing, leaderboards, Top 5, candidate/admin controls
- The administrator browser performs score consolidation and publishes sanitized public leaderboard results on the Spark plan
- firebase.json: Firebase CLI rules-file mapping (optional for GitHub Pages deployment)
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
The Admin dashboard starts with six blank Firebase Authentication UID fields. Enter the six UIDs and click Save judge assignments to write the role records to Realtime Database. The first three judges are assigned to Mr. Career Guidance; the last three are assigned to Ms. Career Guidance.


CLEAN TEST SETUP
This package contains no sample candidate records, judge UIDs, demo scores, or test fixtures. Enter the six judge names and UIDs, candidate rosters, and all award criteria yourself in the Admin dashboard. The criteria editor provides five blank rows per award; enter names, maximum points (total 100 per award), descriptions, and judge assignments. The tests/ folder has been removed from this deployment package.
