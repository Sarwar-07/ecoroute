# EcoRoute — Project Guardrails & Engineering Rules (`AGENTS.md`)

This file defines mandatory architectural, security, business-logic, and UI rules for the **EcoRoute** monorepo (`client/` + `server/`). Every contributor and AI coding agent must follow these guardrails strictly.

---

## 1. Monorepo Stack (Do Not Change Without Approval)

- **`client/`**: Next.js (App Router), JavaScript (no TypeScript unless explicitly approved), Tailwind CSS, ShadCN UI / HeroUI, Lucide icons, Framer Motion, Recharts, React Hook Form + Zod, Sonner (never use browser `alert()`, `confirm()`, or `prompt()`).
- **`server/`**: Node.js, Express.js, MongoDB + Mongoose, Modular Architecture under `server/src/modules/<feature>/` with `.model.js`, `.service.js`, `.controller.js`, and `.route.js`, Stripe SDK, Cloudinary, and `@google/genai`.

---

## 2. Authentication, Authorization & Roles

- **Auth Architecture**: Better Auth + MongoDB adapter (email/password + Google OAuth) hosted in `client/`, sending `Authorization: Bearer <token>` JWT to `server/`.
- **Exact 3 Roles**: `customer`, `operator`, `admin` (no extra roles).
- **Registration & Provisioning Rules**:
  - Public signup creates `customer` accounts only.
  - `admin` accounts are created via a secure initial seed script only.
  - Only `admin` may create `operator` accounts.
  - Users cannot change their own `role` or `isActive` status.
- **Operator Creation Constraint**: Never insert Operators with raw `bcrypt` hashes directly in Express—create Operators through Better Auth's server-side API (Better Auth admin plugin or a protected Next.js server route) so Better Auth credentials and login work normally.

---

## 3. Role-Based Redirects

After login or unauthorized cross-role access handling, route users according to their role:
- `customer` -> `/dashboard`
- `operator` -> `/operator/dashboard`
- `admin` -> `/admin/dashboard`

---

## 4. Single Source of Truth for Categories & Services

- `/services` and `/waste-categories` must read active records directly from the `wasteCategories` collection managed by Admin.
- Do **not** build a separate services CRUD or hardcode waste categories/services on the frontend.

---

## 5. Separate Status Fields (Never Mix)

Maintain three strictly distinct status fields on collection requests:
- **`requestStatus`**: `REQUESTED` | `APPROVED` | `REJECTED` | `SCHEDULED` | `COLLECTED` | `AWAITING_PAYMENT` | `PAID` | `COMPLETED` | `CANCELLED`
- **`paymentStatus`**: `UNPAID` | `PENDING` | `PAID` | `FAILED`
- **`items[].processingStatus`**: `PENDING` | `PROCESSED`

---

## 6. Cancellation & Deletion Rules

- **Cancellation**: Customer or Admin may cancel a request **only** when `requestStatus` is `REQUESTED`, `APPROVED`, or `SCHEDULED`.
- **Soft-Deactivation**: Soft-deactivate (`isActive: false`), never hard-delete, waste categories, operators, or service areas referenced in requests.
- **Request Integrity**: Never delete collection requests that have collection or payment records.

---

## 7. Backend-Only Fee & Recycling Math

- **Price Snapshots**: Snapshot `savedPricePerKg` and `categoryName` onto each request item at request creation time.
- **Final Fee Computation**: Compute `finalFee = sum(actualWeight * savedPricePerKg)` exclusively on the backend. Operators cannot alter category prices or enter arbitrary fee totals.
- **Recycling Split Validation**: Recycling requires `recyclableWeight + nonRecyclableWeight === actualWeight` for every item.
- **Completion Gate**: Allow `requestStatus = "COMPLETED"` **only** when all items have `processingStatus === "PROCESSED"` **and** the request is `PAID` (`paymentStatus === "PAID"` / `requestStatus === "PAID"`).

---

## 8. Stripe Payment Safety

- Never trust the frontend success redirect URL to mark a request or transaction as paid.
- Mount `POST /api/webhooks/stripe` with `express.raw({ type: "application/json" })` **BEFORE** `express.json()`.
- Enforce idempotency via a unique `stripeSessionId` index on `transactions` **and** a check for an existing `PAID` transaction per `requestId`.
- Failed or cancelled payments must set `paymentStatus: "FAILED"` while leaving `requestStatus: "AWAITING_PAYMENT"` so the Customer can retry payment.

---

## 9. Gemini AI Safety

- Call the Gemini API strictly from Express (`GEMINI_API_KEY` and `GEMINI_MODEL` stored in `server/.env`).
- The Gemini system instruction must explicitly forbid inventing collection records, payment information, or platform statistics.

---

## 10. UI, Search, Scope & Secrets Rules

- **UI & UX**: Responsive mobile/tablet/desktop layout, skeleton loaders during async fetches, confirmation dialogs for destructive actions, latest X logo (never the legacy Twitter bird) if social links are included, and search/filter/sort/pagination on relevant Admin and Operator tables.
- **Secrets Protection**: Never commit, print, or overwrite `.env` or `.env.local` secrets.
- **Scope Discipline**: Do not add unrequested extras (WebSockets, Redis, fleet batching, automated transport routing, AI image classification).
- **Dependency & Architecture Changes**: Ask before installing major unlisted dependencies or changing architecture.
- **Git Control:** Never run `git push`, `git commit`, `git add`, force-push, or rewrite Git history. Leave all Git staging, committing, and pushing to the user after review.
