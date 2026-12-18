import Link from "next/link";
import { Leaf } from "lucide-react";

const PLATFORM_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste Categories" },
  { href: "/about", label: "About Us" },
];

const LEGAL_ACCOUNT_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/login", label: "Sign In" },
  { href: "/register", label: "Create Account" },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>EcoRoute</span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-slate-400">
              Smart waste collection, transparent weight-based pricing, and
              verifiable recycling operations for cleaner communities.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold tracking-wider text-white uppercase">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-slate-400 transition-colors hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold tracking-wider text-white uppercase">
              Legal &amp; Access
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {LEGAL_ACCOUNT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-slate-400 transition-colors hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; 2026 EcoRoute. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-500">Follow updates on</span>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="EcoRoute on X"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-800 text-slate-400 transition-colors hover:border-emerald-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 fill-current"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
