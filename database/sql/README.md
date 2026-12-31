# SQLite Relational Demo (`database/sql/`)

This folder contains the **CS210 Module 2** relational database demonstration using Node.js 22's built-in `node:sqlite` module (`DatabaseSync`). It is completely isolated from the live MongoDB Atlas application database.

- **`schema.sql`** — Normalized relational tables (`users`, `vehicles`, `parking_slots`, `bookings`, `parking_sessions`, `payments`) with `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, and `NOT NULL` constraints.
- **`queries.sql`** — Sample `INNER JOIN`, `LEFT JOIN`, and aggregate queries.
- **`database.js`** — Initializes `parking_demo.db`, seeds sample rows when empty, and exposes `runSqliteDemoQueries()`.

## Run the SQLite Demo

```bash
npm run demo:sql
```

Admins can also inspect the query output via `GET /api/admin/sqlite-demo`.
