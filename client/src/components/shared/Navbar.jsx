"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { signOut, useSession } from "@/lib/auth-client";
import { getDashboardPathByRole, getRoleLabel } from "@/lib/role-redirect";
import UserAvatar from "@/components/shared/UserAvatar";
import NotificationBell from "@/components/shared/NotificationBell";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste Categories" },
  { href: "/about", label: "About" },
];

function getProfilePathByRole(role) {
  if (role === "admin") return "/admin/dashboard/profile";
  if (role === "operator") return "/operator/profile";
  return "/dashboard/profile";
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [openPathname, setOpenPathname] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const triggerId = useId();
  const menuId = useId();
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const keyboardOpenRef = useRef(false);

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

  const user = session?.user;
  const dashboardPath = getDashboardPathByRole(user?.role);

  const isLinkActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const closeAccountMenu = ({ restoreFocus = false } = {}) => {
    const menuEl = menuRef.current;
    if (menuEl && menuEl.matches(":popover-open")) {
      menuEl.hidePopover?.();
    }
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  const getMenuItems = () => {
    const menuEl = menuRef.current;
    if (!menuEl) return [];
    return Array.from(menuEl.querySelectorAll('[role="menuitem"]')).filter(
      (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-disabled") !== "true"
    );
  };

  const handlePopoverToggle = (event) => {
    const isOpen = event.newState === "open";
    setAccountOpen(isOpen);

    const menuEl = menuRef.current;
    const triggerEl = triggerRef.current;
    if (!isOpen || !menuEl || !triggerEl) return;

    // Fallback viewport-clamped fixed placement when CSS Anchor Positioning isn't supported
    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      !CSS.supports("position-area", "block-end")
    ) {
      const triggerRect = triggerEl.getBoundingClientRect();
      const menuRect = menuEl.getBoundingClientRect();
      const gap = 8;
      let top = triggerRect.bottom + gap;
      if (top + menuRect.height > window.innerHeight - gap) {
        top = Math.max(gap, triggerRect.top - menuRect.height - gap);
      }
      const maxLeft = Math.max(gap, window.innerWidth - menuRect.width - gap);
      const left = Math.min(
        Math.max(gap, triggerRect.right - menuRect.width),
        maxLeft
      );
      menuEl.style.top = `${top}px`;
      menuEl.style.left = `${left}px`;
    }

    if (keyboardOpenRef.current) {
      keyboardOpenRef.current = false;
      const items = getMenuItems();
      items[0]?.focus({ preventScroll: true });
    }
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      keyboardOpenRef.current = true;
      const menuEl = menuRef.current;
      if (menuEl && !menuEl.matches(":popover-open")) {
        menuEl.showPopover?.();
      } else {
        const items = getMenuItems();
        items[0]?.focus({ preventScroll: true });
      }
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      keyboardOpenRef.current = true;
    }
  };

  const handleMenuKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAccountMenu({ restoreFocus: true });
      return;
    }

    if (event.key === "Tab") {
      closeAccountMenu();
      return;
    }

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }

    const items = getMenuItems();
    if (items.length === 0) return;

    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement);
    let nextIndex = 0;

    if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    } else if (event.key === "ArrowDown") {
      nextIndex = currentIndex >= 0 ? (currentIndex + 1) % items.length : 0;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        currentIndex >= 0
          ? (currentIndex - 1 + items.length) % items.length
          : items.length - 1;
    }

    items[nextIndex]?.focus({ preventScroll: true });
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      closeAccountMenu();
      await signOut();
      toast.success("Signed out successfully");
      setOpenPathname(null);
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-emerald-950/10 bg-white md:bg-white/95 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-xl py-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-emerald"
        >
          <Image
            src="/logo.png"
            alt="EcoRoute"
            width={752}
            height={210}
            priority
            className="h-9 w-auto object-contain sm:h-10"
          />
        </Link>

        <nav aria-label="Primary" className="hidden items-center md:flex">
          <ul className="flex items-center gap-1.5 lg:gap-2">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex items-center rounded-xl px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald ${
                      active
                        ? "bg-brand-tint font-semibold text-brand-forest"
                        : "font-medium text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    <span>{link.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute right-3.5 bottom-1 left-3.5 h-0.5 rounded-full bg-brand-emerald"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {isPending ? (
            <div
              className="h-10 w-40 animate-pulse rounded-xl bg-slate-200"
              aria-label="Loading account status"
            />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <NotificationBell user={user} />
              <Link
                href={dashboardPath}
                className="hidden items-center gap-1.5 rounded-xl bg-brand-emerald px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald lg:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>

              <div className="relative">
                <button
                  ref={triggerRef}
                  id={triggerId}
                  type="button"
                  popoverTarget={menuId}
                  popoverTargetAction="toggle"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-controls={menuId}
                  onKeyDown={handleTriggerKeyDown}
                  className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1.5 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:border-emerald-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
                >
                  <UserAvatar user={user} sizeClass="h-7 w-7" textClass="text-xs" />
                  <span className="max-w-[120px] truncate text-xs font-semibold text-slate-900">
                    {user.name || user.email}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  ref={menuRef}
                  id={menuId}
                  popover="auto"
                  onToggle={handlePopoverToggle}
                  onKeyDown={handleMenuKeyDown}
                  className="nav-account-popover w-64 rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl shadow-slate-900/10"
                >
                  <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.name || "EcoRoute Member"}
                      </p>
                      <span className="shrink-0 rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand-forest">
                        {getRoleLabel(user.role)}
                      </span>
                    </div>
                    {user.email && (
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {user.email}
                      </p>
                    )}
                  </div>

                  <hr aria-hidden="true" className="my-1.5 border-slate-100" />

                  <div
                    role="menu"
                    aria-labelledby={triggerId}
                    className="space-y-1"
                  >
                    <Link
                      href={dashboardPath}
                      role="menuitem"
                      onClick={() => closeAccountMenu()}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-tint hover:text-brand-forest focus-visible:bg-brand-tint focus-visible:text-brand-forest focus-visible:outline-none"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      <span>Go to Dashboard</span>
                    </Link>

                    <Link
                      href={getProfilePathByRole(user.role)}
                      role="menuitem"
                      onClick={() => closeAccountMenu()}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-tint hover:text-brand-forest focus-visible:bg-brand-tint focus-visible:text-brand-forest focus-visible:outline-none"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>My Profile</span>
                    </Link>

                    <hr aria-hidden="true" className="my-1 border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:bg-rose-50 focus-visible:outline-none"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Get Started</span>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            setOpenPathname((prev) => (prev === pathname ? null : pathname))
          }
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden"
        >
          <nav aria-label="Mobile Primary">
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpenPathname(null)}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald ${
                        active
                          ? "border-l-4 border-brand-emerald bg-brand-tint font-semibold text-brand-forest"
                          : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span>{link.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4">
            {isPending ? (
              <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200" />
            ) : user ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      user={user}
                      sizeClass="h-7 w-7"
                      textClass="text-[11px]"
                    />
                    <span className="truncate font-semibold text-slate-800">
                      {user.name || user.email}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-tint px-2.5 py-0.5 font-semibold text-brand-forest">
                    {getRoleLabel(user.role)}
                  </span>
                </div>
                <Link
                  href={dashboardPath}
                  onClick={() => setOpenPathname(null)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-emerald px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-forest"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Go to Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpenPathname(null)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpenPathname(null)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-emerald px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-forest"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Get Started</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
