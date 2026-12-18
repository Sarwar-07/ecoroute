import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Recycle, ShieldCheck } from "lucide-react";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

const AUTH_HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Locked Per-Kg Rates",
    detail: "Category rates are snapshotted at request creation.",
  },
  {
    icon: CheckCircle2,
    title: "Field-Verified Weights",
    detail: "Final fees are calculated strictly from weighed collections.",
  },
  {
    icon: Recycle,
    title: "Certified Recycling Split",
    detail: "Track exact recyclable recovery at partnered facilities.",
  },
];

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-emerald-50/90 via-slate-50 to-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-5 flex items-center justify-between lg:justify-end">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald lg:hidden"
          >
            <Image
              src="/logo.png"
              alt="EcoRoute"
              width={752}
              height={210}
              priority
              className="h-9 w-auto object-contain"
            />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-emerald-200 hover:bg-brand-tint/60 hover:text-brand-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-emerald-950/5 lg:grid-cols-12">
          <aside className="hidden lg:col-span-5 lg:block">
            <EcoSurfaceBackground
              variant="dark"
              className="h-full"
              contentClassName="flex h-full flex-col justify-between p-10 text-white"
            >
              <div className="space-y-6">
                <Link
                  href="/"
                  className="inline-flex items-center rounded-2xl bg-white px-4 py-2.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Image
                    src="/logo.png"
                    alt="EcoRoute"
                    width={752}
                    height={210}
                    priority
                    className="h-9 w-auto object-contain"
                  />
                </Link>

                <div>
                  <p className="text-xs font-semibold tracking-wider text-emerald-200 uppercase">
                    Smart Waste Collection
                  </p>
                  <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight">
                    Accountable pickups from doorstep to recycling center.
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-emerald-100/90">
                    Manage scheduled collections, verify actual weight billing
                    via Stripe, and inspect closed-loop sorting outcomes.
                  </p>
                </div>

                <ul className="space-y-4 pt-2">
                  {AUTH_HIGHLIGHTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.title} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-emerald/40 text-emerald-100 ring-1 ring-emerald-400/30">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {item.title}
                          </p>
                          <p className="text-xs leading-5 text-emerald-100/80">
                            {item.detail}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <p className="border-t border-emerald-700/60 pt-5 text-xs text-emerald-100/75">
                Role-protected portals for Customers, Operators, and Admins.
              </p>
            </EcoSurfaceBackground>
          </aside>

          <main className="p-6 sm:p-10 lg:col-span-7">{children}</main>
        </div>
      </div>
    </div>
  );
}
