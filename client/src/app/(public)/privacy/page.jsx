export const metadata = {
  title: "Privacy Policy | EcoRoute",
  description:
    "How EcoRoute collects, protects, and processes account, pickup, payment, and media information.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Effective Date: December 2026
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          1. Information We Collect
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          When you register or submit a pickup request on EcoRoute, we collect
          your name, email address, phone number, service area, pickup address,
          and waste item details necessary to coordinate collection and sorting.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          2. Payments &amp; Media Storage
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          Card and payment details are processed directly by Stripe Checkout.
          EcoRoute stores only verified Stripe session identifiers, payment
          status, and transaction totals—never raw card numbers. Uploaded
          category or collection proof images are stored securely via
          Cloudinary.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          3. AI Recycling Assistant
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          Questions submitted to the EcoRoute recycling assistant are routed
          through our backend API for general waste-sorting guidance and do not
          expose private payment records.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          4. Access &amp; Security
        </h2>
        <p className="text-sm leading-7 text-slate-600">
          Account data is protected with role-based access controls and signed
          session tokens. Customers only view their own requests and payments,
          while Operators only view collections assigned to them.
        </p>
      </section>
    </article>
  );
}
