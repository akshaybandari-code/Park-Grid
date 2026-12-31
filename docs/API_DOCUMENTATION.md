# ParkGrid API Documentation (`docs/API_DOCUMENTATION.md`)

Base URL: `http://localhost:3000/api`

All protected routes accept either an HttpOnly session cookie (`parkgrid_token`) or an `Authorization: Bearer <JWT>` header. Import `postman/postman_collection.json` into Postman for ready-to-run examples (including pre-request ISO timestamps and negative security tests).

## 1. Health & Public Availability
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns `dbConnected`, `databaseName`, `jwtConfigured`, `needsAdminSetup`. |
| `GET` | `/api/parking/slots` | Public | Lists live parking slots and availability. |

## 2. Authentication & Profile
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/setup-admin` | Public (one-time) | Creates the initial Admin account when no admin exists yet. |
| `POST` | `/api/auth/register` | Public | Registers a new Parking User (`409` on duplicate email). |
| `POST` | `/api/auth/login` | Public | Authenticates user/staff/admin and issues JWT (`401` on invalid credentials). |
| `POST` | `/api/auth/logout` | Public | Clears auth cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile. |
| `PUT` | `/api/auth/profile` | Authenticated | Updates current user name/phone. |

## 3. User Vehicles, Bookings, Payments & Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vehicles` | Authenticated | Lists caller's vehicles. |
| `POST` | `/api/vehicles` | Authenticated | Adds a vehicle (`vehicleNumber`, `vehicleType`, `vehicleModel`, `vehicleColor`). |
| `PUT` | `/api/vehicles/:id` | Authenticated | Updates a vehicle (checks duplicate plate). |
| `DELETE` | `/api/vehicles/:id` | Authenticated | Deletes a vehicle. |
| `POST` | `/api/bookings` | Authenticated | Creates booking (`slotId`, `vehicleId`, ISO `startTime`, ISO `expectedExitTime`); prevents overlap (`409`). |
| `GET` | `/api/bookings/my` | Authenticated | Lists caller's bookings. |
| `GET` | `/api/bookings/:id` | Authenticated | Returns booking details & decrypted QR token. |
| `GET` | `/api/bookings/:id/receipt` | Authenticated | Generates & downloads text receipt via `fs/promises` into `uploads/reports/`. |
| `PUT` | `/api/bookings/:id/extend` | Authenticated | Extends booking (`newExpectedExitTime`). |
| `PUT` | `/api/bookings/:id/cancel` | Authenticated | Cancels booking before entry. |
| `GET` | `/api/payments/my` | Authenticated | Lists caller's payment records. |
| `GET` | `/api/notifications/my` | Authenticated | Lists caller's in-app notifications persisted in MongoDB (also pushed live via Socket.IO). |
| `PUT` | `/api/notifications/read-all` | Authenticated | Marks all caller notifications read. |
| `PUT` | `/api/notifications/:id/read` | Authenticated | Marks a single notification read. |

## 4. Staff & Admin Gate Verification / Walk-In Operations
Requires role `staff` or `admin`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/staff/scan/entry` | Verifies entry using opaque QR token (`PKG:...`) **or** Booking ID (`PKG-...`). Returns `matchedBy`. |
| `POST` | `/api/staff/confirm-entry/:id` | Confirms or rejects entry (`decision`, optional `rejectionReason`, optional `verificationMethod`). |
| `POST` | `/api/staff/scan/exit` | Verifies exit via QR token (`PKG:...`) or Booking ID (`PKG-...`) and computes final/overdue charges. |
| `POST` | `/api/staff/confirm-exit/:id` | Confirms or rejects exit, updates payment, and releases bay only on `OK`. |
| `POST` | `/api/staff/manual/search` | Regex-escaped lookup by plate, booking ID, or phone. |
| `POST` | `/api/staff/manual/entry` | Manual entry decision (`bookingId`, `decision`). |
| `POST` | `/api/staff/manual/exit` | Manual exit decision (`bookingId`, `decision`, `paymentStatus`, `paymentMethod`). |
| `POST` | `/api/staff/walk-in` | Creates and checks in a walk-in vehicle. |
| `GET` | `/api/staff/walk-in/active` | Lists active walk-in sessions. |
| `GET` | `/api/staff/active-sessions` | Lists all active and overdue sessions with live charges. |
| `GET` | `/api/staff/activities` | Lists verification audit logs (staff sees own; admin sees all). |
| `POST` | `/api/staff/payments/record` | Updates payment status (`paymentId`, `paymentStatus`, `paymentMethod`, `notes`). |

## 5. Admin Management, Reports & Demos
Requires role `admin`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Returns live KPI counts, occupancy/trend charts, overdue list, recent activities/users. |
| `POST` | `/api/admin/parking/slots` | Creates a parking slot (`slotNumber`, `floor`, `parkingType`, `hourlyRate`, `status`). |
| `PUT` | `/api/admin/parking/slots/:id` | Updates a parking slot. |
| `DELETE` | `/api/admin/parking/slots/:id` | Deletes a parking slot. |
| `GET` | `/api/admin/bookings` | Lists all bookings. |
| `GET` | `/api/admin/vehicles` | Lists all registered vehicles. |
| `GET` | `/api/admin/users` | Lists all users. |
| `PUT` | `/api/admin/users/:id/status` | Activates or deactivates a user/staff account. |
| `GET` | `/api/admin/users/:id/bookings` | Returns booking history for a user. |
| `GET` | `/api/admin/staff` | Lists all parking staff accounts. |
| `POST` | `/api/admin/staff` | Creates a new parking staff account. |
| `GET` | `/api/admin/payments` | Lists all payments. |
| `GET` | `/api/admin/pricing` | Gets active pricing configuration. |
| `PUT` | `/api/admin/pricing` | Updates pricing (`firstHourRate`, `additionalHourRate`, `gracePeriodMinutes`, `extraBlockMinutes`, `extraBlockRate`, `currency`, `reminderMinutesBefore`). |
| `GET` | `/api/admin/reports` | Returns MongoDB aggregation analytics. |
| `GET` | `/api/admin/reports/files` | Lists files in `uploads/reports/` plus stream-analyzed `activity.log` summary. |
| `POST` | `/api/admin/reports/generate-csv` | Streams bookings CSV into `uploads/reports/`. |
| `GET` | `/api/admin/reports/download/:filename` | Downloads report safely confined inside `uploads/reports/`. |
| `GET` | `/api/admin/sqlite-demo` | Executes SQLite relational join/aggregate demo queries. |
| `GET` | `/api/admin/native-mongo-demo` | Runs isolated Native MongoDB Driver CRUD demo (`native_driver_demo` collection). |
