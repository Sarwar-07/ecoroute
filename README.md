# EcoRoute — Smart Waste Collection & Recycling Platform

**EcoRoute** is a full-stack Smart Waste Collection & Recycling Platform built as a monorepo (`client/` + `server/`). It connects households and businesses with field collection operators and platform administrators through transparent per-kilogram pricing, a 9-stage tracked collection workflow, verified Stripe billing, material-level recycling traceability, MongoDB aggregation analytics, in-app notifications, and an AI-powered recycling assistant.

---

## Live Links & Repository

| Resource | URL |
| --- | --- |
| **Live Frontend (Next.js)** | `https://<your-client-deployment>.vercel.app` *(update before final submission)* |
| **Live Backend (Express API)** | `https://<your-server-deployment>.vercel.app` *(update before final submission)* |
| **GitHub Repository** | [https://github.com/Sarwar-07/ecoroute](https://github.com/Sarwar-07/ecoroute) |

> **Demo Credentials:** Verified **Admin**, **Operator**, and **Customer** login credentials are provided separately in the assignment submission form and are intentionally not stored in this README.

---

## User Roles & Role-Based Redirects

EcoRoute strictly enforces **3 roles**:

| Role | Default Dashboard Route | Primary Responsibilities |
| --- | --- | --- |
| **Customer (`customer`)** | `/dashboard` | Browse active waste categories, request multi-category pickups, track pickup status timelines, cancel eligible requests, pay verified Stripe invoices, review payment history, and view recycling outcomes. |
| **Operator (`operator`)** | `/operator/dashboard` | View assigned pickups & workload charts, schedule pickup windows, log actual collected weights with optional proof images, sort paid waste into recyclable vs. non-recyclable splits at active recycling centers, and mark requests completed. |
| **Admin (`admin`)** | `/admin/dashboard` | Manage waste categories (with Cloudinary images), create Operator accounts via Better Auth, manage service areas & recycling centers, approve/assign/reassign/reject pickup requests, manage user roles & active status, and monitor MongoDB aggregation analytics. |

---

## Implemented Features

### Public Website
- **Home (`/`)**: High-contrast dark forest-green hero with `Schedule Pickup` and `Explore Services` CTAs, **live MongoDB Dynamic Waste Categories** section, **Why Choose EcoRoute**, 5-step **How It Works**, **Active Coverage**, **Recycling Awareness**, and harmonized bottom CTA banner.
- **Services (`/services`)**: Dynamic catalog reading active `wasteCategories`, `serviceAreas`, and `recyclingCenters` with area filter dropdown/chips.
- **Waste Categories (`/waste-categories`)**: Active-only category grid with search filter, category images, accepted examples, per-kg rate badges, accessible `<dialog>` details/guidelines modal, and role-aware `Request Pickup` CTA.
- **Informational & Legal Pages**: `/about`, `/privacy`, and `/terms`.

### Authentication, Security & RBAC
- **Better Auth + MongoDB Adapter** hosted in `client/` supporting email/password registration & login plus **Google OAuth** (`prompt: "select_account"`).
- **Role-Aware Post-OAuth Redirect**: `/auth-redirect` routes authenticated users to `/dashboard`, `/operator/dashboard`, or `/admin/dashboard` based on their role.
- **JWT Bearer Bridge**: `/api/auth/token` exchanges an active Better Auth session for a signed JWT sent to Express via `Authorization: Bearer <token>`, verified by `verifyJWT` and guarded by `authorizeRoles` on protected endpoints.
- **Strict Role Guards**: Public signup creates `customer` accounts only; `/dashboard/*` is restricted to `customer`, `/operator/*` to `operator`, and `/admin/dashboard/*` to `admin` (unauthorized role access redirects to `/access-denied`).
- **Admin-Only Operator Creation**: Admins create new Operator accounts via protected Next.js route `POST /api/admin/operators` using Better Auth's `admin()` plugin (`auth.api.createUser`), preserving the Admin's own active session.

### 9-Stage Collection & Recycling Workflow
- Separate status tracking fields on every request:
  - **`requestStatus`**: `REQUESTED` → `APPROVED` → `SCHEDULED` → `COLLECTED` → `AWAITING_PAYMENT` → `PAID` → `COMPLETED` (plus `REJECTED` and `CANCELLED`).
  - **`paymentStatus`**: `UNPAID` | `PENDING` | `PAID` | `FAILED`.
  - **`items[].processingStatus`**: `PENDING` | `PROCESSED`.
- **Unique Request Numbers** (`REQ-YYYYMMDD-XXXX`) generated on creation with snapshotted `savedPricePerKg` and `categoryName`.
- **Cancellation Rules**: Allowed only when `requestStatus` is `REQUESTED`, `APPROVED`, or `SCHEDULED`.
- **Backend-Only Fee Math**: `finalFee = sum(actualWeight * savedPricePerKg)` computed exclusively on the Express backend after collection.
- **Recycling Split & Completion Gate**: Requires `recyclableWeight + nonRecyclableWeight === actualWeight` for every item and `paymentStatus === "PAID"` with all items `PROCESSED` before marking `COMPLETED`.

### Verified Stripe Payments
- Checkout sessions created server-side via `POST /api/payments/create-checkout-session`, strictly gated to `requestStatus === "AWAITING_PAYMENT"` and billed from backend-calculated `finalFee`.
- Raw-body webhook mounted at **`POST /api/payments/webhook`** **before** `express.json()` for signature verification.
- Idempotent processing with a unique `stripeSessionId` index on `transactions` plus duplicate `PAID` transaction protection.
- Failed/expired payments keep `requestStatus: "AWAITING_PAYMENT"` and set `paymentStatus: "FAILED"` so customers can retry.
- **Customer Payment History (`/dashboard/payments`)**: Powered by `GET /api/payments/my` with search, status filter, summary KPI cards, and transaction details modal.

### Gemini AI Waste Management Assistant
- Dedicated Express endpoint `POST /api/ai/chat` powered by `@google/genai` with a focused system instruction covering live waste categories, preparation/recycling tips, EcoRoute's workflow, and strict rules forbidding fabricated pickup records, payment data, or live platform stats.
- Global floating **Eco AI Assistant** chat widget (`client/src/components/ai/EcoAiAssistant.jsx`) with quick-prompt chips, multi-turn history, typing indicator, error handling with retry, and conversation reset.

### In-App Notifications, Media Uploads & Analytics
- **In-App MongoDB Notifications**: Persistent notifications (`GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`) surfaced via the `NotificationBell` dropdown in both the public Navbar and all three dashboard portals.
- **Cloudinary Image Uploads**: Authenticated multipart upload endpoints (`POST /api/upload/image`) enforcing JPG/PNG/WebP and 5 MB max size for waste category images, user profile avatars (all 3 roles), and operator collection proof photos.
- **MongoDB Aggregation Analytics & Recharts**:
  - `GET /api/analytics/admin` — 8 KPI cards (`Total Customers`, `Total Operators`, `Total Requests`, `Active Workflow`, `Completed`, `Total Waste Collected`, `Total Recycled Waste`, `Total Paid Revenue`) and 7 responsive Recharts charts (monthly requests/weight, monthly revenue, waste by category, recycled vs. non-recycled split, area-wise collection, recycling center performance, status distribution).
  - `GET /api/analytics/operator` — operator-scoped status distribution, category weights, and collected/recycled totals.

### UX & Error Handling
- Responsive mobile, tablet, and desktop layouts with consistent EcoRoute deep-forest / emerald / mint design tokens and ambient textured surfaces (`EcoSurfaceBackground`).
- Loading skeletons across pages and tables, confirmation dialogs for destructive actions, toast feedback via Sonner, and custom **404** (`not-found.jsx`), **500** (`error.jsx` & `global-error.jsx`), **`/unauthorized`**, and **`/access-denied`** pages.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | Next.js 16 (App Router, JavaScript), React 19, Tailwind CSS v4, Lucide Icons, Recharts, Framer Motion, React Hook Form + Zod, Sonner |
| **Auth** | Better Auth + `@better-auth/mongo-adapter`, Google OAuth, `admin()` plugin, `jsonwebtoken` |
| **Backend (`server/`)** | Node.js, Express 5 (Modular Architecture under `src/modules/`), MongoDB + Mongoose, Zod |
| **Integrations** | Stripe SDK (Checkout & raw-body Webhooks), Cloudinary + Multer, Google Gemini (`@google/genai`) |

---

## Local Setup Guide

### Prerequisites
- Node.js 20+ and npm
- MongoDB Atlas (or local MongoDB instance)
- Stripe test account & keys
- Cloudinary account (for image uploads)
- Google Gemini API key
- Google OAuth client credentials *(optional for local email/password testing)*

### 1. Clone the Repository
```bash
git clone https://github.com/Sarwar-07/ecoroute.git
cd ecoroute
```

### 2. Configure Backend (`server/`)
Install dependencies and copy the environment template:
```bash
cd server
npm install
cp .env.example .env
```

Set these variables in `server/.env` (**variable names only — never commit real values**):
- `PORT`
- `NODE_ENV`
- `MONGODB_URI`
- `DB_NAME`
- `CLIENT_URL`
- `JWT_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

*(Note: `JWT_SECRET`, `MONGODB_URI`, and `DB_NAME` must match `client/.env.local`.)*

Seed starter users, waste categories, service areas, and recycling centers (idempotent):
```bash
node src/scripts/seed.js
```

Start the Express API server:
```bash
npm run dev
```

### 3. Configure Frontend (`client/`)
In a new terminal:
```bash
cd client
npm install
cp .env.local.example .env.local
```

Set these variables in `client/.env.local` (**variable names only — never commit real values**):
- `NEXT_PUBLIC_API_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `MONGODB_URI`
- `DB_NAME`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `JWT_SECRET`

Start the Next.js development server:
```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Stripe Webhook Endpoint
Configure your Stripe webhook endpoint (via Stripe Dashboard in production or Stripe CLI locally) to send events to:
```text
POST <LIVE_OR_LOCAL_BACKEND_URL>/api/payments/webhook
```
Recommended events:
- `checkout.session.completed`
- `checkout.session.expired`
- `checkout.session.async_payment_failed`

---

## Project Structure

```text
ecoroute/
├── client/                    # Next.js App Router frontend + Better Auth API handlers
│   └── src/
│       ├── app/               # (public), (auth), dashboard, operator, admin, api, error pages
│       ├── components/        # shared, home, dashboard, charts, ai, EcoSurfaceBackground
│       └── lib/               # auth, auth-client, api, category-images, role-redirect
├── server/                    # Express 5 modular REST API
│   └── src/
│       ├── config/            # env, db, stripe, cloudinary, gemini
│       ├── middlewares/       # verifyJWT, authorizeRoles, upload, errorHandler
│       ├── modules/           # ai, analytics, areas, categories, notifications,
│       │                      # payments, pickups, recyclingCenters, uploads, users
│       ├── scripts/seed.js    # Idempotent starter seed script
│       ├── app.js             # Express app (raw Stripe webhook mounted before express.json)
│       └── server.js          # HTTP server entry point
└── README.md
```
