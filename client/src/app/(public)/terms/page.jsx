import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

export const metadata = {
  title: "Terms of Service | EcoRoute",
  description:
    "Terms governing EcoRoute waste pickup scheduling, cancellations, weight-based pricing, and payments.",
};

export default function TermsPage() {
  return (
    <div className="w-full overflow-x-clip bg-[#f4fbf7]">
      <section className="relative overflow-hidden border-b border-emerald-900/5 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(52,211,153,0.08),transparent_50%),linear-gradient(180deg,#ffffff_0%,#fbfffd_68%,#f4fbf7_100%)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-60 w-60 rounded-full bg-brand-mint/15 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <span className="inline-flex rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold tracking-wider text-brand-forest uppercase shadow-2xs">
            Legal
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Terms of <span className="text-emerald-600">Service</span>
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Effective Date: December 2026
          </p>
        </div>
      </section>

      <EcoSurfaceBackground>
        <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-10">
          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              1. Pickup Requests &amp; Cancellations
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Customers may submit pickup requests for active waste categories
              and supported service areas. Requests may be cancelled only while
              their status is Requested, Approved, or Scheduled—prior to
              physical waste collection.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              2. Weight-Based Final Fee Calculation
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Per-kilogram category prices are snapshotted when your request is
              created. Once an assigned Operator records actual collected
              weights, EcoRoute&apos;s backend calculates your final fee from
              those verified weights and snapshotted rates.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              3. Verified Stripe Payments &amp; Retries
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Invoices in Awaiting Payment status are settled via Stripe
              Checkout. Payment completion is confirmed exclusively through
              verified Stripe webhooks. If a payment fails or is cancelled, the
              invoice remains open so you can retry checkout safely.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              4. Material Preparation &amp; Sorting
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Customers agree to prepare materials according to each
              category&apos;s guidelines and exclude hazardous items not listed
              in the active catalog. Paid collections are routed to active
              recycling centers for final recyclable and non-recyclable sorting.
            </p>
          </section>
        </div>
        </article>
      </EcoSurfaceBackground>
    </div>
  );
}
