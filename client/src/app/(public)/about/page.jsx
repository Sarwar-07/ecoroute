import Link from "next/link";
import { ArrowRight, Leaf, Recycle, ShieldCheck, Users } from "lucide-react";

export const metadata = {
  title: "About EcoRoute | Smart Waste Collection & Recycling",
  description:
    "Learn how EcoRoute connects households, field operators, and recycling centers with transparent weight-based pricing.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <section className="space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-800 uppercase">
          <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
          About EcoRoute
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Building accountable, measurable recycling workflows
        </h1>
        <p className="max-w-3xl text-base leading-7 text-slate-600">
          EcoRoute is a smart waste collection and recycling platform designed
          to replace guesswork with clear scheduling, locked per-kilogram
          pricing, verified Stripe payments, and material-level sorting
          traceability.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <Users className="h-7 w-7 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Three Clear Roles
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Customers request pickups and track sorting outcomes, Operators
            weigh and sort materials in the field, and Admins oversee coverage,
            rates, and assignments.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <ShieldCheck
            className="h-7 w-7 text-emerald-600"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Verified Billing Integrity
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Category prices are snapshotted when a request is submitted. Final
            fees are computed exclusively on the backend from actual collected
            weights and confirmed via Stripe webhooks.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <Recycle className="h-7 w-7 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Closed-Loop Traceability
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Paid collections are weighed into recyclable and non-recyclable
            streams at active recycling centers before a request is marked
            completed.
          </p>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Ready to schedule your first pickup?
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Explore accepted waste categories or create a customer account in
            under a minute.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/waste-categories"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            Waste Categories
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
