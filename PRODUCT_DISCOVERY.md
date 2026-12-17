# EcoRoute — Product Discovery & 10-Epic Roadmap

**EcoRoute** is a Smart Waste Collection & Recycling Platform connecting households/businesses (**Customers**), field collection & sorting personnel (**Operators**), and platform managers (**Admins**) with transparent weight-based pricing, verified Stripe billing, recycling traceability, MongoDB analytics, and AI-assisted recycling guidance.

---

## User Roles

1. **Customer (`customer`)**
   - Publicly signs up via email/password or Google OAuth.
   - Browses active waste categories/services, submits multi-item pickup requests, tracks real-time pickup lifecycle, cancels eligible requests, pays verified Stripe invoices, retries failed payments, and reviews recycling outcomes.
2. **Operator (`operator`)**
   - Provisioned exclusively by an Admin via Better Auth server-side API.
   - Views assigned requests, schedules pickup windows, records actual collected weights and optional collection proof, triggers backend final-fee calculation, sorts paid collections into recyclable vs. non-recyclable streams at active recycling centers, and marks requests completed.
3. **Admin (`admin`)**
   - Seeded securely on initial setup.
   - Manages master data (waste categories with required Cloudinary images, operators, service areas, recycling centers), reviews/approves/assigns/reassigns/rejects pickup requests, monitors verified transactions, and inspects platform-wide MongoDB aggregation analytics.

---

## 10-Epic Delivery Roadmap (Assignment 10 Requirements)

### Epic 1: Foundation, Authentication, RBAC & Ownership
- Monorepo initialization (`client/` + `server/`) with environment validation and modular Express architecture.
- Better Auth + MongoDB adapter in `client/` supporting email/password, Google OAuth, and `phone` field capture, issuing JWT (`Authorization: Bearer <token>`) verified by Express middleware.
- Strict 3-role RBAC (`customer`, `operator`, `admin`) with role-based route guards and redirects (`/dashboard`, `/operator/dashboard`, `/admin/dashboard`).
- **Challenge 2 (Resource Ownership)**: Enforce ownership checks on Express endpoints so Customers access only their own requests/payments/notifications, Operators access only requests assigned to them, and Admins hold platform oversight.
- Secure initial `scripts/seed.js` creating the initial Admin and starter master data without hardcoded insecure bypasses.

### Epic 2: Public Website & Dynamic Service Catalog
- Shared responsive **Navbar** (auth-aware dashboard redirect, mobile drawer) and **Footer** linking to `/about`, `/privacy`, and `/terms` (using the latest X logo if social icons are shown).
- **Home (`/`)**: Hero section, dynamic active Waste Categories showcase, Why Choose Us, 5-step How It Works, Recycling Awareness, plus 2 additional value/impact sections.
- **`/services`** and **`/waste-categories`**: Powered solely by active records from `wasteCategories` in MongoDB, including category detail modal (pricing per kg, accepted items, guidelines).

### Epic 3: Admin Master Data CRUD
- **`/admin/categories`**: Create, edit, and soft-deactivate (`isActive`) waste categories with required Cloudinary image upload validation.
- **`/admin/operators`**: Create operators via Better Auth server-side API (no raw `bcrypt` in Express), view operator workload/performance stats, and toggle `isActive`.
- **`/admin/areas`**: Create, update, and soft-deactivate service areas/zones.
- **`/admin/recycling-centers`**: Create, update, and soft-deactivate recycling centers.

### Epic 4: Customer Dashboard & Pickup Request Flow
- **`/dashboard`**: 6 KPI cards, recent pickup requests list, and request status overview.
- **`/dashboard/request-pickup`**: 5-step guided pickup request wizard (service area, waste items with estimated weights & snapshotted pricing, address/notes, preferred schedule, review & submit).
- **`/dashboard/requests`**: Searchable/filterable/paginated customer request history.
- **`/dashboard/requests/[id]`**: Visual lifecycle timeline, cancellation action (only at `REQUESTED`, `APPROVED`, or `SCHEDULED`), Stripe Pay / Retry Payment trigger at `AWAITING_PAYMENT`, and post-completion recycling summary.
- **`/dashboard/payments`**: Customer payment history & transaction statuses.
- **`/dashboard/profile`**: Profile details & phone management (preventing `role`/`isActive` tampering).

### Epic 5: Admin Request Management
- **`/admin/requests`**: Search by request number or customer name; filter by `requestStatus` and `paymentStatus`; sort and paginate.
- Approve requests and assign an active Operator.
- Reassign Operator before collection occurs.
- Reject requests with a required rejection reason.
- Cancel eligible requests (`REQUESTED`, `APPROVED`, `SCHEDULED`).

### Epic 6: Operator Collection & Final Fee Calculation
- **`/operator/dashboard`**: 5 KPI cards and workload/collection charts.
- **`/operator/requests`**: Assigned requests queue with search, filter, sort, and pagination.
- **`/operator/requests/[id]`**:
  - Schedule pickup (`APPROVED` -> `SCHEDULED`).
  - Record actual weight per item + optional Cloudinary proof (`SCHEDULED` -> `COLLECTED`), immediately triggering backend `finalFee = sum(actualWeight * savedPricePerKg)` calculation and transitioning to `AWAITING_PAYMENT`.
- **`/operator/profile`**: Operator profile and account info.

### Epic 7: Verified Stripe Payments (Challenge 4)
- Stripe Checkout Session creation from Express for requests in `AWAITING_PAYMENT`.
- Raw-body webhook handler `POST /api/webhooks/stripe` mounted with `express.raw({ type: "application/json" })` before `express.json()`.
- Strict idempotency: unique `stripeSessionId` index on `transactions` plus check for an existing `PAID` transaction per `requestId`.
- On payment failure or session cancellation/expiration: set `paymentStatus: "FAILED"` while keeping `requestStatus: "AWAITING_PAYMENT"` so the Customer can retry.
- Customer and Admin transaction ledger views reflecting verified Stripe outcomes only.

### Epic 8: Sorting, Recycling & Completion
- **`/operator/recycling`**: Dedicated workspace listing `PAID` requests ready for material sorting.
- Per-item sorting form enforcing `recyclableWeight + nonRecyclableWeight === actualWeight`, assigning an active Recycling Center, and updating `items[].processingStatus` (`PENDING` -> `PROCESSED`).
- Transition request to `COMPLETED` only when every item is `PROCESSED` and the request is `PAID`.

### Epic 9: Gemini AI Recycling Assistant & In-App Notifications
- **Gemini AI Assistant**: Express-only `@google/genai` endpoint (`GEMINI_API_KEY`, `GEMINI_MODEL` in `server/.env`) with strict system instructions forbidding fabricated collection records, payment info, or platform stats, paired with a floating multi-turn chat widget on the frontend.
- **In-App Notifications**: MongoDB-backed `notifications` collection surfaced across Customer, Operator, and Admin dashboards (request creation, approval/assignment, scheduling, collection/fee ready, payment confirmation, recycling completion, unread count & mark-as-read).

### Epic 10: Analytics Aggregations, Polish & Deployment
- **Challenge 3 (MongoDB Aggregations)**: 7 backend aggregation pipelines visualized via Recharts on Admin/Operator dashboards.
- **Challenge 1 (Search, Filter, Sort & Pagination)**: Full server-backed query support across Admin and Operator management tables.
- **UX & Error Resilience**: Skeleton loaders, confirmation dialogs on destructive/irreversible actions, Cloudinary file validation, and custom `404`, `500`, `/unauthorized`, and `/access-denied` pages.
- **Deployment & Handover**: `vercel.json` / production build readiness, deployment to Vercel, complete `README.md`, and verified demo credentials.
