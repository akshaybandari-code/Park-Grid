# ParkGrid Project Structure (`docs/PROJECT_STRUCTURE.md`)

```text
ParkGrid/
├── frontend/
│   ├── public/
│   │   └── assets/aistudio/
│   ├── src/
│   │   ├── assets/images/
│   │   ├── components/ui/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── public/
│   │   │   ├── staff/
│   │   │   └── user/
│   │   ├── services/
│   │   ├── styles/index.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
│
├── backend/
│   ├── config/        (env.js, cors.js)
│   ├── controllers/   (auth, vehicle, parking, staff, admin)
│   ├── examples/      (nativeMongoDemo.js)
│   ├── middleware/    (auth.js, errorHandler.js)
│   ├── models/        (index.js — Mongoose schemas & indexes)
│   ├── routes/        (api.js)
│   ├── services/      (parkingService, expiryScheduler, reportFileService)
│   ├── sockets/       (socket.js)
│   ├── utils/         (crypto.js, pricing.js)
│   ├── validators/    (schemas.js)
│   └── server.js      (Express + Socket.IO + Vite middleware entry point)
│
├── database/
│   ├── mongodb/       (connection.js, README.md)
│   └── sql/           (database.js, schema.sql, queries.sql, README.md)
│
├── uploads/
│   └── reports/       (runtime CSV exports, receipts, activity.log)
│
├── docs/
│   ├── MODULE_MAPPING.md
│   ├── API_DOCUMENTATION.md
│   └── PROJECT_STRUCTURE.md
│
├── tests/
│   ├── smoke.test.js
│   └── README.md
│
├── postman/
│   └── postman_collection.json
│
├── UNUSED_PACKAGES.md
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Key Separation Principles
- **Frontend (`frontend/`)**: Pure React + Vite + Tailwind CSS SPA. Never imports backend modules or database credentials.
- **Backend (`backend/`)**: Express REST API, Socket.IO real-time engine, JWT/bcrypt auth, Zod validation, QR crypto, in-app notifications (MongoDB + Socket.IO), streams/file handling, and single-host startup serving `frontend/` (dev) or `dist/` (prod).
- **Database (`database/`)**: Strict separation between **MongoDB Atlas** (`database/mongodb/connection.js`, paired with Mongoose models in `backend/models/index.js`) and the isolated **SQLite** relational demo (`database/sql/`).
- **Uploads (`uploads/reports/`)**: Runtime output folder for generated receipts, CSV reports, and activity log, protected by path confinement (`resolveSafeReportPath`).
