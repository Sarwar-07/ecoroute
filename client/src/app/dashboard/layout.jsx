"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  User,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import DashboardShell from "@/components/dashboard/DashboardShell";

const DASHBOARD_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/schedule", label: "Schedule Pickup", icon: CalendarPlus },
  { href: "/dashboard/pickups", label: "My Pickups", icon: ClipboardList },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/profile", label: "Profile", icon: User },
];

function DashboardLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-[#f6fcf9] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-14 w-full animate-pulse rounded-2xl bg-emerald-100/70" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          <div className="h-72 animate-pulse rounded-2xl bg-emerald-100/60" />
          <div className="h-96 animate-pulse rounded-2xl bg-emerald-100/60 lg:col-span-3" />
        </div>
      </div>
    </div>
  );
}

function DashboardLayoutContent({ children }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "customer") {
      router.replace("/access-denied");
    }
  }, [isPending, user, router]);

  if (isPending || !user || user.role !== "customer") {
    return <DashboardLayoutSkeleton />;
  }

  return (
    <DashboardShell
      portalLabel="Customer Portal"
      brandHref="/dashboard"
      navLinks={DASHBOARD_LINKS}
      user={user}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
