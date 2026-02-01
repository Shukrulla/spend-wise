# Personal Finance Tracker — PWA Project Specs

## Tech Stack
- **HTML, CSS, JavaScript** (no frameworks)
- **Tailwind CSS 3.4** via CDN (`https://cdn.tailwindcss.com`)
- **IndexedDB** for all local data storage
- **Service Worker** for offline support and caching
- No build tools, no bundlers, no libraries

---

## Project Structure
```
project/
├── index.html
├── manifest.json
├── sw.js
├── js/
│   ├── app.js
│   ├── db.js
│   ├── dashboard.js
│   ├── transactions.js
│   ├── budgets.js
│   ├── notifications.js
│   └── vibration.js
├── assets/
│   └── icons/
│       ├── icon-192.png
│       └── icon-512.png
└── README.md
```

---

## manifest.json
- `name`: "Finance Tracker"
- `short_name`: "FinTrack"
- `start_url`: "./index.html"
- `display`: "standalone"
- `theme_color`: "#1e293b"
- `background_color`: "#0f172a"
- Icons: 192x192 and 512x512, purpose `any maskable`

---

## IndexedDB Schema (`db.js`)

**Database name:** `fintrack_db` | **Version:** 1

### Object Stores:

**`transactions`** — keyPath: `id` (auto-increment)
| Field      | Type   | Notes                          |
|------------|--------|--------------------------------|
| id         | number | auto-increment primary key     |
| amount     | number | positive value always          |
| type       | string | `"income"` or `"expense"`      |
| category   | string | see categories below           |
| note       | string | optional short description     |
| date       | string | ISO format `YYYY-MM-DD`        |

**`budgets`** — keyPath: `category`
| Field    | Type   | Notes                                  |
|----------|--------|----------------------------------------|
| category | string | primary key, matches expense categories|
| limit    | number | monthly spending limit                 |

### Categories (fixed list used across app):
`Food`, `Transport`, `Entertainment`, `Shopping`, `Bills`, `Health`, `Other`

### `db.js` must export these functions:
```
initDB()                          → returns Promise, opens/creates DB
addTransaction(transaction)      → returns Promise<id>
getAllTransactions()              → returns Promise<Transaction[]>
deleteTransaction(id)             → returns Promise
updateTransaction(id, data)       → returns Promise
setBudget(category, limit)        → returns Promise
getAllBudgets()                   → returns Promise<Budget[]>
```

---

## Service Worker (`sw.js`)

### Cache Names:
- `STATIC_CACHE` = `"fintrack-static-v1"` — app shell files
- `DYNAMIC_CACHE` = `"fintrack-dynamic-v1"` — external resources (Tailwind CDN)

### Install Event:
Pre-cache these files into `STATIC_CACHE`:
- `./index.html`
- `./js/app.js`
- `./js/db.js`
- `./js/dashboard.js`
- `./js/transactions.js`
- `./js/budgets.js`
- `./js/notifications.js`
- `./js/vibration.js`
- `./manifest.json`
- `./assets/icons/icon-192.png`
- `./assets/icons/icon-512.png`

Call `self.skipWaiting()`.

### Activate Event:
Delete any old caches not matching current `STATIC_CACHE` or `DYNAMIC_CACHE` names.
Call `clients.claim()`.

### Fetch Event Strategy:
| Request Type | Strategy |
|---|---|
| Same-origin static files | **Cache-first** — check cache, fall back to network, store in `STATIC_CACHE` |
| CDN requests (tailwindcss.com) | **Network-first** — try network, fall back to cache, store successful responses in `DYNAMIC_CACHE` |
| Everything else | **Network-first with cache fallback** |

---

## index.html

### Structure:
```html
<head>
  <!-- meta viewport, theme-color, manifest link -->
  <!-- Tailwind CDN script tag -->
</head>
<body>
  <!-- Offline Banner (hidden by default, shown via JS) -->
  <div id="offline-banner">You are offline. All features still work.</div>

  <!-- Bottom Navigation Bar (always visible) -->
  <nav id="bottom-nav">
    <!-- 3 buttons: Dashboard, Transactions, Budgets -->
    <!-- Active state managed via JS -->
  </nav>

  <!-- View Containers (only one visible at a time) -->
  <div id="view-dashboard"></div>
  <div id="view-transactions"></div>
  <div id="view-budgets"></div>

  <!-- Scripts (defer, in order) -->
  <script src="js/db.js" defer></script>
  <script src="js/vibration.js" defer></script>
  <script src="js/notifications.js" defer></script>
  <script src="js/dashboard.js" defer></script>
  <script src="js/transactions.js" defer></script>
  <script src="js/budgets.js" defer></script>
  <script src="js/app.js" defer></script>
</body>
```

### Offline Detection:
- On load: if `!navigator.onLine`, show `#offline-banner`
- Listen to `window.addEventListener('online')` and `window.addEventListener('offline')` to toggle banner

---

## app.js — Routing & Init

- Registers the Service Worker (`sw.js`)
- On load: calls `initDB()`, then renders the default view (Dashboard)
- Manages view switching: hides all view containers, shows the selected one, updates nav active state
- Calls each view's render function when switching to it:
  - `renderDashboard()`
  - `renderTransactions()`
  - `renderBudgets()`

---

## View 1 — Dashboard (`dashboard.js`)

### `renderDashboard()`:
1. Fetch all transactions and all budgets from IndexedDB
2. Calculate and display 3 summary cards:
   - **Total Income** — sum of all transactions where `type === "income"` for current month
   - **Total Expenses** — sum of all transactions where `type === "expense"` for current month
   - **Balance** — income minus expenses
3. Draw a **pie/donut chart using Canvas API** showing expense breakdown by category for current month
4. Show a recent transactions list (last 5 entries, newest first)

### Chart:
- Use a `<canvas>` element
- Draw segments manually using `ctx.arc()` and `beginPath()`
- Include a simple legend below the canvas matching segment colors to categories
- Use a fixed color palette mapped to categories

---

## View 2 — Transactions (`transactions.js`)

### `renderTransactions()`:
1. Fetch all transactions from IndexedDB
2. Render an "Add Transaction" form with fields:
   - Amount (number input)
   - Type (toggle or select: Income / Expense)
   - Category (select dropdown — only show if type is Expense)
   - Note (text input, optional)
   - Date (date input, defaults to today)
   - Submit button
3. On submit:
   - Validate: amount > 0, type selected, category selected if expense
   - Call `addTransaction()`
   - Trigger `vibration.vibrate()`
   - Re-render the transaction list
4. Render a scrollable list of all transactions sorted by date (newest first), each showing:
   - Amount (colored green for income, red for expense)
   - Category + Note
   - Date
   - Delete button
5. On delete:
   - Call `deleteTransaction(id)`
   - Trigger `vibration.vibrate()`
   - Re-render the list
6. After any add/delete, call `checkBudgetAlerts()` from `notifications.js`

---

## View 3 — Budgets (`budgets.js`)

### `renderBudgets()`:
1. Fetch all budgets and all transactions from IndexedDB
2. For each category in the fixed category list, render a budget row:
   - Category name
   - Progress bar showing: `(spent this month / budget limit) * 100`%
   - Text showing `spent / limit`
   - If no budget is set, show "No limit set"
   - An "Edit" button that reveals an inline input to set/update the limit
3. On saving a budget limit:
   - Call `setBudget(category, limit)`
   - Trigger `vibration.vibrate()`
   - Re-render the budget rows
4. Progress bar colors:
   - Green if under 60%
   - Yellow if 60–80%
   - Red if above 80%

---

## notifications.js

### On load:
- Request notification permission via `Notification.requestPermission()`
- Store the result; only send notifications if permission is `"granted"`

### `checkBudgetAlerts()`:
- Called after every transaction add/delete
- Fetch all budgets and current month's expense transactions
- For each budget category, calculate total spent
- If spent >= 80% of the limit AND a notification for this category has not already been sent this session:
  - Fire a notification: title `"Budget Alert"`, body `"{Category}: You've reached {percent}% of your limit"`
  - Mark that category as notified for this session (use a simple in-memory Set)

---

## vibration.js

### `vibrate()`:
- Checks `navigator.vibrate` exists
- Calls `navigator.vibrate(100)` — single 100ms pulse
- Export/expose the function globally for other modules to call

---

## Styling Notes (Tailwind)
- **Color scheme:** Dark theme. Base bg: `bg-slate-900`. Cards: `bg-slate-800`. Text: `text-slate-100`.
- **Layout:** Mobile-first. Single column. Bottom nav fixed at bottom. Content scrolls above it with bottom padding to avoid overlap.
- **Cards:** Rounded corners (`rounded-xl`), subtle border (`border border-slate-700`), padding `p-4`.
- **Buttons:** Primary: `bg-emerald-500 text-white`. Destructive: `bg-red-500 text-white`. Rounded full (`rounded-full` or `rounded-lg`).
- **Progress bars:** Full-width container `bg-slate-700 rounded-full h-3`, inner bar colored based on percentage.
- **Forms:** Inputs styled with `bg-slate-700 border border-slate-600 text-white rounded-lg p-2`.
- **Nav:** Fixed bottom bar with 3 icon+label buttons. Active state: `text-emerald-400`, inactive: `text-slate-500`.

---

## README.md Must Include:
- Project name and short description
- How to run (just open `index.html` or serve with any local HTTP server)
- List of features
- Native features used and how (Push Notifications, Vibration API)
- Offline behavior explanation
- Screenshots (placeholder note is fine)

---

## Deployment
- Host on **Vercel** or **Netlify** (free tier)
- Must run over **HTTPS** (both platforms do this automatically)
