MR. AND MS. CAREER GUIDANCE — UPDATED FIREBASE VERSION

This update adds four independent scoring configurations:
1. Mr. Career Guidance — Best in Production Number
2. Mr. Career Guidance — Best in Professional Wear
3. Ms. Career Guidance — Best in Production Number
4. Ms. Career Guidance — Best in Professional Wear

Each configuration has five selectable criteria. The administrator chooses each criterion, its assigned judge, and its maximum points. Each award configuration must assign exactly two criteria to Judge 1 and one criterion each to Judges 2, 3, and 4. Judges see only their assigned criteria and score the selected award separately. Scores and submissions are stored independently by contestant, award, and judge.

The administrator can add contestants, upload or replace profile photos (PNG/JPG/WEBP/GIF, max 5 MB), disqualify/reinstate contestants, and permanently remove contestants and their scoring records. Document upload and attachment features have been removed.

FILES
- index.html: app page and Firebase SDKs
- app.js: Firebase login, admin settings, judge scoring, and public leaderboard
- styles.css / animations.css: visual styling and animations
- firebase-config.js: existing Firebase Web App configuration (preserved from the supplied project)
- database.rules.json: Realtime Database security rules for the new scoring data structure
- storage.rules: profile-photo-only Storage rules
- SETUP-INSTRUCTIONS.txt: deployment and role setup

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
