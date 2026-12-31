# CS210 Module Mapping (`docs/MODULE_MAPPING.md`)

Exact mapping of ParkGrid's reorganized codebase to **Backend Development Fundamentals (CS210) Modules 1–10**.

| Module | Syllabus Topic | Key Files | Routes / Demonstrations |
| :--- | :--- | :--- | :--- |
| **Module 1** | Node.js & Express Fundamentals | `backend/server.js`, `backend/config/env.js`, `backend/config/cors.js`, `backend/routes/api.js`, `backend/controllers/*.js` | Single-host Express server on port `3000` with Vite middleware (dev) and static `dist/` (prod); `GET /api/health` |
| **Module 2** | SQLite & Relational Database Operations | `database/sql/schema.sql`, `database/sql/queries.sql`, `database/sql/database.js` (`node:sqlite` `DatabaseSync`) | `npm run demo:sql`, `GET /api/admin/sqlite-demo` (isolated in `database/sql/parking_demo.db`) |
| **Module 3** | REST APIs & Input Validation | `backend/routes/api.js`, `backend/validators/schemas.js` (Zod), `postman/postman_collection.json` | 48-request Postman collection covering positive and negative validation tests |
| **Module 4** | Authentication & User Management | `backend/controllers/authController.js`, `backend/middleware/auth.js` | `bcryptjs` hashing, JWT signing, HttpOnly cookie + Bearer support, one-time Admin bootstrap |
| **Module 5** | Middleware, Authorization & Error Handling | `backend/middleware/auth.js` (`requireDb`, `requireAuth`, `requireRole`, CSRF Origin check), `backend/middleware/errorHandler.js` (`asyncHandler`, `apiNotFoundHandler`, `apiErrorHandler`) | Centralized JSON `404` & error handling, secret sanitization, role separation (`admin`, `staff`, `user`) |
| **Module 6** | File Handling & Asynchronous Operations | `backend/services/reportFileService.js` (`fs/promises`: `writeBookingReceiptFile`, `appendActivityLog`, `listGeneratedReportFiles`) | `GET /api/bookings/:id/receipt`, writes receipts into `uploads/reports/` |
| **Module 7** | Streams & Data Processing | `backend/services/reportFileService.js` (`Readable.from`, custom `Transform`, `fs.createReadStream`, `fs.createWriteStream`, `stream/promises.pipeline`) | `POST /api/admin/reports/generate-csv`, `GET /api/admin/reports/files` |
| **Module 8** | MongoDB & Node.js Integration | `database/mongodb/connection.js`, `backend/models/index.js` (Mongoose), **`backend/examples/nativeMongoDemo.js`** (Native `mongodb` Driver) | `npm run demo:mongo`, `GET /api/admin/native-mongo-demo` |
| **Module 9** | MongoDB CRUD APIs & Query Operations | `backend/controllers/vehicleController.js`, `backend/controllers/parkingController.js`, `backend/controllers/staffController.js`, `backend/controllers/adminController.js` | Full CRUD, atomic booking overlap checks, `$group`/`$sum` aggregations, revenue & utilization analytics |
| **Module 10** | Secure MongoDB APIs & Backend Integration | `helmet`, `backend/config/cors.js`, `express-rate-limit`, `backend/utils/crypto.js` (SHA-256 + AES-256-GCM), `backend/sockets/socket.js`, `backend/services/expiryScheduler.js`, `resolveSafeReportPath` | Strict CORS allowlist (`403` on unauthorized origins), no fallback JWT secret, path traversal confinement in `uploads/reports/` |

## Native MongoDB Driver vs. Mongoose (Module 8)

| Feature | Native MongoDB Driver (`mongodb`) | Mongoose (`mongoose`) |
| :--- | :--- | :--- |
| Level | Low-level driver talking directly to collections & BSON docs | Object Data Modeling (ODM) layer built on top of the native driver |
| Schemas | Schema-less by default | Explicit schemas, enums, defaults, casting, and validation |
| Relations | Manual `$lookup` aggregations | Built-in `ref` and `.populate()` |
| Usage in ParkGrid | `backend/examples/nativeMongoDemo.js` (isolated `native_driver_demo` collection) | `database/mongodb/connection.js`, `backend/models/index.js`, and all live API routes |
