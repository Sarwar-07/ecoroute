import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Leaf,
  Recycle,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

export const metadata = {
  title: "About & How It Works | EcoRoute",
  description:
    "Learn how EcoRoute connects households, field operators, and recycling centers with transparent weight-based pricing.",
};

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Choose Waste Categories",
    detail:
      "Review live admin-managed categories, accepted items, and per-kilogram rates.",
    icon: Recycle,
  },
  {
    number: "02",
    title: "Submit Pickup Request",
    detail:
      "Select your service area, address, preferred date, and estimated weights.",
    icon: CalendarClock,
  },
  {
    number: "03",
    title: "Weighed Doorstep Collection",
    detail:
      "An assigned operator weighs each item on-site and logs verified actual weights.",
    icon: Scale,
  },
  {
    number: "04",
    title: "Verified Stripe Checkout",
    detail:
      "Your final fee is computed on the backend from actual weight and confirmed via Stripe.",
    icon: CreditCard,
  },
  {
    number: "05",
    title: "Center Sorting & Completion",
    detail:
      "Materials are split into recyclable and non-recyclable totals at an active facility.",
    icon: CheckCircle2,
  },
];

export default function AboutPage() {
  return (
    <div className="w-full overflow-x-clip bg-[#f4fbf7]">
      {/* Page Hero */}
      <section className="border-b border-emerald-200/10">
        <EcoSurfaceBackground variant="dark">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-200 uppercase">
                <Leaf className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                About EcoRoute
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Building accountable, measurable{" "}
                <span className="text-emerald-300">recycling workflows</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-emerald-50/75 sm:text-lg">
                EcoRoute is a smart waste collection and recycling platform
                designed to replace guesswork with clear scheduling, locked
                per-kilogram pricing, verified Stripe payments, and material-level
                sorting traceability.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-emerald px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-black/20 transition-colors hover:bg-brand-mint"
                >
                  <span>Schedule Pickup</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/waste-categories"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
                >
                  <span>Explore Categories</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white p-6 shadow-2xl shadow-black/30 sm:p-7">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-forest">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Platform at a Glance
                      </p>
                      <p className="text-xs text-slate-500">
                        Built for transparent operations
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-forest">
                    Verified
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: Users,
                      title: "3 Role Portals",
                      detail: "Customer, Operator, and Admin views",
                    },
                    {
                      icon: Scale,
                      title: "Locked Per-Kg Rates",
                      detail: "Snapshotted at request creation",
                    },
                    {
                      icon: CreditCard,
                      title: "Stripe-Verified Billing",
                      detail: "Confirmed via webhook & final weight",
                    },
                    {
                      icon: CheckCircle2,
                      title: "9-Stage Tracking",
                      detail: "From pickup request to sorting report",
                    },
                  ].map((fact) => {
                    const Icon = fact.icon;
                    return (
                      <div
                        key={fact.title}
                        className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-emerald ring-1 ring-slate-200/80">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <p className="mt-2.5 text-sm font-bold text-slate-900">
                          {fact.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-slate-600">
                          {fact.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </EcoSurfaceBackground>
      </section>

      <EcoSurfaceBackground>
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
        {/* Core Pillars */}
        <section aria-labelledby="pillars-heading">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand-emerald">
                <Users className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2
                id="pillars-heading"
                className="mt-4 text-lg font-bold text-slate-900"
              >
                Three Clear Roles
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Customers request pickups and track sorting outcomes, Operators
                weigh and sort materials in the field, and Admins oversee
                coverage, rates, and assignments.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand-emerald">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Verified Billing Integrity
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Category prices are snapshotted when a request is submitted.
                Final fees are computed exclusively on the backend from actual
                collected weights and confirmed via Stripe webhooks.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand-emerald">
                <Recycle className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Closed-Loop Traceability
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Paid collections are weighed into recyclable and non-recyclable
                streams at active recycling centers before a request is marked
                completed.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          aria-labelledby="about-workflow-heading"
          className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-10"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
              How EcoRoute Works
            </p>
            <h2
              id="about-workflow-heading"
              className="mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl"
            >
              Five verified steps from request to recycling report
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-emerald ring-1 ring-slate-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-brand-forest">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-slate-600">
                    {step.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Forest CTA Banner */}
        <section>
          <EcoSurfaceBackground
            variant="dark"
            className="rounded-3xl border border-emerald-200/15 shadow-xl"
            contentClassName="flex flex-wrap items-center justify-between gap-6 p-8 text-white sm:p-10"
          >
            <div>
              <h2 className="text-2xl font-bold">
                Ready to schedule your first pickup?
              </h2>
              <p className="mt-1.5 text-sm text-emerald-50/75">
                Explore accepted waste categories or create a customer account in
                under a minute.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/waste-categories"
                className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                Waste Categories
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-forest shadow-xs transition-colors hover:bg-emerald-50"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </EcoSurfaceBackground>
        </section>
        </div>
      </EcoSurfaceBackground>
    </div>
  );
}
