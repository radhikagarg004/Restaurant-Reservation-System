# Restaurant Reservation Management System

A full-stack app for booking restaurant tables, with a customer-facing booking flow
and an admin console for managing all reservations and tables.

**Stack:** React (Vite) · Node.js/Express · MongoDB (Mongoose) · JWT auth

---

## Project structure

```
restaurant-reservation-system/
├── backend/     # Express API, MongoDB models, auth, business logic
└── frontend/    # React app (Vite)
```

---

## Setup instructions

### Prerequisites
- Node.js 18+
- A MongoDB connection string (local MongoDB, or a free MongoDB Atlas cluster)

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env and set MONGO_URI and JWT_SECRET
npm install
npm run seed   # creates a default admin account + 6 tables
npm run dev    # starts the API on http://localhost:5000
```

Default seeded admin login: `admin@restaurant.com` / `admin123`
(override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars before seeding).

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# edit .env if your API isn't on http://localhost:5000/api
npm install
npm run dev    # starts the app on http://localhost:5173
```

Open `http://localhost:5173`, sign up as a customer, or log in with the seeded
admin account to reach the admin console.

---

## Assumptions made

- Single restaurant, with a fixed set of tables seeded/managed by the admin.
- Reservations use **fixed, non-overlapping time slots** (e.g. `19:00-20:00`)
  rather than arbitrary start/end times. This was a deliberate simplification:
  it turns "does this overlap with an existing booking?" into a simple equality
  check (same table + same date + same slot), which is easier to reason about
  and to guarantee correctness for, within the assignment's timeframe.
- New public sign-ups are always created as `customer`. There is no
  self-service way to become an admin — admin accounts are seeded directly
  (this reflects how a real restaurant would onboard staff, not customers).
- Cancelled reservations are kept (soft-cancelled via a `status` field) rather
  than deleted, so history isn't lost and a cancelled slot can be freely rebooked.
- Dates are stored as `YYYY-MM-DD` strings rather than JS `Date` objects to
  avoid timezone-shift bugs when comparing "is this date in the past".

## Reservation & availability logic

A booking request (`tableId`, `date`, `timeSlot`, `guests`) is validated in this order:

1. **Table exists and is active** — 404 if not.
2. **Capacity check** — the table's `capacity` must be ≥ `guests`, or the
   request is rejected with a clear message naming the shortfall.
3. **Date check** — the date can't be in the past.
4. **Conflict check** — the app looks for an existing *confirmed* reservation
   on the same table/date/slot. If one exists, the request is rejected with a
   409 and a message suggesting a different table or slot.
5. **Database-level guarantee** — even after the above checks pass, two
   near-simultaneous requests could theoretically both pass the application
   check before either commits. To close that race condition, the
   `Reservation` collection has a **partial unique index** on
   `(table, date, timeSlot)` scoped to `status: "confirmed"`. If a race does
   slip through, MongoDB itself rejects the second insert with a duplicate-key
   error, which the centralized error handler turns into a clean 409 response.
   Cancelled reservations are excluded from this index, so a cancelled slot
   can always be rebooked.

Admins editing a reservation re-run the same capacity/conflict checks
(excluding the reservation being edited) before saving changes.

## Role-based access

- **Customer**: can create a reservation, view only their own reservations,
  and cancel only their own reservations.
- **Admin**: can view all reservations (optionally filtered by date), update
  or cancel any reservation, and create/activate/deactivate/delete tables.
- Enforced with two layers of middleware:
  - `protect` — verifies the JWT and attaches the authenticated user to the request.
  - `authorize(...roles)` — restricts a route to specific roles (e.g. `authorize('admin')`).
- Ownership is additionally checked in the controller for customer actions
  (e.g. cancelling a reservation checks `reservation.user === req.user._id`),
  since role alone doesn't establish ownership of a specific record.
- The frontend mirrors this with a `PrivateRoute` component that redirects
  unauthenticated users to login and redirects users with the wrong role away
  from admin-only or customer-only pages. This is a UX convenience only — the
  backend is the actual source of truth for authorization.

## Known limitations

- Time slots are fixed and hard-coded rather than admin-configurable.
- No email/SMS confirmation (explicitly out of scope per the assignment).
- No pagination on the admin "all reservations" list — fine at demo scale, not for a busy restaurant's full history.
- Deleting a table that has past reservations will orphan those records rather than blocking the delete; deactivating is the safer path and is the primary flow.
- No automated test suite (manual verification only, given the time constraints).

## Areas for improvement with additional time

- Admin-configurable time slots and per-day operating hours.
- Pagination/search on the admin reservations view.
- A capacity/utilization dashboard for admins.
- Automated tests (unit tests for the availability logic, integration tests for the API).
- Refresh tokens / shorter-lived access tokens instead of a single long-lived JWT.
- Guard against deleting tables with reservation history (block or require reassignment first).

---

## Deployment notes

- Deploy `backend/` (Node service) and `frontend/` (static build) separately,
  e.g. backend on Render/Railway, frontend on Vercel/Netlify.
- Set `MONGO_URI` and `JWT_SECRET` as environment variables on the backend host — never commit `.env`.
- Set `CLIENT_ORIGIN` on the backend to the deployed frontend URL (for CORS).
- Set `VITE_API_URL` at frontend build time to the deployed backend's `/api` URL.
