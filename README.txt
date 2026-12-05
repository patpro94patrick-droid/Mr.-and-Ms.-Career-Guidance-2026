CAREER GUIDANCE SEARCH LEADERBOARD — FIREBASE AUTH VERSION

FILES
- index.html: page structure and Firebase SDKs
- styles.css / animations.css: visual design and animations
- app.js: application logic and Firebase Authentication
- firebase-config.js: Firebase web app configuration (replace placeholders)
- database.rules.json: role-based Realtime Database rules
- FIREBASE-ROLE-SETUP.txt: instructions for assigning your five existing accounts

IMPORTANT SECURITY
Do not put passwords, service-account private keys, or other secrets in this repository. You shared passwords in chat earlier; change those passwords in Firebase Authentication before using this project. The Firebase web config contains public app identifiers and is not a password.

SETUP
1. In Firebase Authentication, enable Email/Password and create the admin + four judge users (already done in your project).
2. In Realtime Database > Data, add /roles/{UID} records as described in FIREBASE-ROLE-SETUP.txt. The admin record is {role: admin}; judges have role: judge and judgeIndex 0, 1, 2, 3.
3. Replace the placeholders in firebase-config.js with the exact web app config. Keep databaseURL as the URL shown in your database.
4. Publish database.rules.json in Realtime Database > Rules.
5. Upload all files to the root of your GitHub repository. Keep index.html at the root.
6. Enable GitHub Pages: Repository > Settings > Pages > Deploy from a branch > main > /(root) > Save.
7. Open the Pages URL. Admin signs in at #/admin; judges sign in at #/judge.
8. Admin creates initial setup, then edits the four judge display names to match the judgeIndex order, and adds contestants and criteria.

DATABASE PATHS
/cfg, /scores, /sub, /show, /roles/{uid}. The public leaderboard can read cfg/scores/sub/show. Each signed-in account can read only its own role record. Judges can submit only to their own assigned judgeIndex and cannot resubmit unless admin unlocks their submission. Admin can manage all competition data.

This is a static web app using JavaScript (not Java). The public leaderboard does not require login.
