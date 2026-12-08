# ClimberSys

16-week climbing strength tracker. Plain HTML/JS, no build step, zero external dependencies, fully offline once installed.

## Files

- `index.html`: page and styles
- `logic.js`: programme, exercises (form videos, cues, swaps), suggestions, data migration. No DOM; tested with `node --test tests/logic.test.js`
- `app.js`: the UI
- `sw.js`: offline cache (bump `VERSION` on every deploy)

## How it behaves (v6)

- No set days: sessions run in an order (edit it on Plan). Finishing one moves to the next; "Do a different session" lets you pick any.
- Every tap saves. The back button stays inside the app. Reopening mid-session goes straight back into it.
- Each exercise has a vetted YouTube form video, short cues, swaps for the same muscles (optionally permanent) and a next-weight suggestion based on last time plus a "reps left in the tank" check.
- Data lives in `localStorage` key `cs3`. On first run it's migrated from the previous version's `cs2_store`, which is left untouched as a fallback.

## Deploy (once, ~3 minutes)

1. New GitHub repo → push these files to the root (or a `docs/` folder):
   `index.html · logic.js · app.js · sw.js · manifest.webmanifest · icon-192.png · icon-512.png · apple-touch-icon.png`
2. Repo → Settings → Pages → deploy from branch → save.
3. Open `https://<you>.github.io/<repo>/` on your phone.

Free-tier GitHub Pages needs a **public** repo. If you'd rather keep it private, Cloudflare Pages or Netlify deploy the same folder from a private repo for free — same result. There's no build step; what's in this folder is what ships.

**Android:** Chrome will offer "Install app", or menu → Add to Home Screen.
**iPhone:** Safari → Share → Add to Home Screen (Safari specifically, and it must be done manually).

After the first load it works with no signal — the service worker serves everything from cache.

## Bring your week 1 across

Old app → Data Management → **Export Data**. New app → Plan → **Import**. It accepts the old JSON format directly: your logs, completed days, and — importantly — your programme start date come across, so it will correctly show week 2. "Heavy DB Rows" and "DB Rows" merge into one exercise history, so your phase 1 numbers follow you into phase 2.

## Shipping updates

Edit, push, and **bump `VERSION` in `sw.js`** (`cs-v6` → `cs-v7`). The whole app is cached per version, so the page and scripts always match. A new version installs in the background and the app reloads into it next time no session is open.

## Platform notes

- Timer chime needs one screen tap since page load before it's allowed to make sound (browser autoplay rules — any tap does it, including logging the set).
- Vibration works on Android only; iOS ignores `navigator.vibrate`.
- Backgrounded timers can't ring (web platform limitation) — but the end time is stored as an absolute timestamp, so returning to the app shows the correct state instantly and chimes if it expired while you were away.
- Data lives in `localStorage`; the app requests persistent storage on first tap, and installed PWAs are last in line for eviction. Export occasionally anyway — the Plan screen nags you if it's been a while.
