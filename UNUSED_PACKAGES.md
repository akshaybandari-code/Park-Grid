# Unused & Optional Packages Audit (`package.json`)

This document audits every dependency and devDependency currently listed in the root `package.json`. **No packages were uninstalled or deleted** automatically.

---

## 1. Actively Used Runtime & Build Packages

| Package | Version | Used In |
| :--- | :--- | :--- |
| `react` | `^19.0.1` | `frontend/src/**` |
| `react-dom` | `^19.0.1` | `frontend/src/main.jsx` |
| `react-router-dom` | `^7.18.7` | `frontend/src/App.jsx`, layouts, pages |
| `axios` | `^1.22.0` | `frontend/src/services/api.js` |
| `framer-motion` | `^15.0.3` | Layouts, cards, animated transitions |
| `lucide-react` | `^0.546.0` | UI icons across `frontend/src/` |
| `recharts` | `^3.11.3` | `AdminOverviewPage.jsx`, `ReportsPage.jsx` |
| `socket.io-client` | `^4.8.4` | `frontend/src/context/SocketContext.jsx` |
| `sonner` | `^2.0.8` | Toast notifications across `frontend/src/` |
| `html5-qrcode` | `^2.3.9` | `frontend/src/components/ui/QrCameraScanner.jsx` |
| `qrcode` | `^1.5.4` | `frontend/src/components/ui/QrCodeCard.jsx` |
| `express` | `^4.21.2` | `backend/server.js`, `backend/routes/api.js` |
| `cookie-parser` | `^1.4.7` | `backend/server.js` |
| `cors` | `^2.8.6` | `backend/server.js`, `backend/config/cors.js` |
| `dotenv` | `^17.2.3` | `backend/server.js`, `backend/examples/nativeMongoDemo.js` |
| `express-rate-limit` | `^8.7.6` | `backend/routes/api.js` |
| `helmet` | `^9.0.0` | `backend/server.js` |
| `bcryptjs` | `^3.0.3` | `backend/controllers/authController.js`, `adminController.js` |
| `jsonwebtoken` | `^9.0.3` | `backend/middleware/auth.js` |
| `mongoose` | `^9.13.6` | `database/mongodb/connection.js`, `backend/models/index.js`, controllers |
| `mongodb` | `^7.10.1` | `backend/examples/nativeMongoDemo.js` (CS210 Module 8) |
| `socket.io` | `^4.8.4` | `backend/sockets/socket.js` |
| `zod` | `^4.6.7` | `backend/validators/schemas.js` |
| `vite` | `^8.3.0` | `frontend/vite.config.js`, `backend/server.js` (dev middleware), `npm run build` |
| `@vitejs/plugin-react` | `^6.1.1` | `frontend/vite.config.js` |
| `@tailwindcss/vite` | `^4.3.3` | `frontend/vite.config.js` |
| `tailwindcss` | `^4.3.3` | Used implicitly by `@tailwindcss/vite` and `@import "tailwindcss";` in `frontend/src/styles/index.css` |
| `typescript` | `^7.0.2` | Used by `npm run lint` (`tsc --noEmit`) |

---

## 2. Removed Packages

| Package | Former Version | Status | Notes |
| :--- | :--- | :--- | :--- |
| `@google/genai` | `^2.4.0` | Removed | Removed from `package.json` (unused starter package; no AI API keys required). |
| `twilio` | `^6.4.0` | Removed | Removed from `package.json` along with `backend/services/smsService.js`. Replaced by MongoDB + Socket.IO in-app notifications. |

---

## 3. Installed But Not Directly Imported in Source Code

| Package | Version | Section | Appears Unused? | Reason & Safety to Remove |
| :--- | :--- | :--- | :--- | :--- |
| `@types/bcryptjs` | `^2.4.6` | `dependencies` | Runtime unused | Type definitions only; project uses JS/JSX ESM. Misplaced under `dependencies` instead of `devDependencies`. Safe to remove at runtime (optional for IDE IntelliSense / `tsc`). |
| `@types/cookie-parser` | `^1.4.10` | `dependencies` | Runtime unused | Type definitions only; misplaced under `dependencies`. Safe to remove at runtime (optional for IDE IntelliSense). |
| `@types/cors` | `^2.8.19` | `dependencies` | Runtime unused | Type definitions only; misplaced under `dependencies`. Safe to remove at runtime (optional for IDE IntelliSense). |
| `@types/jsonwebtoken` | `^9.0.10` | `dependencies` | Runtime unused | Type definitions only; misplaced under `dependencies`. Safe to remove at runtime (optional for IDE IntelliSense). |
| `@types/qrcode` | `^1.5.6` | `dependencies` | Runtime unused | Type definitions only; misplaced under `dependencies`. Safe to remove at runtime (optional for IDE IntelliSense). |
| `@types/express` | `^4.17.21` | `devDependencies` | Dev-only | Type definitions only. Helpful for `npm run lint` (`tsc --noEmit`) and VS Code hints. |
| `@types/node` | `^22.14.0` | `devDependencies` | Dev-only | Type definitions for Node built-ins (`fs`, `path`, `crypto`, `node:sqlite`). Keep for `tsc --noEmit` and IDE hints. |
| `@types/react` | `^19.3.0` | `devDependencies` | Dev-only | Type definitions for React JSX IntelliSense and `tsc --noEmit`. |
| `@types/react-dom` | `^19.3.0` | `devDependencies` | Dev-only | Type definitions for `react-dom` IntelliSense and `tsc --noEmit`. |
| `autoprefixer` | `^10.4.21` | `devDependencies` | Yes | Tailwind CSS v4 with `@tailwindcss/vite` handles vendor prefixing internally; no PostCSS config uses `autoprefixer`. Safe to remove. |
| `esbuild` | `^0.25.0` | `devDependencies` | Yes | Starter template package; not called directly by scripts (`vite` handles bundling internally). Safe to remove if unused by external tooling. |
| `tsx` | `^4.21.0` | `devDependencies` | Yes | TypeScript execution CLI from starter template; all scripts now run pure JS directly via `node backend/server.js`. Safe to remove. |

---

## 4. Duplicate or Misplaced Dependencies

- **No duplicate package entries** exist in `package.json`.
- **Note on misplaced `@types/*` packages:** `@types/bcryptjs`, `@types/cookie-parser`, `@types/cors`, `@types/jsonwebtoken`, and `@types/qrcode` live under `dependencies` instead of `devDependencies` (not needed in production bundles). They are kept unchanged to follow your instructions.
