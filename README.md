# Finance Tracker PWA

A minimal personal finance tracker built as a Progressive Web App with offline support and native device features.

## How to run
- Run a local server (recommended for Service Worker testing):
  - `python3 -m http.server 5173`
  - Open `http://localhost:5173`
- Or open `index.html` directly (Service Worker and manifest will be blocked by the browser).

## Features
- Dashboard with income, expenses, and balance summary
- Donut chart breakdown of monthly expenses
- Transactions CRUD with categories and notes
- Monthly budgets with progress bars and alerts
- Offline-first experience with cached assets
- Installable PWA via manifest

## Native features used
- Notifications: budget alerts when spending exceeds 80% of a limit
- Vibration API: short vibration on add/delete/save actions
- Web Share API: share monthly summary (with clipboard fallback)

## Offline behavior
- App shell is cached via Service Worker
- Offline banner appears when connection drops
- All core features work offline using IndexedDB

## Screenshots
- Add screenshots here

## Deployment
- Host on Netlify or Vercel (HTTPS required for PWA)
# spenda
