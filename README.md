# ParkGrid — Real-Time Smart Parking Management System

ParkGrid is a full-stack real-time smart parking management application organized cleanly into separate **Frontend (`frontend/`)**, **Backend (`backend/`)**, **MongoDB (`database/mongodb/`)**, and **SQLite (`database/sql/`)** folders, running through **one command** on a single URL (`http://localhost:3000`).

---

## 1. Quick Start in VS Code (Single Host URL)

1. Open the `ParkGrid` folder in **VS Code**.
2. Copy `.env.example` to `.env` in the project root and add your credentials:

```env
PORT=3000
MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/parkgrid?retryWrites=true&w=majority"
JWT_SECRET="replace-with-a-strong-32-plus-character-secret"
CLIENT_URL=http://localhost:5173
ALLOWED_ORIGINS=
APP_URL=
```

3. Open the VS Code terminal (`Ctrl + ~`) and run:

```bash
npm install
npm run dev
```

4. Open **`http://localhost:3000`** in your browser.
   - Express serves the React frontend through **Vite middleware** during development.
   - API endpoints live under **`/api`**.
   - Real-time slot updates run through **Socket.IO** on the same server.

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

In production, Express serves the compiled frontend from `dist/` and halts startup if `MONGODB_URI` or `JWT_SECRET` is missing/invalid.

---

## 2. Project Structure

See [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md) for full details:

- **`frontend/`** — React 19, Vite, Tailwind CSS v4 (black & white monochrome UI), Framer Motion, Recharts, QR scanner & custom `PasswordInput` toggle.
- **`backend/`** — Express server (`backend/server.js`), REST API routes, controllers, JWT/RBAC middleware, Zod validation, Socket.IO, in-app notifications (MongoDB + Socket.IO), expiry scheduler, file/stream reports, and Native MongoDB Driver demo (`backend/examples/nativeMongoDemo.js`).
- **`database/mongodb/`** — Live MongoDB Atlas connection (`connection.js`, database `parkgrid`). Mongoose models live in `backend/models/index.js`.
- **`database/sql/`** — Isolated SQLite relational demonstration (`database.js`, `schema.sql`, `queries.sql`) for CS210 Module 2.
- **`uploads/reports/`** — Runtime generated text receipts, streamed CSV exports, and `activity.log`.
- **`docs/`** — `MODULE_MAPPING.md`, `API_DOCUMENTATION.md`, and `PROJECT_STRUCTURE.md`.
- **`postman/`** — `postman_collection.json` (48 requests including negative security checks).
- **`tests/`** — `smoke.test.js` offline verification suite (`npm test`).
- **`UNUSED_PACKAGES.md`** — Full dependency audit without auto-uninstalling any package.

---

## 3. Standalone Demos & Tests

```bash
# Offline unit smoke checks (CORS, QR/PKG tokens, pricing, upload confinement, SQLite)
npm test

# SQLite relational JOIN & aggregate demo (CS210 Module 2)
npm run demo:sql

# Native MongoDB Driver CRUD demo (CS210 Module 8 — requires MONGODB_URI in .env)
npm run demo:mongo
```

---

## 4. Documentation Index

- **CS210 Syllabus Compliance (Modules 1–10):** [`docs/MODULE_MAPPING.md`](docs/MODULE_MAPPING.md)
- **REST API Endpoints:** [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- **Folder Architecture:** [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md)
- **Unused & Optional Packages Audit:** [`UNUSED_PACKAGES.md`](UNUSED_PACKAGES.md)
- **Postman Collection:** `postman/postman_collection.json`
- **MongoDB Notes:** [`database/mongodb/README.md`](database/mongodb/README.md)
- **SQLite Notes:** [`database/sql/README.md`](database/sql/README.md)

---

## 5. Key Features Preserved

- Role-based dashboards for **Admin**, **Parking Staff**, and **Parking User**.
- Atomic slot booking with overlap prevention and Socket.IO real-time bay synchronization.
- QR gate passes with camera scanning **and** `PKG-...` Booking ID fallback verification (logged accurately as `Manual`).
- Manual plate/ID/phone lookup, walk-in dispatch, and overdue protection (never auto-releases occupied slots).
- Real-time in-app notifications via Socket.IO (while connected) and persisted in MongoDB for registration, booking confirmation/cancellation, entry/exit approvals, expiry reminders, extensions, overdue charges, and payment updates.
- Stream-based CSV report exports and `fs/promises` receipt downloads confined strictly to `uploads/reports/`.
