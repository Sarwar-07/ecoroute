import Link from "next/link";
import { ArrowRight, Recycle, ShieldCheck, Truck } from "lucide-react";

export default function HomePage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-800 uppercase">
          <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
          Smart Waste Collection &amp; Recycling
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Cleaner neighborhoods through{" "}
          <span className="text-emerald-700">verified recycling</span>
        </h1>
        <p className="mt-5 text-lg leading-8 text-slate-600">
          Schedule doorstep waste pickups, pay transparently by verified actual
          weight, and track every kilogram routed to certified recycling centers.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <span>Request a Pickup</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <span>Explore Waste Categories</span>
          </Link>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <Truck className="h-7 w-7 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Scheduled Doorstep Pickups
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Submit multi-category requests across supported service areas with
            assigned field operators.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <ShieldCheck
            className="h-7 w-7 text-emerald-600"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Verified Stripe Billing
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Final fees are calculated from actual weighed waste using locked
            per-kg category rates.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <Recycle className="h-7 w-7 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Transparent Sorting Impact
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            See exact recyclable vs. non-recyclable outcomes processed at active
            recycling facilities.
          </p>
        </div>
      </div>
    </section>
  );
}
