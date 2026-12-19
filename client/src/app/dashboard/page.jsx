"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Package,
  RefreshCw,
} from "lucide-react";
import apiFetch from "@/lib/api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import {
  formatPickupDate,
  getPaymentStatus,
  getPickupCategoryLabel,
  getPickupEstimatedWeight,
  getPickupStatus,
  PaymentBadge,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const ACTIVE_STATUSES = new Set([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
]);

export default function CustomerDashboardPage() {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleRetry = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/pickups/my");
      setPickups(Array.isArray(data?.pickups) ? data.pickups : []);
    } catch (err) {
      setError(err?.message || "Failed to load your pickup summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/pickups/my")
      .then((data) => {
        if (active) {
          setPickups(Array.isArray(data?.pickups) ? data.pickups : []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load your pickup summary.");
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

  const stats = useMemo(() => {
    const total = pickups.length;
    const pendingCount = pickups.filter(
      (p) => getPickupStatus(p) === "REQUESTED"
    ).length;
    const activeCount = pickups.filter((p) =>
      ACTIVE_STATUSES.has(getPickupStatus(p))
    ).length;
    const completed = pickups.filter(
      (p) => getPickupStatus(p) === "COMPLETED"
    ).length;
    const totalSpent = pickups
      .filter((p) => getPaymentStatus(p) === "PAID")
      .reduce(
        (sum, p) => sum + Number(p.finalFee ?? p.estimatedAmount ?? 0),
        0
      );

    return { total, pendingCount, activeCount, completed, totalSpent };
  }, [pickups]);

  const activePickups = useMemo(
    () => pickups.filter((p) => ACTIVE_STATUSES.has(getPickupStatus(p))),
    [pickups]
  );
  const latestActivePickup = activePickups[0] || null;
  const latestActiveStatus = latestActivePickup
    ? getPickupStatus(latestActivePickup)
    : null;
  const extraActiveCount = Math.max(0, activePickups.length - 1);

  const recentPickups = useMemo(() => pickups.slice(0, 5), [pickups]);

  const kpiCards = [
    {
      label: "Total Pickups",
      value: stats.total,
      icon: Package,
      accent: "bg-slate-100 text-slate-700",
      topBorder: "border-t-slate-400",
    },
    {
      label: "Active / In Progress",
      value: stats.activeCount,
      icon: Clock,
      accent: "bg-amber-100 text-amber-700",
      topBorder: "border-t-amber-500",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      accent: "bg-emerald-100 text-emerald-700",
      topBorder: "border-t-emerald-500",
    },
    {
      label: "Total Spent",
      value: `$${stats.totalSpent.toFixed(2)}`,
      icon: DollarSign,
      accent: "bg-teal-100 text-teal-700",
      topBorder: "border-t-teal-500",
    },
  ];

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        eyebrow="Customer Portal"
        title="Customer Dashboard"
        description="Track your pickup requests, verified weights, invoices, and recycling outcomes."
        actions={
          <>
            <Link
              href="/dashboard/pickups?status=REQUESTED"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-black/20 transition-colors hover:bg-emerald-400"
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Pending Requests ({stats.pendingCount})</span>
            </Link>
            <Link
              href="/dashboard/schedule"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-950 shadow-sm transition-colors hover:bg-emerald-50"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>Schedule Pickup</span>
            </Link>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl border border-emerald-950/10 border-t-2 ${card.topBorder} bg-white p-5 shadow-sm shadow-emerald-950/5 transition-all hover:-translate-y-0.5 hover:shadow-md`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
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

      {/* Active Pickup Progress Banner */}
      {!loading && latestActivePickup && (
        <section
          aria-label="Active pickup progress"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-4 shadow-sm shadow-emerald-950/5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand-forest uppercase">
                <span
                  className="h-2 w-2 rounded-full bg-brand-emerald"
                  aria-hidden="true"
                />
                <span>Active Pickup</span>
              </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {latestActivePickup.requestNumber ||
                  latestActivePickup._id.slice(-8)}
              </span>
              <StatusBadge
                status={latestActiveStatus}
                labelOverride={
                  latestActiveStatus === "PAID"
                    ? "Awaiting Sorting"
                    : undefined
                }
              />
              {extraActiveCount > 0 && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-emerald-200">
                  +{extraActiveCount} more in progress
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              {getPickupCategoryLabel(latestActivePickup)}
              {latestActivePickup.areaId?.name
                ? ` · ${latestActivePickup.areaId.name}`
                : ""}
            </p>
            {latestActiveStatus === "PAID" && (
              <p className="text-xs font-medium text-teal-800">
                Payment received · Waiting for operator sorting
              </p>
            )}
          </div>

          <Link
            href={`/dashboard/requests/${latestActivePickup._id}`}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest"
          >
            <span>See Progress</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Recent Requests Table */}
      <section className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-emerald-950/5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent Pickup Requests
            </h2>
            <p className="text-xs text-slate-500">
              Your latest 5 collection requests.
            </p>
          </div>
          <Link
            href="/dashboard/pickups"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-forest hover:text-brand-emerald hover:underline"
          >
            <span>View all pickups</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : recentPickups.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No pickup requests yet
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Schedule your first doorstep waste pickup to see live tracking
              here.
            </p>
            <Link
              href="/dashboard/schedule"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white hover:bg-brand-forest"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>Schedule Your First Pickup</span>
            </Link>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="recent-pickups-caption"
            className="max-h-[420px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <table className="w-full min-w-[680px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="recent-pickups-caption" className="sr-only">
                Recent customer pickup requests
              </caption>
              <thead className="sticky top-0 z-10 bg-emerald-50/40 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-3 pl-4"
                  >
                    Request #
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Categories
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Area &amp; Date
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Weight &amp; Fee
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-4 pl-3"
                  >
                    Payment
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPickups.map((pickup) => {
                  const status = getPickupStatus(pickup);
                  const payment = getPaymentStatus(pickup);
                  const hasFinalFee =
                    pickup.finalFee !== null && pickup.finalFee !== undefined;

                  return (
                    <tr key={pickup._id} className="transition-colors hover:bg-emerald-50/30">
                      <th
                        scope="row"
                        className="py-3.5 pr-3 pl-4 align-top font-mono text-xs font-semibold whitespace-nowrap text-brand-forest"
                      >
                        <Link
                          href={`/dashboard/requests/${pickup._id}`}
                          className="hover:underline"
                        >
                          {pickup.requestNumber || pickup._id.slice(-8)}
                        </Link>
                      </th>
                      <td className="px-3 py-3.5 align-top font-medium break-words text-slate-900">
                        {getPickupCategoryLabel(pickup)}
                      </td>
                      <td className="px-3 py-3.5 align-top text-slate-600">
                        <p className="font-medium break-words text-slate-800">
                          {pickup.areaId?.name || "—"}
                        </p>
                        <p className="text-xs break-words text-slate-500">
                          {formatPickupDate(
                            pickup.scheduledDate || pickup.pickupDate
                          )}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-top text-slate-700">
                        <p>
                          Est. {getPickupEstimatedWeight(pickup).toFixed(1)} kg
                        </p>
                        <p className="text-xs font-semibold text-slate-900">
                          {hasFinalFee
                            ? `Final: $${Number(pickup.finalFee).toFixed(2)}`
                            : `Est: $${Number(pickup.estimatedAmount || 0).toFixed(2)}`}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <StatusBadge
                          status={status}
                          labelOverride={
                            status === "PAID" ? "Awaiting Sorting" : undefined
                          }
                        />
                      </td>
                      <td className="py-3.5 pr-4 pl-3 align-top">
                        <PaymentBadge paymentStatus={payment} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
