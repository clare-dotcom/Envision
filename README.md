# Envision – Savings Goal Tracker

COP 5818 Final Project · Team 8 (individual) · Clare-Anandra Hamissi
Repository: https://github.com/clare-dotcom/Envision

Envision helps students and young adults set savings goals, record contributions, and see their progress. Each goal can carry a short "why I'm saving" note as a personal reminder.

## Essential features

1. **Create savings goals** – name, target amount, and an optional reason.
2. **Record contributions** – add a contribution to any goal.
3. **Track progress** – total saved, remaining balance, and percent complete, calculated by the server from stored contributions.
4. **Savings dashboard** – overall summary, goal cards with progress bars, and a details view with contribution history.

## Prerequisites

- Node.js **22.13 or newer** (tested with Node 22.23) and npm. Check with `node -v`.
- No other software is needed. The app uses Node's built-in SQLite module (`node:sqlite`), so there is no database to install.
- Node prints `ExperimentalWarning: SQLite is an experimental feature` when the app starts. This is normal and does not affect the app.

## Installation

```bash
cd envision
npm install
```

## Database initialization and sample data

The database file is `data/envision.db`. It is created automatically, with the tables from `schema.sql`, the first time the app or the seed script runs.

To start with a **clean sample database** (this deletes all goals and contributions, then loads the fictional data below):

```bash
npm run seed
```

Fictional sample data (USD):

| ID | Goal | Target | Contributions | Expected saved / remaining / progress |
|----|------|--------|---------------|----------------------------------------|
| 1 | Graduation Trip | $2,000.00 | $250.00 (Nov 3), $150.00 (Nov 17) | $400.00 / $1,600.00 / 20% |
| 2 | New Laptop | $1,500.00 | $333.33 (Nov 5), $100.10 (Nov 19) | $433.43 / $1,066.57 / 28% |
| 3 | First Car | $5,000.00 | none | $0.00 / $5,000.00 / 0% |

## Start the application

```bash
npm start
```

Open **http://localhost:3000** in a browser. The API is at `http://localhost:3000/api`.
To use another port: `PORT=4000 npm start` (macOS/Linux). No `.env` file is required.
Stop the server with `Ctrl + C`.

## API endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /api/goals | All goals with saved, remaining, and percent |
| POST | /api/goals | Create a goal `{ name, target, whyNote }` |
| GET | /api/goals/:id | One goal with its progress (404 if missing) |
| GET | /api/goals/:id/contributions | Contribution history for a goal, newest first |
| POST | /api/goals/:id/contributions | Record a contribution `{ amount }` |
| GET | /api/summary | Totals across all goals |

## Money and rounding rules

- Amounts are stored as **integer cents** (`$12.50` → `1250`). The server converts the typed text to cents without decimal math.
- Allowed amounts: $0.01 to $1,000,000.00, at most two decimal places.
- Total saved = sum of a goal's contributions. Remaining = max(0, target − saved).
- Progress % = (saved × 100 ÷ target), **rounded down** to a whole number, so a goal never shows 100% before it is reached. The progress bar stops at 100%, but the percent can go above 100% if a goal is passed.

## How to repeat the tests

1. `npm run seed`, then `npm start`, then open http://localhost:3000.
2. Follow tests T1–T8 in order (full results are in the final report):

| Test | Steps | Expected result |
|------|-------|-----------------|
| T1 | Create goal "Emergency Fund", target `1000`. Click View details, add `250`, then `150`. | $400.00 saved, $600.00 remaining, 40%. Goal and both contributions appear. |
| T2 | View details for Graduation Trip and New Laptop. | $400.00 / $1,600.00 / 20% and $433.43 / $1,066.57 / 28%. |
| T3 | Create a goal with an empty name and target `500`. Then name "Concert Tickets" with empty target. | "Goal name is required." / "Target amount is required." No goal added. |
| T4 | On New Laptop add `-50`, `0`, then `12.345`. | Each rejected with a message; totals unchanged; typed value stays in the box. |
| T5 | Create "Dream Home" with `1000000.01`, then `1000000.00`. Add `0.01` to it. | First rejected, second accepted, $0.01 accepted. |
| T6 | View details for First Car. Visit http://localhost:3000/api/goals/999. | "No contributions yet." / `404 {"error":"Goal not found."}` |
| T7 | On Emergency Fund add `700`. | $1,100.00 saved, $0.00 remaining, 110%, bar full, "Goal reached". |
| T8 | Note the summary. Stop the server (`Ctrl + C`), run `npm start`, reload. | Same goals and totals: $1,933.44 saved, 5 goals, 1 reached. |

## Project structure

```
envision/
  server.js        express api (routes, validation, calculations)
  db.js            opens data/envision.db and creates tables
  schema.sql       table definitions
  seed.js          loads the fictional sample data
  public/          index.html, styles.css, app.js (the browser side)
  data/            sqlite file (created automatically, not in git)
```

## Known limitations

- No login: everyone who opens the app sees the same goals (single user, local use).
- Goals and contributions cannot be edited or deleted in the interface (use `npm run seed` to reset).
- Image uploads from the proposal were not built; the optional "why I'm saving" note replaces them.
- Contribution dates are set by the server (UTC) when saved; the user cannot pick a date.
- One currency (USD) only. All data is fictional.
