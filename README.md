# SuDu AI · Production Order Dashboard

Production coordinators can create POs, see which jobs are most urgent, and track work from **Pending** through **In Progress** to **Completed**. Table and Kanban share the same records. The summary counts exclude archived orders.

## Live demo

[Open the production order dashboard](https://sudu-orders-demo.coyshark11.chatgpt.site) and sign in as **operator** with the demo password shared separately. Use sample data only. Each browser has an isolated workspace that expires after seven days of inactivity. Changing the demo password applies only to that workspace.

### Try a complete order workflow

1. Select **New order**, enter a product and quantity, and choose **Today (UTC)**. The confirmation toast shows the assigned PO number. Search for that number to find the same order in any view.
2. In **Kanban**, drag the card to **In Progress** or use its status selector. Return to **Table** to verify the change.
3. Open **Order actions → Edit order**. Change the quantity or due date, then check the updated priority. The info icon beside **AI Priority** explains the score.
4. Select **Archive order** and check that the active total drops by one. Go to **Archived → Order actions → Restore order** to return the PO to its previous status.

The live demo runs on a Cloudflare Worker with a D1 database and separate demo credentials. The local project below uses Express and SQLite. Local credentials and order records stay on your machine.

## Run locally

Use Node.js 24 LTS (24.15 or newer) and npm. The prototype was tested with Node 22.19 on Windows. Use a recent Node release to avoid engine warnings from transitive tooling. Start in the repository root.

1. Install the API and initialize SQLite with ten sample orders.

   ```sh
   cd backend
   npm ci
   npm run setup
   npm run seed
   npm run dev
   ```

2. In a second terminal at the repository root, start the dashboard.

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

3. Open [the dashboard](http://localhost:5173). For the first sign-in, use **operator** with the password generated in `backend/.env` (the value after `DASHBOARD_PASSWORD=`). Select **New order**, enter a product, whole-unit quantity and due date, then select **Create order**. Use **Start** and **Complete** to advance work. Refresh retrieves changes from other sessions.

The server creates `backend/db/orders.sqlite` and applies `schema.sql` on startup. Seeding runs in a transaction and skips populated databases. Dates are relative to seed time. For a blank database, omit the seed step on first use. The API binds to 127.0.0.1 on port 3000. Vite proxies `/api` to that address. If changing `PORT`, update the proxy target in `frontend/vite.config.js`. Set `FRONTEND_ORIGIN` to change the allowed browser origin for direct API calls (default `http://localhost:5173`). Serve the built frontend with a same-origin reverse proxy for `/api`.

## Working with production orders

Table and Archived show eight orders per page. Select a numbered button to jump directly to a page. On smaller screens or when there are more than seven pages, use **Go to page** to select any page. Search, sorting, and status filters reset the results to page one. Hover over or focus the info icon beside **AI Priority** to see how urgency is estimated. Tap the icon on mobile. Press Escape or tap outside to close the tooltip.

Choose **Kanban** in the toolbar to see all matching orders grouped by status. Drag an order to a different column or use the status selector on its card. Each change saves through the same API as the table. If saving fails, the original status stays in place and an error appears. Search and sorting work in both views. Switching to Kanban clears the table status filter so every destination is available.

After the API confirms an order change, a five-second toast shows the order ID, product name and action. This covers creation, status changes in Table and Kanban, edits, archiving, restoring and permanent deletion. New confirmations replace the previous toast. Hover or focus the notification to pause dismissal. Use its close button to dismiss it immediately.

### Edit, archive, restore and delete

Open **Order actions** (the three dots) beside an order in Table or on its Kanban card. **Edit order** lets you change the product name, quantity, status and due date. The ID stays fixed. Changing the quantity or due date recalculates priority. An existing overdue date can stay as-is.

**Archive order** removes the PO from Table, Kanban and the summary counts. Open **Archived** to search for it and choose **Restore order** to return it to the same status. Archived orders must be restored before editing.

**Delete order** opens a confirmation with the PO number, product and quantity. **Cancel** leaves it intact. **Delete permanently** removes the record and cannot be undone. Use Archive when you may need to recover the order.

On first API startup after this upgrade, SQLite migrates existing orders in a transaction. Original IDs, status and sign-in settings are retained. Back up the SQLite file before upgrading a populated installation.

## Architecture

```text
Vue 3 components → Pinia ordersStore → fetch /api/orders
                                           ↓
                         Session check → routes → controllers → validators
                                           ↓
                                    Orders service → SQLite
                                           ↓
                               Priority calculation
```

Vue's Composition API keeps table display and modal validation in small components. Pinia owns network requests, feedback, and confirmed records so the summary and table update together. Vite provides the dev proxy and production bundle. Express handles HTTP routing and centralized errors while the service owns persistence and scoring. SQLite provides constraints, transactional seeding and a local file with minimal operational setup. The app factory accepts an injected database so tests can run in isolation.

This MVP assumes one tenant and one trusted operations team. A single operator account has read and write access to all orders. Clients see a snapshot and refresh manually. Writes are serialized in the UI, and concurrent clients use last-write-wins status updates.

## Authentication

Run `npm run setup` once inside `backend`. It generates a random password for the **operator** account and writes it to the ignored `backend/.env` file. Running setup again preserves an existing file. If you already have a backend environment file, add a strong, unique `DASHBOARD_PASSWORD` of at least 16 characters. The API requires this initial password until the first password change. Keep the file private and out of version control.

Sign in through the dashboard. The browser sends the session cookie to `/api` automatically. Select **Sign out** in the header to revoke the current session. Each session lasts eight hours from login. Restarting the API clears all sessions. A request with an expired session returns 401 and the dashboard clears local orders and shows the sign-in form.

### Change the operator password

1. Sign in as **operator**. Select **Change password** in the header (the key icon on mobile).
2. Enter the current password, then enter and confirm a different password of 8–128 characters.
3. Select **Save password**. All sessions end immediately. Sign in again with the new password.

The API stores a random salt and a scrypt hash in the single-row `operator_password` table inside the orders database. Once that row exists, it takes precedence over `DASHBOARD_PASSWORD` on every restart. Editing the environment file will no longer change the login. Keep the SQLite file private and include it in protected backups. A fresh database uses the initial password again.

### API clients

| Request | Body | Result |
| --- | --- | --- |
| POST /api/login | JSON with `username` set to `operator` and `password` set to the configured secret | 204 with a session cookie. Invalid credentials return 401. |
| GET, POST, PATCH or DELETE /api/orders and its subpaths | Send the session cookie with each request | Missing, expired or revoked sessions return 401. |
| POST /api/change-password | Session cookie and JSON with currentPassword and newPassword | 204 revokes all sessions. Missing or expired sessions return 401, an incorrect current password returns 403, and invalid passwords or repeating the current password return 400. |
| POST /api/logout | Send the session cookie and an empty JSON object `{}` | 204, revokes the session and expires the browser cookie. |

Use `Content-Type: application/json` on POST and PATCH. Login and password changes share a limit of ten failed attempts per IP per 15 minutes. Further attempts return 429. The command-line example below uses the initial password from the environment file. After changing it, supply the current password through a secure environment variable instead.

```sh
node --env-file=.env --input-type=module -e "
  const api = 'http://127.0.0.1:3000/api'
  const headers = { 'Content-Type': 'application/json' }
  const body = JSON.stringify({ username: 'operator', password: process.env.DASHBOARD_PASSWORD })
  const login = await fetch(api + '/login', { method: 'POST', headers, body })
  if (!login.ok) throw new Error('Login failed ' + login.status)
  headers.Cookie = login.headers.get('set-cookie').split(';')[0]
  const orders = await fetch(api + '/orders', { headers })
  console.log('List', orders.status)
  const logout = await fetch(api + '/logout', { method: 'POST', headers, body: '{}' })
  console.log('Logout', logout.status)
"
```

The prototype uses random opaque session IDs in an HttpOnly, SameSite=Strict cookie. Express keeps expiry times in process memory. Run behind HTTPS with `NODE_ENV=production` for Secure cookies. Multiple API processes would require shared session and throttling storage. The shared account gives everyone the same permissions and provides no individual audit trail.

## API contract

All request bodies use JSON. Dates are UTC calendar days in `YYYY-MM-DD`. Errors include `error` and `details`. Invalid input returns 400, missing orders return 404, and unexpected failures return a generic 500 response.

| Request | Input | Success |
| --- | --- | --- |
| GET /api/orders | Optional `status`, `sort` and `archived` (false by default, true for archived, all for both) | 200 array, newest first by default |
| POST /api/orders | `{"productName":"Rotor Hub","quantity":400,"dueDate":"2099-05-12"}` | 201 order with generated ID and Pending status |
| PATCH /api/orders/PO-00001 | One or more of productName, quantity, dueDate, status | 200 updated order with recalculated priority |
| PATCH /api/orders/PO-00001 | `{"archived":true}` or `{"archived":false}` alone | 200 archived or restored order. Editing an archived PO returns 409. |
| DELETE /api/orders/PO-00001 | No body required | 204 on deletion, 404 if absent |

Names must contain 1–120 characters after trimming. Quantity must be a positive JavaScript safe integer. Creation accepts today or later. The API accepts any of `Pending`, `In Progress`, and `Completed` for corrections. Table shortcuts advance sequentially. Edit and Kanban allow corrections. Sorting by `priorityScore` puts the highest score first. Sorting by `dueDate` puts the earliest date first. For example, call `GET /api/orders?status=Pending&sort=dueDate` with your session cookie.

### Mock AI priority

The service calculates a deterministic estimate on each read or write. Urgency starts at 70 points for orders due today or overdue and drops by seven points per day until it reaches zero. Each started block of 100 units adds one point, capped at 30. The sum ranges from 0 to 100. High starts at 70, Medium at 40, and Low covers 0–39. An order for 900 units due in five days scores 35 + 9 = 44 (Medium). Completed orders retain a score for comparison. Refresh after midnight UTC to recalculate the full list. The heuristic omits machine availability and material constraints.

## Testing strategy

Run each command from the repository root in a separate terminal after installation.

```sh
cd backend
npm test
```

```sh
cd frontend
npm test
npm run build
```

Jest and Supertest exercise creation, validation, filtering, sorting, status changes and missing records against an in-memory database using the same schema as development. A pure unit test checks priority arithmetic and its upper bound. Vitest and Vue Test Utils verify Pinia-driven table rows and the create-to-start flow using mocked HTTP and dialog methods.

### Playwright browser tests

Install both packages with `npm ci` in each directory first. From the project root, run the following commands. The suite starts its own servers and needs no seed step.

```sh
cd frontend
npx playwright install chromium --only-shell
npm run test:e2e
```

The browser fixture supplies a test-only password to the app factory. Each test opens a new SQLite `:memory:` database using the backend schema. A temporary HTTP server on a random loopback port routes API requests to Express and page requests to Vite. The fixture disables the development proxy, closes connections and disposes of the database after each case. Reloading within a test retains its orders. The next test starts empty.

Use `npm run test:e2e -- --grep keyboard` to run just the keyboard case. For interactive debugging, install full Chromium with `npx playwright install chromium` and run `npm run test:e2e -- --debug`. Playwright saves failure traces under `frontend/test-results/`.

| Local verification | Result |
| --- | --- |
| Backend Jest and Supertest | 27 passed |
| Frontend Vitest | 2 passed |
| Playwright Chromium | 17 passed |
| Vite production build | Passed |

The browser suite covers status toasts, direct page jumps, priority tooltips on hover, focus and touch, editing, archiving, restoration, delete confirmation and retry, password changes, reauthentication, failed and successful sign-in, session restoration, sign-out, validation, creation, status changes, persistence after reload, search, filtering, both sort modes, pagination, recovery after a failed refresh and keyboard focus. The 320 and 375 pixel cases check that the order details, actions, toolbar and calendar fit at phone widths in Chromium.

### Calendar and motion

The due date picker adapts the [shadcn-vue Calendar](https://www.shadcn-vue.com/docs/components/calendar) with Reka UI and scoped CSS. Its MIT notice is in [the component directory](frontend/src/ui/LICENSE-shadcn-vue.txt). Open the picker with Enter, use arrow keys to move between dates, and press Enter to select or Escape to cancel. **Today (UTC)** uses the same calendar day as the API. The dashboard honors the system reduced-motion preference for dialog entrances, feedback and button transitions.

## Scaling and distributed systems

1. **Thousands of orders.** Move filtering and pagination into SQL. Use the existing status and due-date index, add an ID tie-breaker for cursor pagination, and measure query plans against representative data. Return aggregate counts separately so cards remain accurate. Materialize daily priority with a scoring date and index it with order ID for ranked pages.
2. **Concurrent plants and millions of orders.** Migrate to PostgreSQL with versioned migrations, a verified backfill and a short write freeze for cutover. Check row counts, statuses and IDs before switching traffic. Add tenant-scoped indexes and optimistic version checks for status changes. Route reporting to read replicas and read-after-write requests to the primary. Cache frequent summaries in Redis by tenant and filter, invalidate on writes, and expire scores at UTC midnight.
3. **Independent services.** Put an API Gateway in front of an Auth/RBAC Service, Order Service and Scheduling/AI Priority Service. Enforce plant-level permissions on each operation. Keep the Order Service authoritative for lifecycle changes. Write events to an outbox in the same transaction as the order, then publish them to Kafka keyed by order ID. Consumers deduplicate event IDs, reject stale versions, retry transient failures and route persistent failures to a dead-letter topic. The scheduler publishes versioned scores and the dashboard receives updates through server-sent events. Monitor event lag, queue depth, replica lag and API latency before adding capacity.

## Stakeholder Alignment

SuDu AI aims to automate 80% of routine manufacturing operations. This dashboard gives production teams a shared view of what is waiting, what is underway and what is finished. It assigns order numbers and ranks work automatically so coordinators can spend less time sorting spreadsheets and more time resolving delays. A pilot can measure minutes spent planning each shift, manual status updates and on-time completion to identify which scheduling decisions are ready for automation.

## AI Usage Log

The following summary describes the implementation and verification work. The template below is for recording individual prompts and reviewer sign-off.

| Request | Implementation and verification |
| --- | --- |
| Build the order workflow and prioritize work | Vue and Pinia drive the table and Kanban board. Express validates requests. Tests cover persistence, scoring and status corrections. |
| Secure access and support password changes | Session cookies protect the API. Password changes revoke sessions. The initial credential and local database are excluded from Git. |
| Add PO management and feedback | The UI waits for the API before confirming changes. Browser tests cover edits, archive and restore, deletion, failed moves, keyboard controls and mobile layouts. |

### Prompt review template

| Field | Entry to verify |
| --- | --- |
| Date, tool and model | [Record date, assistant and model version] |
| Exact prompt summary | [Summarize the exact request and constraints, then link or paste the original prompt] |
| Output summary | [List generated files, decisions and test results] |
| Architecture review and adaptations | [Record module boundaries, state ownership and changes made during review] |
| Security review and adaptations | [Record input checks, SQL binding, CORS scope and access assumptions reviewed] |
| Scalability review and adaptations | [Record measured limitations and deferred database, caching or messaging work] |
| Verification | [Reviewer, commands run, outcomes and remaining issues] |
