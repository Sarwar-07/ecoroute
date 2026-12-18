import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

export const metadata = {
  title: "Privacy Policy | EcoRoute",
  description:
    "How EcoRoute collects, protects, and processes account, pickup, payment, and media information.",
};

export default function PrivacyPage() {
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
            Privacy <span className="text-emerald-600">Policy</span>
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
              1. Information We Collect
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              When you register or submit a pickup request on EcoRoute, we
              collect your name, email address, phone number, service area,
              pickup address, and waste item details necessary to coordinate
              collection and sorting.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              2. Payments &amp; Media Storage
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Card and payment details are processed directly by Stripe
              Checkout. EcoRoute stores only verified Stripe session identifiers,
              payment status, and transaction totals—never raw card numbers.
              Uploaded category or collection proof images are stored securely
              via Cloudinary.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              3. AI Recycling Assistant
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Questions submitted to the EcoRoute recycling assistant are routed
              through our backend API for general waste-sorting guidance and do
              not expose private payment records.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              4. Access &amp; Security
            </h2>
            <p className="text-sm leading-7 text-slate-600">
              Account data is protected with role-based access controls and
              signed session tokens. Customers only view their own requests and
              payments, while Operators only view collections assigned to them.
            </p>
          </section>
        </div>
        </article>
      </EcoSurfaceBackground>
    </div>
  );
}
