import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  MapPin,
  Recycle,
  Scale,
  ShieldCheck,
  Truck,
} from "lucide-react";

const WHY_CHOOSE_ITEMS = [
  {
    icon: Truck,
    title: "Scheduled Doorstep Pickups",
    description:
      "Request multi-category pickups across active service zones with dedicated field operators and real-time status updates.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Weight-Based Billing",
    description:
      "Category per-kg rates are snapshotted at request creation. Final invoices are computed strictly from weighed collections via Stripe.",
  },
  {
    icon: Recycle,
    title: "Traceable Recycling Impact",
    description:
      "Track exact recyclable and non-recyclable material splits processed at partnered facilities before completion.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Choose Categories",
    description:
      "Browse active waste streams and transparent per-kg rates before booking.",
    icon: Recycle,
  },
  {
    step: "02",
    title: "Schedule Pickup",
    description:
      "Select your service area, date, and time window from your dashboard.",
    icon: CalendarClock,
  },
  {
    step: "03",
    title: "Weighed Collection",
    description:
      "An assigned operator weighs materials on-site and records actual weights.",
    icon: Scale,
  },
  {
    step: "04",
    title: "Verified Payment",
    description:
      "Settle your backend-computed final invoice securely with Stripe Checkout.",
    icon: CreditCard,
  },
  {
    step: "05",
    title: "Certified Sorting",
    description:
      "Materials are sorted at an active recycling center with full recovery metrics.",
    icon: CheckCircle2,
  },
];

const RECYCLING_TIPS = [
  {
    title: "Rinse & Empty Containers",
    detail:
      "Quickly rinse plastic bottles, jars, and metal cans to prevent contamination across the batch.",
  },
  {
    title: "Keep Paper & Cardboard Dry",
    detail:
      "Flatten cardboard boxes and store paper waste away from moisture for maximum fiber recovery.",
  },
  {
    title: "Separate E-Waste & Organics",
    detail:
      "Bundle cables and electronics separately from organic waste so operators can weigh each item accurately.",
  },
];

export default function HomePage() {
  return (
    <div className="bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#06281e_0%,#0d3b2c_100%)] text-white">
        {/* Subtle dot pattern & radial emerald glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(52,211,153,0.14)_1px,transparent_1px)] [background-size:24px_24px] opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-20 h-96 w-96 rounded-full bg-[#10b981]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-[#34d399]/10 blur-3xl"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-950/60 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#34d399] uppercase">
              <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Smart Waste Collection &amp; Recycling</span>
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Cleaner neighborhoods through{" "}
              <span className="text-[#34d399]">verified recycling</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-emerald-100/80 sm:text-lg sm:leading-8">
              Schedule doorstep waste pickups, pay transparently by verified
              actual weight, and track every kilogram routed to certified
              recycling centers.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#10b981] px-6 py-3.5 text-sm font-bold text-[#04150f] shadow-sm transition-colors hover:bg-[#34d399] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34d399]"
              >
                <span>Schedule Pickup</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/waste-categories"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-[#34d399]/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34d399]"
              >
                <span>Explore Categories</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl shadow-black/25">
              <Image
                src="/hero-eco.png"
                alt="Sorted emerald glass bottles, bundled kraft paper, aluminum canisters, and indoor greenery inside an EcoRoute recycling collection studio"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose EcoRoute */}
      <section
        aria-labelledby="why-choose-heading"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
            Why EcoRoute
          </p>
          <h2
            id="why-choose-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
          >
            Built for transparent, accountable waste recovery
          </h2>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Every collection follows strict price snapshots, field weight
            verification, and material-level sorting logs.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {WHY_CHOOSE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand-emerald">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5-Step How It Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="border-y border-slate-200/80 bg-white py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
                How It Works
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900"
              >
                From doorstep pickup to certified recycling in five steps
              </h2>
            </div>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-forest hover:text-brand-emerald hover:underline"
            >
              <span>Learn more about our process</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.step}
                  className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 transition-colors hover:border-emerald-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-emerald shadow-2xs ring-1 ring-slate-200/80">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-brand-forest">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-slate-600">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Service Coverage & Recycling Awareness */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-forest">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Active Coverage
            </span>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">
              Service Areas &amp; Partnered Centers
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-slate-600">
              Check covered postal zones, operating hours, and daily processing
              capacity across our active recycling center network.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/services#service-areas"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Service Areas</span>
              </Link>
              <Link
                href="/services#recycling-centers"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>Recycling Centers</span>
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
                  Recycling Awareness
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  Prepare materials for higher recovery rates
                </h2>
              </div>
              <Link
                href="/waste-categories"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-forest hover:underline"
              >
                <span>Category guidelines</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {RECYCLING_TIPS.map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-xl border border-emerald-100 bg-brand-tint/50 p-4"
                >
                  <h3 className="text-sm font-bold text-brand-forest">
                    {tip.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-slate-700">
                    {tip.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Forest CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-brand-forest px-6 py-12 text-white shadow-lg sm:px-12 sm:py-14">
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to schedule a verified doorstep pickup?
              </h2>
              <p className="mt-2 text-sm leading-6 text-emerald-100 sm:text-base">
                Create your customer account in under a minute, check live
                category rates, and follow every collection through completion.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-forest shadow-xs transition-colors hover:bg-emerald-50"
              >
                <span>Schedule Pickup</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/waste-categories"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-brand-emerald/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-emerald/50"
              >
                <span>Explore Categories</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
