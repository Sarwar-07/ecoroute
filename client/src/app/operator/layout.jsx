"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Recycle, Truck, User } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import DashboardShell from "@/components/dashboard/DashboardShell";

const OPERATOR_LINKS = [
  { href: "/operator/dashboard", label: "Assigned Pickups", icon: Truck },
  { href: "/operator/recycling", label: "Recycling Queue", icon: Recycle },
  { href: "/operator/profile", label: "Profile", icon: User },
];

export default function OperatorLayout({ children }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "operator") {
      router.replace("/access-denied");
    }
  }, [isPending, user, router]);

  if (isPending || !user || user.role !== "operator") {
    return (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-200" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      portalLabel="Operator Portal"
      brandHref="/operator/dashboard"
      navLinks={OPERATOR_LINKS}
      user={user}
    >
      {children}
    </DashboardShell>
  );
}
