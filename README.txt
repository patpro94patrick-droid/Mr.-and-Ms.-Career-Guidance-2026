MR. AND MS. CAREER GUIDANCE — UPDATED FIREBASE VERSION

This update adds four independent scoring configurations:
1. Mr. Career Guidance — Best in Production Number
2. Mr. Career Guidance — Best in Professional Wear
3. Ms. Career Guidance — Best in Production Number
4. Ms. Career Guidance — Best in Professional Wear

Each configuration uses the official criteria and descriptions from CRITERIA.docx. Both awards total 100 points:

BEST IN PRODUCTION NUMBER
- Dance Performance and Execution — 30 points
- Stage Presence and Projection — 25 points
- Candidate Introduction and Delivery — 20 points
- Deportment and Bearing — 15 points
- Overall Presentation — 10 points

BEST IN PROFESSIONAL WEAR
- Accuracy and Relevance of Profession — 25 points
- Costume and Professional Attire — 25 points
- Props and Accessories — 15 points
- Creativity and Presentation — 20 points
- Bearing, Confidence, and Deportment — 15 points

The administrator can choose the criterion, its assigned judge, and its maximum points in each configuration. The official point values are preselected and can be adjusted from the dropdown. Each award configuration must assign exactly two criteria to Judge 1 and one criterion each to Judges 2, 3, and 4. Judges see the descriptions and only their assigned criteria. Scores and submissions are stored independently by contestant, award, and judge.

The administrator can add contestants, upload or replace profile photos (PNG/JPG/WEBP/GIF, max 5 MB), disqualify/reinstate contestants, and permanently remove contestants and their scoring records. Document upload and attachment features have been removed.

FILES
- index.html: app page and Firebase SDKs
- app.js: Firebase login, admin settings, judge scoring, and public leaderboard
- styles.css / animations.css: visual styling and animations
- firebase-config.js: existing Firebase Web App configuration (preserved from the supplied project)
- database.rules.json: Realtime Database security rules for the new scoring data structure
- storage.rules: profile-photo-only Storage rules
- SETUP-INSTRUCTIONS.txt: deployment and role setup
- CRITERIA.docx: source document for official judging criteria and point allocations (included as a reference)

IMPORTANT
The previous app used a single shared criteria list and stored scores under scores/{category}/{contestant}/{judgeIndex}. The updated app stores scores under scores/{category}/{contestant}/{award}/{judgeIndex} and submissions under sub/{category}/{contestant}/{award}/{judgeIndex}. The old score records are not automatically converted because the previous criteria do not map safely to the two new award categories. Keep a backup of your Firebase Realtime Database before applying the update.

DEPLOY
1. Keep firebase-config.js in the project root; it contains the Firebase project configuration from the supplied project.
2. Upload/replace the project files in the root of your GitHub repository.
3. Confirm Firebase Authentication Email/Password is enabled and the administrator + four judge accounts exist.
4. Follow SETUP-INSTRUCTIONS.txt to check the /roles/{UID} records for all five accounts.
5. Publish database.rules.json in Firebase Realtime Database > Rules.
6. Publish storage.rules in Firebase Storage > Rules.
7. Open the GitHub Pages URL, sign in as administrator, and save the scoring configuration once. This creates/saves the four award configurations.
8. Test scoring with each judge account before the event.

ROUTES
- Public leaderboard: #/
- Judge sign-in: #/judge
- Admin sign-in: #/admin

The public leaderboard has an award selector so Production Number and Professional Wear standings are displayed separately.

LEADERBOARD TALLY UPDATE
- The public leaderboard now adds the actual points submitted by judges and compares them against the full configured criteria total, rather than normalizing only against the judges who have submitted so far.
- Rankings update provisionally as scores arrive and are marked FINAL when all four judges have submitted.
- If the administrator selects Hide scores, public totals and rankings are intentionally hidden; select Show scores in the Admin panel to display them.
IMPORTANT JUDGE PERMISSION FIX
The database.rules.json in this package compares the judgeIndex as a string because Firebase Realtime Database path keys are strings. Keep judgeIndex values in roles as the numbers 0, 1, 2, and 3 as documented; do not change them to one-based indexes. Publish this updated rules file in Realtime Database > Rules.
