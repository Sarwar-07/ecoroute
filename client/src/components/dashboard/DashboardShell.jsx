"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { getRoleLabel } from "@/lib/role-redirect";
import UserAvatar from "@/components/shared/UserAvatar";
import NotificationBell from "@/components/shared/NotificationBell";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

function DashboardShellContent({
  portalLabel,
  brandHref,
  navLinks,
  user,
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [openPathname, setOpenPathname] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  const mobileOpen = openPathname === pathname;

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenPathname(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const isLinkActive = (href) => {
    if (href === brandHref) return pathname === brandHref;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await signOut();
      toast.success("Signed out successfully");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f6fcf9] text-foreground">
      <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setOpenPathname((prev) =>
                  prev === pathname ? null : pathname
                )
              }
              aria-expanded={mobileOpen}
              aria-controls="portal-mobile-nav"
              aria-label={mobileOpen ? "Close portal menu" : "Open portal menu"}
              className="inline-flex items-center justify-center rounded-xl border border-emerald-950/10 bg-white p-2 text-slate-700 hover:bg-emerald-50/60 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              href={brandHref}
              className="inline-flex shrink-0 items-center rounded-xl py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
            >
              <Image
                src="/logo.png"
                alt="EcoRoute"
                width={752}
                height={210}
                priority
                className="h-8 w-auto object-contain sm:h-9"
              />
            </Link>

            <span className="hidden rounded-full border border-emerald-200 bg-brand-tint px-3 py-0.5 text-xs font-semibold text-brand-forest sm:inline-flex">
              {portalLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell user={user} />
            <div className="hidden items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50/90 py-1 pr-3 pl-1.5 text-xs md:inline-flex">
              <UserAvatar
                user={user}
                sizeClass="h-6 w-6"
                textClass="text-[10px]"
              />
              <span className="max-w-[160px] truncate font-semibold text-slate-800">
                {user.name || user.email}
              </span>
              <span className="rounded-full bg-brand-tint px-2 py-0.5 font-semibold text-brand-forest">
                {getRoleLabel(user.role)}
              </span>
            </div>

            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-200 hover:bg-brand-tint/60 hover:text-brand-forest sm:inline-flex"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="portal-mobile-nav"
            className="border-t border-emerald-950/10 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden"
          >
            <nav aria-label={`${portalLabel} Mobile`}>
              <ul className="space-y-1">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isLinkActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpenPathname(null)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all ${
                          active
                            ? "border-l-4 border-brand-emerald bg-gradient-to-r from-emerald-50 via-emerald-50/80 to-teal-50/40 font-semibold text-brand-forest ring-1 ring-emerald-200/80"
                            : "font-medium text-slate-700 hover:bg-emerald-50/50 hover:text-slate-900"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-brand-emerald" : "text-slate-500"
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href="/"
                    onClick={() => setOpenPathname(null)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-emerald-50/50"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Public Site</span>
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </header>

      <EcoSurfaceBackground
        variant="light"
        subtle
        className="flex-1"
        contentClassName="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-8 sm:px-6 lg:px-8"
      >
        <aside className="hidden w-52 shrink-0 lg:block xl:w-56">
          <nav
            aria-label={portalLabel}
            className="sticky top-24 rounded-2xl border border-emerald-950/10 bg-white/95 p-3 shadow-sm shadow-emerald-950/5 backdrop-blur-sm"
          >
            <p className="px-3 pb-2 pt-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Navigation
            </p>
            <ul className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = isLinkActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                        active
                          ? "border-l-4 border-brand-emerald bg-gradient-to-r from-emerald-50 via-emerald-50/80 to-teal-50/40 font-semibold text-brand-forest shadow-2xs ring-1 ring-emerald-200/80"
                          : "font-medium text-slate-700 hover:bg-emerald-50/50 hover:text-brand-forest"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-brand-emerald"
                            : "text-slate-400 group-hover:text-brand-emerald"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </EcoSurfaceBackground>
    </div>
  );
}

export default function DashboardShell(props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <DashboardShellContent {...props} />
    </Suspense>
  );
}
