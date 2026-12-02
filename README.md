# Mr. and Ms. Career Guidance Search: Live Leaderboard

GitHub Pages only hosts static files, so the live syncing between the 4 judges and the big screen runs on Firebase Realtime Database (free Spark plan). No server code is needed.

## How it updates
The leaderboard does not refresh on a timer. It redraws only when something changes in the database, and scores only change when a judge presses **Submit score**. When that happens, the contestant's row flashes and a short banner says which judge just scored.

## Demo mode
While `firebase-config.js` still holds the PASTE placeholders, the site runs on built-in sample data (6 Mr. and 6 Ms. contestants, 4 judges). Nothing arrives automatically: open the Judge page in the same browser tab, score a contestant, then go back to the leaderboard to see it update. Demo admin PIN is `0000`; judge PINs are `1111`, `2222`, `3333`, `4444`. Fill in the config to switch to the real live database.

## Pages
- `/` : public leaderboard (put this on the projector)
- `/#/judge` : judge sign in and scoring (one device per judge)
- `/#/admin` : contestants, criteria, judges, show/hide scores, unlock

## 1. Create the Firebase database
1. Go to https://console.firebase.google.com and click **Add project**.
2. Open **Build > Realtime Database > Create Database**. Pick the closest region (Singapore works well for the Philippines).
3. In the **Rules** tab, paste this and click **Publish**:

```json
{ "rules": { ".read": true, ".write": true } }
```

## 2. Connect the website
1. In Firebase, go to **Project settings > General > Your apps > Web (</>)** and register an app.
2. Copy the `firebaseConfig` values into `firebase-config.js`. Make sure `databaseURL` is included (copy it from the Realtime Database page if missing).

## 3. Publish on GitHub
1. Create a new repository and upload `index.html`, `firebase-config.js` and `README.md` (plus a `photos` folder if you use contestant photos).
2. Go to **Settings > Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`, and save.
3. After about a minute your site is live at `https://<username>.github.io/<repo>/`.

## 4. Set up the event
1. Open `/#/admin`. The first visit asks you to create an admin PIN.
2. Enter contestants (`number | name | photo link`), criteria with weights totaling 100, and the 4 judges with their PINs. Click **Save setup**.
   - The photo link is optional. To use photos, upload them to a `photos` folder in your repository and write the path, for example `3 | Marco Paler | photos/3.jpg`. Without a photo, the contestant's initials are shown.
3. Open `/#/judge` on each judge's device, pick their name and enter their PIN.
4. Scores show on the leaderboard as soon as each judge submits. If you want a suspense moment, press **Hide scores** in Admin before the program starts and **Show scores** at the reveal.

## How judges score
1. Choose Mr. or Ms. and tap a contestant's profile.
2. Enter 0 to 100 for each criterion. The total updates as you type.
3. Press **Submit score**. The score is locked and appears on the leaderboard.
4. Press **Next candidate** to go to the next contestant you have not scored yet, or **All contestants** to go back to the list.

## How scoring works
- Each judge gives 0 to 100 per criterion.
- Judge total = sum of (score x weight / 100).
- Contestant score = average of the totals from judges who have submitted.
- Ties share the same rank. Contestants with no scores yet are listed at the bottom without a rank.
- A submitted score is locked. Admin can unlock a single score from the status table.

## Security note
The rules above keep setup simple for a school or organization event. Judge and admin PINs are checked in the browser and are stored in the database, so anyone technical who inspects the page could read or change data. This is fine for a friendly pageant, but use a Firebase Auth based setup if you need stricter protection. Also take a manual backup score sheet to the event in case the internet drops.
