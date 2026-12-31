# Tests (`tests/`)

Run the offline smoke checks (no live MongoDB Atlas or `JWT_SECRET` required):

```bash
npm test
```

`smoke.test.js` verifies:
1. CORS origin allow/deny rules (`backend/config/cors.js`)
2. Opaque QR token (`PKG:...`) SHA-256 hashing & Booking ID (`PKG-YYMMDD-XXXXXX`) generation (`backend/utils/crypto.js`)
3. Overdue fee billing calculation (`backend/utils/pricing.js`)
4. Report download path-traversal confinement inside `uploads/reports/` (`backend/services/reportFileService.js`)
5. SQLite relational `INNER JOIN`, `LEFT JOIN`, and aggregate revenue query (`database/sql/database.js`)

For full authenticated end-to-end API testing (Auth/JWT, `401`/`403` role enforcement, booking overlap `409`, QR/PKG entry & exit, payments, in-app notifications, and Native MongoDB Driver demo), import `postman/postman_collection.json` into Postman with `MONGODB_URI` and `JWT_SECRET` configured.
