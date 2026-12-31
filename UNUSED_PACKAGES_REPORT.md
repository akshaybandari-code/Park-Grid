# Unused Packages Report — ParkGrid (`UNUSED_PACKAGES_REPORT.md`)

Audit performed across `package.json`, `package-lock.json` (regenerated cleanly), `backend/`, `frontend/src/`, `frontend/vite.config.js`, `frontend/index.html`, `database/`, `tests/`, and `tsconfig.json`.

---

## 1. Packages Removed in This Cleanup

| Package | Former Version | Section | Reason Considered Unused | Files Checked | Decision | Reason for Final Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `autoprefixer` | `^10.4.21` | `devDependencies` | Not imported anywhere; Tailwind CSS v4 via `@tailwindcss/vite` handles CSS vendor prefixing internally and no PostCSS config exists. | All `.js`, `.jsx`, `.css`, `.html`, `package.json`, `frontend/vite.config.js`, `tsconfig.json` | **Removed** | Confirmed unused by source code, build config, and scripts. |
| `esbuild` | `^0.25.0` | `devDependencies` | Not imported anywhere or invoked by any npm script; Vite 8 uses `rolldown` and `lightningcss` directly (`esbuild` is only an optional peer dependency of Vite). | All source/config files, `package.json`, `node_modules/vite/package.json` | **Removed** | Confirmed unused, and removing `^0.25.0` resolved the Vite 8 `peerOptional esbuild` version conflict so `package-lock.json` builds cleanly with 0 vulnerabilities. |
| `tsx` | `^4.21.0` | `devDependencies` | Not imported anywhere or invoked by any npm script; all backend, demo, and test scripts execute pure ESM JavaScript directly with `node`. | All source/config files, `package.json` scripts | **Removed** | Confirmed unused; no TypeScript runtime execution is needed. |

*(Previously removed in the prior task: `@google/genai` and `twilio` — neither is present in `package.json` or source code.)*

---

## 2. Packages with No Direct JS Import — Retained Conservatively

| Package | Version | Section | Reason Considered Potentially Unused | Files Checked | Decision | Reason for Final Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `typescript` | `^7.0.2` | `devDependencies` | Not imported in JS/JSX source files. | `package.json` scripts, `tsconfig.json` | **Retained** | Actively used by `npm run lint` (`tsc --noEmit`). |
| `@types/node` | `^22.14.0` | `devDependencies` | Type definitions only (not imported in JS). | `backend/`, `database/`, `tests/`, `tsconfig.json` | **Retained** | Supports IDE IntelliSense and `tsc --noEmit` for Node.js built-ins (`fs`, `path`, `crypto`, `node:sqlite`). |
| `@types/react` | `^19.3.0` | `devDependencies` | Type definitions only. | `frontend/src/`, `tsconfig.json` | **Retained** | Supports React JSX IntelliSense and `tsc --noEmit`. |
| `@types/react-dom` | `^19.3.0` | `devDependencies` | Type definitions only. | `frontend/src/`, `tsconfig.json` | **Retained** | Supports `react-dom` IntelliSense and `tsc --noEmit`. |
| `@types/express` | `^4.17.21` | `devDependencies` | Type definitions only. | `backend/`, `tsconfig.json` | **Retained** | Supports Express IntelliSense and `tsc --noEmit`. |
| `@types/bcryptjs` | `^2.4.6` | `dependencies` | Type definitions only; misplaced under `dependencies`. | All JS/JSX files, `tsconfig.json` | **Retained** | Kept conservatively to avoid altering IDE type hints or rearranging dependencies beyond confirmed unused packages. Safe to remove at runtime if desired. |
| `@types/cookie-parser` | `^1.4.10` | `dependencies` | Type definitions only; misplaced under `dependencies`. | All JS/JSX files, `tsconfig.json` | **Retained** | Same as above — harmless type definitions retained conservatively. |
| `@types/cors` | `^2.8.19` | `dependencies` | Type definitions only; misplaced under `dependencies`. | All JS/JSX files, `tsconfig.json` | **Retained** | Same as above. |
| `@types/jsonwebtoken` | `^9.0.10` | `dependencies` | Type definitions only; misplaced under `dependencies`. | All JS/JSX files, `tsconfig.json` | **Retained** | Same as above. |
| `@types/qrcode` | `^1.5.6` | `dependencies` | Type definitions only; misplaced under `dependencies`. | All JS/JSX files, `tsconfig.json` | **Retained** | Same as above. |

---

## 3. Actively Used Packages — Retained

All remaining packages in `package.json` were verified as actively imported in code or build configs:

- **Frontend:** `react`, `react-dom`, `react-router-dom`, `axios`, `framer-motion`, `lucide-react`, `recharts`, `socket.io-client`, `sonner`, `html5-qrcode`, `qrcode`, `tailwindcss` (`frontend/src/styles/index.css`), `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite`
- **Backend:** `express`, `cookie-parser`, `cors`, `dotenv`, `express-rate-limit`, `helmet`, `bcryptjs`, `jsonwebtoken`, `mongoose`, `mongodb` (`backend/examples/nativeMongoDemo.js` — CS210 Module 8), `socket.io`, `zod`

---

## 4. Lockfile Verification

`npm install --package-lock-only` succeeded cleanly:
- Regenerated **`package-lock.json`** with **0 vulnerabilities** (`audited 311 packages`).
- No unrelated packages were upgraded or replaced.
