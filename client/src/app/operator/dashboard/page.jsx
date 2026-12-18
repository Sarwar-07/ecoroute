"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Play,
  RefreshCw,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import {
  formatPickupDate,
  PaymentBadge,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const TABS = [
  { key: "all", label: "All Assigned" },
  { key: "assigned", label: "Ready to Start" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

export default function OperatorDashboardPage() {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/pickups/assigned");
      setPickups(Array.isArray(data?.pickups) ? data.pickups : []);
    } catch (err) {
      setError(err?.message || "Failed to load assigned pickups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/pickups/assigned")
      .then((data) => {
        if (active) {
          setPickups(Array.isArray(data?.pickups) ? data.pickups : []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load assigned pickups.");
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
    return {
      total: pickups.length,
      ready: pickups.filter((p) =>
        ["assigned", "confirmed", "pending"].includes(p.status)
      ).length,
      inProgress: pickups.filter((p) => p.status === "in_progress").length,
      completed: pickups.filter((p) => p.status === "completed").length,
    };
  }, [pickups]);

  const filteredPickups = useMemo(() => {
    if (activeTab === "all") return pickups;
    if (activeTab === "assigned") {
      return pickups.filter((p) =>
        ["assigned", "confirmed", "pending"].includes(p.status)
      );
    }
    return pickups.filter((p) => p.status === activeTab);
  }, [pickups, activeTab]);

  const handleStatusChange = async (pickupId, nextStatus) => {
    try {
      setUpdatingId(pickupId);
      const data = await apiFetch(`/api/pickups/${pickupId}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === pickupId ? updated || { ...item, status: nextStatus } : item
        )
      );

      toast.success(
        nextStatus === "in_progress"
          ? "Pickup started and marked In Progress."
          : "Pickup marked Completed."
      );
    } catch (err) {
      toast.error(err?.message || "Unable to update pickup status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const kpis = [
    {
      label: "Total Assigned",
      value: stats.total,
      icon: ClipboardCheck,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Ready to Start",
      value: stats.ready,
      icon: Truck,
      tone: "bg-indigo-100 text-indigo-700",
    },
    {
      label: "In Progress",
      value: stats.inProgress,
      icon: Play,
      tone: "bg-purple-100 text-purple-700",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Assigned Collection Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Start scheduled doorstep pickups and mark collections completed once
            collected.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh Queue</span>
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
        aria-label="Operator metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))
          : kpis.map((card) => {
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

      <div
        role="tablist"
        aria-label="Filter assigned pickups"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredPickups.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No assigned pickups in this view
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Requests assigned to your operator account will appear here.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="operator-pickups-caption"
            className="max-h-[540px] overflow-auto focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left text-sm">
              <caption id="operator-pickups-caption" className="sr-only">
                Pickups assigned to operator
              </caption>
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-6 py-3.5"
                  >
                    Customer
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Category &amp; Weight
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Area &amp; Address
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Schedule
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Payment
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-6 py-3.5 text-right"
                  >
                    Quick Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPickups.map((pickup) => {
                  const busy = updatingId === pickup._id;
                  const canStart = ["assigned", "confirmed", "pending"].includes(
                    pickup.status
                  );
                  const canComplete = pickup.status === "in_progress";

                  return (
                    <tr key={pickup._id} className="hover:bg-slate-50/80">
                      <th
                        scope="row"
                        className="px-6 py-4 font-semibold whitespace-nowrap text-slate-900"
                      >
                        <p>{pickup.customerName}</p>
                        <p className="text-xs font-normal text-slate-500">
                          {pickup.customerEmail}
                        </p>
                      </th>
                      <td className="px-4 py-4 whitespace-nowrap text-slate-700">
                        <p className="font-medium text-slate-900">
                          {pickup.categoryId?.name || pickup.categoryName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Est. {Number(pickup.estimatedWeightKg || 0).toFixed(1)}{" "}
                          kg · ${Number(pickup.estimatedAmount || 0).toFixed(2)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <p className="font-medium text-slate-800">
                          {pickup.areaId?.name || "—"}
                        </p>
                        <p className="max-w-[230px] truncate text-xs text-slate-500">
                          {pickup.address}
                        </p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-slate-600">
                        <p>{formatPickupDate(pickup.pickupDate)}</p>
                        <p className="text-xs text-slate-500">
                          {pickup.timeSlot}
                        </p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge status={pickup.status} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <PaymentBadge paymentStatus={pickup.paymentStatus} />
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {canStart ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleStatusChange(pickup._id, "in_progress")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                          >
                            {busy ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>Start Pickup</span>
                          </button>
                        ) : canComplete ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleStatusChange(pickup._id, "completed")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {busy ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            <span>Complete</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No action
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
