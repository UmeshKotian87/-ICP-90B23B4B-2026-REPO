# Expense Tracker with Analytics (Project 9)
React.js frontend + Chart.js visual analytics + Node/Express backend API with server-side data aggregation.

## Features
- Add, edit, delete expenses (validated on the server)
- Dashboard: total, count, average, top category, **category doughnut chart**, **daily spending line chart**, category breakdown table
- Monthly budget with progress bar (turns red when exceeded)
- **Monthly report**: yearly bar chart plus a table with total, transaction count and top category for each month
- Search, category filter, month picker, CSV export
- Demo data for the last 6 months is created on first run

## How to run
Requires **Node.js 18+** (https://nodejs.org).
```bash
cd expense-tracker
npm install
npm start
```
Open **http://localhost:3000**. (Optional: `PORT=4000 npm start`.)
No build step and no internet needed after `npm install`; React and Chart.js are served locally from `node_modules`.
To reset the data, stop the server and delete the `data/` folder.

## Architecture
- `server.js`: Express REST API + aggregation (group by category, by day, by month); data saved in `data/db.json`.
- `public/app.js`: React 18 components (hooks) using `htm` templates, so no bundler is required. A small `Cv` component wraps Chart.js.
- Change the currency symbol with the `CUR` constant in `public/app.js`.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/expenses?month=YYYY-MM&category=&q= | list/filter |
| POST / PUT / DELETE | /api/expenses, /api/expenses/:id | create / update / delete |
| GET | /api/analytics/summary?month=YYYY-MM | totals, category and daily aggregates |
| GET | /api/analytics/monthly?year=YYYY | 12-month report |
| PUT | /api/budget | set monthly budget |
| GET | /api/export?month=YYYY-MM | CSV download |

## Deploy
Render/Railway: build `npm install`, start `npm start`. Use a real database (MongoDB/PostgreSQL) for persistence, since free hosts reset local files.

## Next steps
User login, income tracking, recurring expenses, a Vite build, tests.
