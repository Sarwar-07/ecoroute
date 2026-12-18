import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/waste-categories", label: "Waste Categories" },
  { href: "/services#service-areas", label: "Service Areas" },
  { href: "/services#recycling-centers", label: "Recycling Centers" },
  { href: "/dashboard", label: "Dashboard" },
];

const COMPANY_LEGAL_LINKS = [
  { href: "/about", label: "About & How It Works" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/login", label: "Sign In" },
  { href: "/register", label: "Create Account" },
];

export default function Footer() {
  return (
    <footer className="border-t border-emerald-200/10 text-emerald-50/80">
      <EcoSurfaceBackground variant="dark" subtle>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Mission */}
            <div className="space-y-4 lg:col-span-4">
              <Link
                href="/"
                className="inline-flex items-center rounded-xl bg-white px-3.5 py-2 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-mint"
              >
                <Image
                  src="/logo.png"
                  alt="EcoRoute"
                  width={752}
                  height={210}
                  className="h-8 w-auto object-contain"
                />
              </Link>
              <p className="max-w-sm text-sm leading-6 text-emerald-100/75">
                Smart doorstep waste collection, transparent weight-based
                pricing, and traceable recycling operations built for cleaner,
                more accountable neighborhoods.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="EcoRoute on X"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-200/15 bg-white/5 text-emerald-100/80 transition-colors hover:border-emerald-300/40 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-mint"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 fill-current"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <span className="text-xs text-emerald-100/65">
                  Verified collection &amp; sorting updates
                </span>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-3">
              <h2 className="text-xs font-semibold tracking-wider text-white uppercase">
                Quick Links
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {QUICK_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-emerald-100/75 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-mint"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company & Legal */}
            <div className="lg:col-span-2">
              <h2 className="text-xs font-semibold tracking-wider text-white uppercase">
                Platform
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {COMPANY_LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-emerald-100/75 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-mint"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div className="lg:col-span-3">
              <h2 className="text-xs font-semibold tracking-wider text-white uppercase">
                Contact &amp; Dispatch
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-emerald-100/75">
                <li className="flex items-start gap-2.5">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <a
                    href="mailto:support@ecoroute.eco"
                    className="transition-colors hover:text-white"
                  >
                    support@ecoroute.eco
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>+1 (800) 555-0194</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>Sat&ndash;Thu, 8:00 AM &ndash; 6:00 PM</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>Green Operations Hub, Metro Eco District</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-emerald-200/10 pt-6 text-xs text-emerald-100/70 sm:flex-row">
            <p>&copy; 2026 EcoRoute. All rights reserved.</p>
            <p className="text-emerald-100/55">
              Transparent weight-based billing &amp; certified recycling routing.
            </p>
          </div>
        </div>
      </EcoSurfaceBackground>
    </footer>
  );
}
