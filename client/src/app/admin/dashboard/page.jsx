"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Package,
  RefreshCw,
  Users,
} from "lucide-react";
import apiFetch from "@/lib/api";

const STATUS_META = [
  { key: "pending", label: "Pending", tone: "bg-amber-100 text-amber-800" },
  { key: "confirmed", label: "Confirmed", tone: "bg-sky-100 text-sky-800" },
  { key: "assigned", label: "Assigned", tone: "bg-indigo-100 text-indigo-800" },
  {
    key: "in_progress",
    label: "In Progress",
    tone: "bg-purple-100 text-purple-800",
  },
  {
    key: "completed",
    label: "Completed",
    tone: "bg-emerald-100 text-emerald-800",
  },
  { key: "cancelled", label: "Cancelled", tone: "bg-slate-200 text-slate-700" },
];

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleRetry = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/pickups/stats/overview");
      setStats(data?.stats || null);
    } catch (err) {
      setError(err?.message || "Unable to load overview statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/pickups/stats/overview")
      .then((data) => {
        if (active) {
          setStats(data?.stats || null);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to load overview statistics.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const kpiCards = [
    {
      label: "Total Pickups",
      value: stats?.totalPickups ?? 0,
      icon: Package,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Active Pickups",
      value: stats?.activePickups ?? 0,
      icon: Activity,
      tone: "bg-indigo-100 text-indigo-700",
    },
    {
      label: "Completed",
      value: stats?.completedPickups ?? 0,
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-700",
    },
    {
      label: "Total Paid Revenue",
      value: `$${Number(stats?.totalPaidRevenue || 0).toFixed(2)}`,
      icon: DollarSign,
      tone: "bg-teal-100 text-teal-700",
    },
    {
      label: "Total Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      tone: "bg-sky-100 text-sky-700",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform-wide pickup operations, paid revenue, and active master
            data.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh Stats</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <section
        aria-label="Platform KPIs"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {card.value}
                  </p>
                </div>
              );
            })}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pickup Status Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Live counts across all collection stages.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Active Catalog: {stats?.totalCategories ?? 0} categories ·{" "}
            {stats?.totalAreas ?? 0} areas · {stats?.totalCenters ?? 0} centers
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {STATUS_META.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.tone}`}
              >
                {item.label}
              </span>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {loading ? "—" : stats?.countsByStatus?.[item.key] ?? 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Manage Pickups",
            desc: "Filter requests, assign operators, and update statuses.",
            href: "/admin/dashboard/pickups",
          },
          {
            title: "Waste Categories",
            desc: "Create, edit, upload Cloudinary images, or deactivate categories.",
            href: "/admin/dashboard/categories",
          },
          {
            title: "Areas & Centers",
            desc: "Manage service areas and partnered recycling centers.",
            href: "/admin/dashboard/locations",
          },
          {
            title: "User Directory",
            desc: "Adjust user roles and activate or deactivate accounts.",
            href: "/admin/dashboard/users",
          },
        ].map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700">
                {tile.title}
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-slate-600">
                {tile.desc}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <span>Open</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
