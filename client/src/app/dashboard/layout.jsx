"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarPlus,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { signOut, useSession } from "@/lib/auth-client";
import { getRoleLabel } from "@/lib/role-redirect";

const DASHBOARD_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/schedule", label: "Schedule Pickup", icon: CalendarPlus },
  { href: "/dashboard/pickups", label: "My Pickups", icon: ClipboardList },
  { href: "/dashboard/profile", label: "Profile", icon: User },
];

function DashboardLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 lg:px-8">
      <div className="w-full max-w-none space-y-6">
        <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
        </div>
      </div>
    </div>
  );
}

function DashboardLayoutContent({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [openPathname, setOpenPathname] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  const mobileOpen = openPathname === pathname;
  const user = session?.user;

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
    }
  }, [isPending, user, router]);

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
    if (href === "/dashboard") return pathname === "/dashboard";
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

  if (isPending || !user) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-6 lg:px-8">
        <div className="w-full max-w-none space-y-6">
          <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-200" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="flex w-full max-w-none items-center justify-between gap-4 px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setOpenPathname((prev) =>
                  prev === pathname ? null : pathname
                )
              }
              aria-expanded={mobileOpen}
              aria-controls="dashboard-mobile-nav"
              aria-label={
                mobileOpen ? "Close dashboard menu" : "Open dashboard menu"
              }
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Leaf className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                Eco<span className="text-emerald-700">Route</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs sm:inline-flex">
              <span className="max-w-[160px] truncate font-medium text-slate-800">
                {user.name || user.email}
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                {getRoleLabel(user.role)}
              </span>
            </div>

            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:inline-flex"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="dashboard-mobile-nav"
            className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
          >
            <nav aria-label="Dashboard Mobile">
              <ul className="space-y-1">
                {DASHBOARD_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = isLinkActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpenPathname(null)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                          active
                            ? "border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800 underline decoration-emerald-600 decoration-2 underline-offset-4"
                            : "font-medium text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href="/"
                    onClick={() => setOpenPathname(null)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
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

      <div className="flex w-full max-w-none flex-1 gap-6 px-4 py-8 lg:px-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav
            aria-label="Dashboard"
            className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
          >
            <ul className="space-y-1">
              {DASHBOARD_LINKS.map((item) => {
                const Icon = item.icon;
                const active = isLinkActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                        active
                          ? "border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800 underline decoration-emerald-600 decoration-2 underline-offset-4"
                          : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 w-full max-w-none flex-1">{children}</main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
