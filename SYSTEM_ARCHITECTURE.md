# EcoRoute — System Architecture Blueprint

This document outlines the monorepo structure, MongoDB/Mongoose data model, request lifecycle state machine, and Challenge 3 analytics aggregations for **EcoRoute**.

---

## 1. Monorepo Directory Layout

```text
ecoroute/
├── AGENTS.md
├── PRODUCT_DISCOVERY.md
├── SYSTEM_ARCHITECTURE.md
├── .gitignore
├── client/
│   └── src/
│       ├── app/
│       │   ├── (public)/          # Home (/), /services, /waste-categories, /about, /privacy, /terms
│       │   ├── (auth)/            # /login, /register (role-aware redirect)
│       │   ├── dashboard/         # Customer portal (/dashboard, request-pickup, requests, requests/[id], payments, profile)
│       │   ├── operator/          # Operator portal (/operator/dashboard, requests, requests/[id], recycling, profile)
│       │   ├── admin/             # Admin portal (/admin/dashboard, categories, operators, areas, recycling-centers, requests)
│       │   ├── api/               # Better Auth route handlers & protected server-side operator provisioning
│       │   ├── unauthorized/      # Custom 401 / unauthenticated page
│       │   └── access-denied/     # Custom 403 / wrong-role page
│       ├── components/            # Shared UI, Navbar, Footer, Skeletons, Charts, AI Widget, Notification Bell
│       └── lib/                   # Auth client, API fetcher (Bearer JWT), validators, formatters
└── server/
    ├── vercel.json
    └── src/
        ├── config/                # DB connection, env validation, Cloudinary, Stripe, Gemini clients
        ├── middlewares/           # JWT verification, RBAC role guard, ownership guard, error handler, upload validation
        ├── modules/
        │   ├── users/             # Profile read/update, operator stats & Admin operator management helpers
        │   ├── categories/        # wasteCategories CRUD + soft-deactivate (.model, .service, .controller, .route)
        │   ├── areas/             # serviceAreas CRUD + soft-deactivate
        │   ├── recyclingCenters/  # recyclingCenters CRUD + soft-deactivate
        │   ├── requests/          # collectionRequests lifecycle, fee math, sorting & completion
        │   ├── payments/          # Stripe checkout session + raw webhook handler + transactions ledger
        │   ├── notifications/     # In-app notifications creation, listing & read state
        │   ├── analytics/         # 7 MongoDB aggregation pipelines (Challenge 3)
        │   └── ai/                # Express-only @google/genai recycling assistant endpoint
        ├── scripts/
        │   └── seed.js            # Idempotent initial Admin + starter master data seed
        ├── app.js                 # Express app (mounts raw Stripe webhook BEFORE express.json())
        └── server.js              # Local HTTP server entry point
```

---

## 2. Database Collections (MongoDB + Mongoose / Better Auth)

EcoRoute uses **7 logical collection groups** in MongoDB:

1. **Better Auth Identity Collections (`user`, `account`, `session`)**
   - Managed by Better Auth + MongoDB adapter in `client/`.
   - Extended `user` fields: `phone` (String), `role` (`"customer" | "operator" | "admin"`, default `"customer"`), `isActive` (Boolean, default `true`).
   - Users cannot self-modify `role` or `isActive`. Operators are created exclusively via Better Auth's server-side API triggered by an authenticated Admin.

2. **`wasteCategories`**
   - Single source of truth for `/services`, `/waste-categories`, and pickup request items.
   - Fields: `name`, `slug`, `description`, `pricePerKg` (Number), `imageUrl` (required Cloudinary URL), `imagePublicId`, `acceptedItems` ([String]), `guidelines` (String), `isActive` (Boolean, default `true`), timestamps.

3. **`serviceAreas`**
   - Geographic pickup zones managed by Admin.
   - Fields: `name`, `city`, `postalCodes` ([String]), `description`, `isActive` (Boolean, default `true`), timestamps.

4. **`recyclingCenters`**
   - Active sorting & recycling facilities where paid waste streams are processed.
   - Fields: `name`, `address`, `areaId` (ObjectId ref `serviceAreas` or String), `contactPhone`, `acceptedCategories` ([ObjectId ref `wasteCategories`]), `capacityKgPerDay`, `isActive` (Boolean, default `true`), timestamps.

5. **`collectionRequests`**
   - Core operational entity with **three separate status fields**:
     - `requestNumber` (unique human-readable ID, e.g. `REQ-YYYYMMDD-XXXX`)
     - `customerId` (ref `user`), `operatorId` (ref `user`, nullable until assigned), `areaId` (ref `serviceAreas`)
     - `pickupAddress`, `preferredDate`, `scheduledDate`, `notes`, `rejectionReason`, `cancellationReason`
     - `requestStatus`: `"REQUESTED" | "APPROVED" | "REJECTED" | "SCHEDULED" | "COLLECTED" | "AWAITING_PAYMENT" | "PAID" | "COMPLETED" | "CANCELLED"`
     - `paymentStatus`: `"UNPAID" | "PENDING" | "PAID" | "FAILED"`
     - `items[]`:
       - `categoryId` (ref `wasteCategories`)
       - `categoryName` (snapshotted on creation)
       - `savedPricePerKg` (snapshotted on creation)
       - `estimatedWeight` (Number)
       - `actualWeight` (Number, entered by Operator on collection)
       - `recyclableWeight` (Number, entered during sorting)
       - `nonRecyclableWeight` (Number, entered during sorting)
       - `recyclingCenterId` (ref `recyclingCenters`)
       - `processingStatus`: `"PENDING" | "PROCESSED"`
     - `collectionProofUrl` (optional Cloudinary URL)
     - `finalFee` (Number, computed exclusively on backend as `sum(actualWeight * savedPricePerKg)`)
     - `collectedAt`, `paidAt`, `completedAt`, timestamps.

6. **`transactions`**
   - Verified Stripe payment ledger.
   - Fields: `requestId` (ref `collectionRequests`), `customerId` (ref `user`), `amount` (Number), `currency` (String), `stripeSessionId` (String, **unique index**), `stripePaymentIntentId` (String), `status` (`"PENDING" | "PAID" | "FAILED"`), `paidAt`, `failureReason`, timestamps.
   - Idempotency enforced by unique `stripeSessionId` index plus backend guard preventing duplicate `PAID` transactions for the same `requestId`.

7. **`notifications`**
   - Persistent in-app notifications for Customers, Operators, and Admins.
   - Fields: `recipientId` (ref `user`), `role` (`"customer" | "operator" | "admin"`), `title`, `message`, `type`, `relatedRequestId` (ref `collectionRequests`), `isRead` (Boolean, default `false`), timestamps.

---

## 3. End-to-End Request Status Lifecycle

```text
  [Customer Submits]
          │
          ▼
     REQUESTED ──────────────────────► REJECTED (Admin rejects w/ reason)
       │    │
       │    └────────────────────────► CANCELLED (Customer/Admin cancels)
       ▼
    APPROVED (Admin assigns active Operator; may reassign before collection)
       │    │
       │    └────────────────────────► CANCELLED (Customer/Admin cancels)
       ▼
    SCHEDULED (Operator sets pickup schedule)
       │    │
       │    └────────────────────────► CANCELLED (Customer/Admin cancels)
       ▼
    COLLECTED (Operator records actual weights + optional proof)
       │
       ▼  (Backend computes finalFee = sum(actualWeight * savedPricePerKg))
  AWAITING_PAYMENT ◄──┐ (paymentStatus: UNPAID -> PENDING -> FAILED on cancel/fail;
       │              │  Customer can retry Stripe Checkout)
       │ (Stripe Webhook verifies payment; paymentStatus = PAID)
       ▼
     PAID (Items enter Operator /operator/recycling queue with processingStatus: PENDING)
       │
       ▼ (All items PROCESSED with recyclableWeight + nonRecyclableWeight === actualWeight
       │  at an active recycling center)
   COMPLETED
```

---

## 4. Required MongoDB Aggregations (Challenge 3)

All 7 analytical metrics are computed via MongoDB Aggregation Pipelines in `server/src/modules/analytics/` and rendered with Recharts:

1. **Collected Waste by Category**
   - Unwinds `items` on collected/paid/completed requests, groups by `items.categoryId` / `items.categoryName`, and sums `actualWeight` (and request/item counts).
2. **Recyclable vs. Non-Recyclable Breakdown**
   - Filters `PROCESSED` items on completed/processed requests and sums `recyclableWeight` vs. `nonRecyclableWeight` (overall ratio and per-category breakdown).
3. **Monthly Waste Collection**
   - Groups collected requests by year/month (`$dateToString` or `$year`/`$month` on `collectedAt`/`createdAt`) and sums total `actualWeight` and request volume.
4. **Monthly Revenue**
   - Filters `transactions` where `status: "PAID"`, groups by year/month of `paidAt`/`createdAt`, and sums verified `amount`.
5. **Area-Wise Collection**
   - Groups collected requests by `areaId`, `$lookup`s `serviceAreas` for area name/city, and aggregates total `actualWeight`, `finalFee`, and request counts.
6. **Recycling Center Performance**
   - Unwinds `items` where `processingStatus: "PROCESSED"`, groups by `items.recyclingCenterId`, `$lookup`s `recyclingCenters`, and sums processed `recyclableWeight`, `nonRecyclableWeight`, and `actualWeight`.
7. **Request Status Distribution**
   - Groups all `collectionRequests` by `requestStatus` and computes counts and percentage shares across the full lifecycle.
