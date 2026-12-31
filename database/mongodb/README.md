# MongoDB Database (`database/mongodb/`)

This folder manages ParkGrid's live **MongoDB Atlas** database connection using **Mongoose**.

- **`connection.js`** — Connects to `MONGODB_URI`, pins the database name to `parkgrid`, handles reconnect/disconnect state, and seeds baseline parking slots and default pricing when the database is empty.
- **Mongoose Models** — Defined in `backend/models/index.js` (`User`, `Vehicle`, `ParkingSlot`, `Booking`, `ParkingSession`, `Payment`, `Notification`, `StaffActivity`, `PricingConfig`).
- **Native MongoDB Driver Demo (CS210 Module 8)** — Located in `backend/examples/nativeMongoDemo.js`. Uses the official `mongodb` package against an isolated `native_driver_demo` collection so live application collections stay untouched.

## Run the Native MongoDB Driver Demo

```bash
npm run demo:mongo
```
