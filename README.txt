# Career Guidance Search Leaderboard

## Files included
- `index.html` — page structure and Firebase SDK imports
- `styles.css` — main visual design and layout
- `animations.css` — supplemental leaderboard animations
- `app.js` — JavaScript application logic (not Java)
- `firebase-config.example.js` — template for your Firebase web app configuration
- `database-schema.example.json` — example Realtime Database data structure
- `database.rules.json` — secure-by-default Realtime Database rules

## Run in demo mode
1. Keep `firebase-config.example.js` as a template; do not rename it to `firebase-config.js`.
2. Open `index.html` in a modern browser.
3. The app uses its built-in demo data when `firebase-config.js` is absent. Demo changes are temporary and are not shared or permanently stored.

## Connect Firebase for shared, persistent storage
1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App to the project and copy its Firebase configuration.
3. In this folder, make a copy of `firebase-config.example.js` named `firebase-config.js`.
4. Replace each placeholder with the values from your Firebase Web App configuration. Set `databaseURL` to the exact Realtime Database URL shown in Firebase.
5. Create a Realtime Database in Firebase.
6. Review `database.rules.json` and publish the rules in the Realtime Database Rules tab.
7. Host the folder on a web server (for example Firebase Hosting). Do not rely on opening the page as a local file for a multi-device event.

## Important security limitation — read before publishing
The current app uses judge/admin PIN checks in browser JavaScript. Those PINs are not a secure authentication system: someone with browser developer tools can inspect the code and database data. The included database rules require Firebase Authentication (`auth != null`), but the current app does not yet sign users in with Firebase Authentication. Therefore, the rules will block database access until Firebase Authentication is implemented and connected to the judge/admin login flow.

Do not change the rules to public read/write for a real event. Public write access could allow anyone to change contestants, scores, PINs, or submissions. For a real event, add Firebase Authentication and role-based security rules before publishing. Keep admin and judge PINs private and use unique credentials.

## Database structure
- `/cfg` — administrator PIN, criteria, judges, and contestant records
- `/scores/{category}/{contestantId}/{judgeIndex}` — submitted criterion scores
- `/sub/{category}/{contestantId}/{judgeIndex}` — submission status
- `/show` — whether public scores are visible

The app stores score submissions in Firebase Realtime Database. In demo mode, it uses in-memory sample data only.

## Notes
- The app rotates the Mr. and Ms. public leaderboard every 30 seconds.
- Score bars show the current percentage out of 100 and do not animate from zero on page refresh.
- The source uses JavaScript, not Java.
- Keep `index.html`, `styles.css`, `animations.css`, `app.js`, and your local `firebase-config.js` in the same folder.
