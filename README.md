# Delivery Training

Multiplayer delivery simulation game with a React frontend and a Node.js API.

## Seasonal theme

In December (using the player's local date), the site automatically uses a green,
red, and gold Christmas theme with sleighs, present-carrying carriages, and wrapped
presents. The date is rechecked every minute, including while a game is open.
Outside December, the standard trains and parcels return. Decorative snowfall
never captures pointer events and is hidden when reduced motion is preferred.
Game rules and server data are unchanged.

## Project structure

- `.`: frontend app, shared scripts, Playwright tests
- `api/`: standalone Node API workspace with its own dependencies and tests

The repository uses npm workspaces, so running `npm install` at the root installs both frontend and API dependencies.

## Local development

Install dependencies:

```bash
npm install
```

Run frontend and API together:

```bash
npm run dev:full
```

Run only the API:

```bash
npm run dev:api
```

The API stores data in `api/data/teams.json` by default. To keep data outside the
deployment directory, set `DB_PATH` to a persistent file path when starting the
API:

```bash
DB_PATH=/var/lib/delivery-training/teams.json npm run start:api
```

The parent directory is created automatically on first use. An explicit `dbPath`
passed to `createApiApp` takes precedence over `DB_PATH`.

Run only the frontend:

```bash
npm run dev
```

To show the debugging delivery score, set `VITE_SHOW_DELIVERY_SCORE=true` when
building or running the frontend:

```bash
VITE_SHOW_DELIVERY_SCORE=true npm run build
```

## Apache deployment

Build the UI with `npm run build` and upload the contents of `dist/`, including
the hidden `.htaccess` file, to the site's document root or a subfolder. The build copies
`public/.htaccess` automatically; it serves `index.html` for `/admin`, `/stats`, and `/race`
without rewriting API requests or existing files and directories.

Apache must have `mod_rewrite` enabled and allow these directives with
`AllowOverride FileInfo` (or `AllowOverride All`) for the deployment directory.
The UI recognizes `/admin`, `/stats`, and `/race` under the deployment folder, for example
`/delivery-rails/admin`. Trailing slashes on these routes are redirected away so
relative asset URLs resolve correctly. API hosting or reverse proxy configuration
is separate; `VITE_API_BASE_URL` configures API requests, not UI routes.

## Testing

Lint all frontend, API, and test files:

```bash
npm run lint
```

Frontend unit tests:

```bash
npm run test
```

API tests:

```bash
npm run test:api
```

End-to-end tests:

```bash
npm run test:e2e
```

The browser suite uses the normal UI with the debug delivery score disabled.
Shipment assertions read persisted events from the statistics API instead.
CI also runs lint, the production build, and the frontend and API unit tests.

Train animation regressions seek to the arrival and departure boundaries at
desktop and mobile widths, including departures from horizontally scrolled lines:

```bash
npm run test:e2e -- --grep "animation boundaries"
```

Live frontend views:

- `/stats`: live team status and statistics
- `/admin`: live team counts and active-session cancellation
- `/race`: animated all-team race lanes, live shipment counts, and a score timeline.
  Polls every second while open. Rank and car position reflect shipped plus currently
  loaded parcels as a percentage of the current run's total relay workload; the
  graph counts shipped parcels (including each relay handoff). Ties share a rank.
  Each team's race resets on restart or cancellation. Reduced motion is supported.
  Failed updates show an error and retain the last successful snapshot.

All three views share navigation and show a client-side password prompt. The dummy password is
`TheConductorIsHere`; it is intentionally stored in the frontend JavaScript and
does not provide real security.

## API endpoints

The API is mounted under the configured `BASE_PATH` when one is set:

- `GET /api/health`: health check
- `POST /api/teams`: create a team
- `POST /api/teams/join`: join or rejoin a team
- `GET /api/teams/:teamCode`: fetch a team
- `POST /api/teams/:teamCode/start`: start a game as the host
- `POST /api/teams/:teamCode/load`: load a parcel
- `POST /api/teams/:teamCode/play`: ship a line
- `POST /api/teams/:teamCode/restart`: restart a completed game
- `GET /api/teams/:teamCode/stats`: fetch team statistics
- `GET /api/data`: return the complete stored data set for reporting
- `GET /api/admin/overview`: return team counts and live team details
- `POST /api/admin/teams/:teamCode/cancel`: cancel an active team session
- `GET /report` or `GET /report.html`: serve the reporting page

The admin endpoints currently have no server-side authentication. The browser
password is only a convenience gate for trusted deployments.

`test:e2e` starts a local API and local Vite server through Playwright `webServer` before running tests. This is the same behavior used in CI.

Run everything:

```bash
npm run test:all
```

Close and discard an unfinished game for a team:

```bash
npm --workspace api run close-game -- TEAMCODE
```

The command uses `api/data/teams.json`. Set `DB_PATH` or pass `--db <path>` to target another data file.
