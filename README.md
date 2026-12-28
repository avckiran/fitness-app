# Horizon fitness app

A small React app (plain JavaScript, Vite) for one person. It reads the fitness API that runs on the home server and shows Home, Training, Awards and Settings. Nutrition is a placeholder.

## Try it with sample data (no server needed)

```
npm install
npm run dev:mock
```

Open the address it prints. Sample data is made up and built around today's date. A "Sample data" label shows at the top while it is on.

## Run it against the real API

```
cp .env.example .env     # put your API address in VITE_API_URL
npm run dev
```

The API must allow the origin you open the app from. For `npm run dev` that is `http://localhost:5173`: set `PORTAL_DEV_ORIGIN=http://localhost:5173` in the server's `.env` and restart it. You sign in with the one API password; the app keeps a 90-day token in this browser only.

## Publish on GitHub Pages

1. Repo, Settings, Pages: set Source to **GitHub Actions**.
2. Repo, Settings, Secrets and variables, Actions, **Variables** tab: add `VITE_API_URL` = `https://<your-name>.duckdns.org/api`. This is only an address, so a variable (not a secret) is right.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes.
4. The server's `PORTAL_ORIGIN` must be `https://<github-user>.github.io` (no path).

Never put the password or any key in this repo. The page is public; the data stays behind the login.

## iPhone

Open the Pages address in Safari, Share, Add to Home Screen. Notifications on iPhone only work from the Home Screen icon: open it, go to Settings, Turn on notifications.

## Looks (themes)

Settings → Appearance has two independent choices, saved on the device: **Style** (Classic or Sporty) and **Light / Dark / Match device**.

All colours, corner sizes, heading font and the tile look are CSS variables. `src/themes/classic.css` holds the defaults; every other theme only overrides what it changes.

To add a theme:
1. Copy `src/themes/sporty.css` to `src/themes/<name>.css` and change `sporty` in the selectors to `<name>`. Edit the variables (a light block and a dark block).
2. Add one line to `STYLES` in `src/themes/index.js` (id, label, note, browser-bar colours, three swatch colours).
3. Import the CSS in `src/main.jsx`, after `sporty.css`.

It then shows up in the Settings picker on its own. Colours that carry meaning (heart-rate zones, aerobic/strength/HIIT, gold/silver/bronze) are variables too, so a theme can tune them, but keep them recognisable.

## Files

- `src/api.js`: login, token, fetch with a saved last-good copy, sample-data switch
- `src/mock/data.js`: made-up data in the same shapes as the API
- `src/screens/`: Home, Training, Awards, Settings, Nutrition, Login
  - Home's week card (Monday to Sunday) and month card have arrows: they call `GET /api/week?start=` and `GET /api/month?month=` (the server must be updated first). The first and last reachable week/month come from `bounds` in `/home`.
- `src/themes/`: one CSS file per look and the list of looks
- `src/components/`: charts, medal, plaques, toasts, top bar
- `src/lib/watcher.js`: spots new awards and celebrates with confetti and toasts
- `public/sw.js`: offline shell and push notifications
