"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Tags,
  User,
  Users,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import DashboardShell from "@/components/dashboard/DashboardShell";

const ADMIN_LINKS = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/dashboard/pickups", label: "Pickups", icon: ClipboardList },
  { href: "/admin/dashboard/categories", label: "Categories", icon: Tags },
  {
    href: "/admin/dashboard/locations",
    label: "Areas & Centers",
    icon: MapPin,
  },
  { href: "/admin/dashboard/users", label: "Users", icon: Users },
  { href: "/admin/dashboard/profile", label: "Profile", icon: User },
];

export default function AdminDashboardLayout({ children }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/access-denied");
    }
  }, [isPending, user, router]);

  if (isPending || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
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
    <DashboardShell
      portalLabel="Admin Console"
      brandHref="/admin/dashboard"
      navLinks={ADMIN_LINKS}
      user={user}
    >
      {children}
    </DashboardShell>
  );
}
