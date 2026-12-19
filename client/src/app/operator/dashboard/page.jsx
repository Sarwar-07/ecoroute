"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Recycle,
  RefreshCw,
  Scale,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import OperatorAnalyticsCharts from "@/components/charts/OperatorAnalyticsCharts";
import {
  formatPickupDate,
  getPaymentStatus,
  getPickupCategoryLabel,
  getPickupEstimatedWeight,
  getPickupStatus,
  PaymentBadge,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const TABS = [
  { key: "ALL", label: "All Assigned" },
  { key: "APPROVED", label: "Needs Schedule" },
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "AWAITING_PAYMENT", label: "Awaiting Payment" },
  { key: "PAID", label: "Paid (Sort)" },
  { key: "COMPLETED", label: "Completed" },
];

const TIME_SLOTS = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

export default function OperatorDashboardPage() {
  const router = useRouter();
  const [pickups, setPickups] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");

  // Schedule modal state
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState(TIME_SLOTS[0]);
  const [scheduling, setScheduling] = useState(false);
  const scheduleDialogRef = useRef(null);

  // Collect weights modal state
  const [collectTarget, setCollectTarget] = useState(null);
  const [collectWeights, setCollectWeights] = useState({});
  const [collectionProofUrl, setCollectionProofUrl] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const collectDialogRef = useRef(null);
  const queueSectionRef = useRef(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const [pickupsData, analyticsData] = await Promise.all([
        apiFetch("/api/pickups/assigned"),
        apiFetch("/api/analytics/operator"),
      ]);
      setPickups(
        Array.isArray(pickupsData?.pickups) ? pickupsData.pickups : []
      );
      setAnalytics(analyticsData?.analytics || null);
    } catch (err) {
      setError(err?.message || "Failed to load assigned pickups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch("/api/pickups/assigned"),
      apiFetch("/api/analytics/operator"),
    ])
      .then(([pickupsData, analyticsData]) => {
        if (active) {
          setPickups(
            Array.isArray(pickupsData?.pickups) ? pickupsData.pickups : []
          );
          setAnalytics(analyticsData?.analytics || null);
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
      approved: pickups.filter((p) => getPickupStatus(p) === "APPROVED").length,
      scheduled: pickups.filter((p) => getPickupStatus(p) === "SCHEDULED")
        .length,
      paid: pickups.filter((p) => getPickupStatus(p) === "PAID").length,
      completed: pickups.filter((p) => getPickupStatus(p) === "COMPLETED")
        .length,
    };
  }, [pickups]);

  const { actionNeededCount, nextTaskPickup, nextTaskStatus, extraWaitingCount } =
    useMemo(() => {
      const paidList = pickups.filter((p) => getPickupStatus(p) === "PAID");
      const approvedList = pickups.filter(
        (p) => getPickupStatus(p) === "APPROVED"
      );
      const scheduledList = pickups.filter(
        (p) => getPickupStatus(p) === "SCHEDULED"
      );
      const waiting = [...paidList, ...approvedList, ...scheduledList];
      const next = waiting[0] || null;
      return {
        actionNeededCount: waiting.length,
        nextTaskPickup: next,
        nextTaskStatus: next ? getPickupStatus(next) : null,
        extraWaitingCount: Math.max(0, waiting.length - 1),
      };
    }, [pickups]);

  const handleActionNeeded = () => {
    if (stats.paid > 0) {
      router.push("/operator/recycling");
      return;
    }
    if (stats.approved > 0) {
      setActiveTab("APPROVED");
    } else if (stats.scheduled > 0) {
      setActiveTab("SCHEDULED");
    } else {
      setActiveTab("ALL");
    }
    queueSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const filteredPickups = useMemo(() => {
    if (activeTab === "ALL") return pickups;
    return pickups.filter((p) => getPickupStatus(p) === activeTab);
  }, [pickups, activeTab]);

  const openScheduleModal = (pickup) => {
    setScheduleTarget(pickup);
    const isoDate = (pickup.scheduledDate || pickup.pickupDate || "")
      .toString()
      .split("T")[0];
    setScheduledDate(isoDate);
    setScheduledTimeSlot(
      pickup.scheduledTimeSlot || pickup.timeSlot || TIME_SLOTS[0]
    );
    scheduleDialogRef.current?.showModal();
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!scheduleTarget || !scheduledDate) {
      toast.error("Please select a scheduled date and time slot.");
      return;
    }
    try {
      setScheduling(true);
      const data = await apiFetch(
        `/api/pickups/${scheduleTarget._id}/schedule`,
        {
          method: "PATCH",
          body: {
            scheduledDate,
            scheduledTimeSlot,
          },
        }
      );
      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === scheduleTarget._id ? updated || item : item
        )
      );
      toast.success("Pickup scheduled.");
      scheduleDialogRef.current?.close();
      setScheduleTarget(null);
    } catch (err) {
      toast.error(err?.message || "Could not schedule pickup.");
    } finally {
      setScheduling(false);
    }
  };

  const openCollectModal = (pickup) => {
    setCollectTarget(pickup);
    const items =
      Array.isArray(pickup.items) && pickup.items.length > 0
        ? pickup.items
        : [
            {
              _id: "legacy",
              categoryId: pickup.categoryId,
              categoryName: pickup.categoryName,
              savedPricePerKg: pickup.savedPricePerKg,
              estimatedWeight: pickup.estimatedWeightKg,
            },
          ];

    const initialWeights = {};
    for (const it of items) {
      initialWeights[it._id] = String(
        it.actualWeight ?? it.estimatedWeight ?? ""
      );
    }
    setCollectWeights(initialWeights);
    setCollectionProofUrl(pickup.collectionProofUrl || "");
    setCollectionNotes(pickup.collectionNotes || "");
    collectDialogRef.current?.showModal();
  };

  const handleProofUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Unsupported file type. Allowed: JPG, PNG, WebP.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Proof image must be 5MB or smaller.");
      return;
    }

    try {
      setUploadingProof(true);
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", "ecoroute/proofs");
      const res = await apiFetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });
      setCollectionProofUrl(res.url || "");
      toast.success("Collection proof image uploaded.");
    } catch (err) {
      toast.error(err?.message || "Proof image upload failed.");
    } finally {
      setUploadingProof(false);
    }
  };

  const collectItemsPreview = useMemo(() => {
    if (!collectTarget) return { items: [], fee: 0 };
    const items =
      Array.isArray(collectTarget.items) && collectTarget.items.length > 0
        ? collectTarget.items
        : [
            {
              _id: "legacy",
              categoryId: collectTarget.categoryId,
              categoryName: collectTarget.categoryName,
              savedPricePerKg: collectTarget.savedPricePerKg,
              estimatedWeight: collectTarget.estimatedWeightKg,
            },
          ];

    const fee = items.reduce((sum, it) => {
      const w = Number(collectWeights[it._id] || 0);
      const rate = Number(it.savedPricePerKg || 0);
      return sum + (Number.isFinite(w) && w > 0 ? w * rate : 0);
    }, 0);

    return { items, fee };
  }, [collectTarget, collectWeights]);

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    if (!collectTarget) return;

    const payloadItems = collectItemsPreview.items.map((it) => ({
      ...(it._id !== "legacy" ? { itemId: it._id } : {}),
      categoryId: it.categoryId?._id || it.categoryId,
      actualWeight: Number(collectWeights[it._id]),
    }));

    if (
      payloadItems.some(
        (it) => !Number.isFinite(it.actualWeight) || it.actualWeight <= 0
      )
    ) {
      toast.error("Enter a valid actual weight (> 0 kg) for every item.");
      return;
    }

    try {
      setCollecting(true);
      const data = await apiFetch(`/api/pickups/${collectTarget._id}/collect`, {
        method: "PATCH",
        body: {
          items: payloadItems,
          collectionProofUrl,
          collectionNotes,
        },
      });
      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === collectTarget._id ? updated || item : item
        )
      );
      toast.success(
        `Weights recorded! Final fee: $${Number(updated?.finalFee || 0).toFixed(2)} (Awaiting Payment).`
      );
      collectDialogRef.current?.close();
      setCollectTarget(null);
    } catch (err) {
      toast.error(err?.message || "Could not record collection.");
    } finally {
      setCollecting(false);
    }
  };

  const kpis = [
    {
      label: "Total Assigned",
      value: stats.total,
      icon: ClipboardCheck,
      tone: "bg-slate-100 text-slate-700",
      topBorder: "border-t-slate-400",
    },
    {
      label: "Needs Schedule",
      value: stats.approved,
      icon: CalendarClock,
      tone: "bg-sky-100 text-sky-700",
      topBorder: "border-t-sky-500",
    },
    {
      label: "Scheduled",
      value: stats.scheduled,
      icon: Truck,
      tone: "bg-indigo-100 text-indigo-700",
      topBorder: "border-t-indigo-500",
    },
    {
      label: "Paid (Ready to Sort)",
      value: stats.paid,
      icon: Recycle,
      tone: "bg-teal-100 text-teal-700",
      topBorder: "border-t-teal-500",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-700",
      topBorder: "border-t-emerald-500",
    },
  ];

  return (
    <div className="space-y-8">
      <DashboardPageHeader
        eyebrow="Operator Portal"
        title="Assigned Collection Queue"
        description="Schedule approved pickups, record actual collected weights, and route paid requests to recycling sorting."
        actions={
          <>
            <button
              type="button"
              onClick={handleActionNeeded}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-black/20 transition-colors hover:bg-emerald-400"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Action Needed ({actionNeededCount})</span>
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </>
        }
      />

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
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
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
                  className={`rounded-2xl border border-emerald-950/10 border-t-2 ${card.topBorder} bg-white p-5 shadow-sm shadow-emerald-950/5 transition-all hover:-translate-y-0.5 hover:shadow-md`}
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

      {/* Next Task Headline Banner */}
      {!loading && actionNeededCount > 0 && nextTaskPickup && (
        <section
          aria-label="Next operator task"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-4 shadow-sm shadow-emerald-950/5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand-forest uppercase">
                <span
                  className="h-2 w-2 rounded-full bg-brand-emerald"
                  aria-hidden="true"
                />
                <span>Next Task</span>
              </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {nextTaskPickup.requestNumber ||
                  nextTaskPickup._id.slice(-8)}
              </span>
              <StatusBadge status={nextTaskStatus} />
              {extraWaitingCount > 0 && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-emerald-200">
                  +{extraWaitingCount} more waiting
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              {getPickupCategoryLabel(nextTaskPickup)}
              {nextTaskPickup.areaId?.name
                ? ` · ${nextTaskPickup.areaId.name}`
                : ""}
            </p>
          </div>

          {nextTaskStatus === "APPROVED" ? (
            <button
              type="button"
              onClick={() => openScheduleModal(nextTaskPickup)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest"
            >
              <span>Schedule Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : nextTaskStatus === "SCHEDULED" ? (
            <button
              type="button"
              onClick={() => openCollectModal(nextTaskPickup)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest"
            >
              <span>Record Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/operator/recycling"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest"
            >
              <span>Go to Recycling Queue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </section>
      )}

      <div
        ref={queueSectionRef}
        role="tablist"
        aria-label="Filter assigned pickups"
        className="flex scroll-mt-20 flex-wrap gap-2"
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
                  ? "bg-brand-emerald text-white shadow-2xs"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-emerald-950/5">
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
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="operator-pickups-caption"
            className="max-h-[560px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="operator-pickups-caption" className="sr-only">
                Pickups assigned to operator
              </caption>
              <thead className="sticky top-0 z-10 bg-emerald-50/40 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th className="border-b border-slate-200 py-3 pr-2.5 pl-4">
                    Request &amp; Customer
                  </th>
                  <th className="border-b border-slate-200 px-2.5 py-3">
                    Items &amp; Weights
                  </th>
                  <th className="border-b border-slate-200 px-2.5 py-3">
                    Area &amp; Address
                  </th>
                  <th className="border-b border-slate-200 px-2.5 py-3">
                    Schedule
                  </th>
                  <th className="border-b border-slate-200 px-2.5 py-3">
                    Status
                  </th>
                  <th className="border-b border-slate-200 px-2.5 py-3">
                    Payment
                  </th>
                  <th className="border-b border-slate-200 py-3 pr-4 pl-2.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPickups.map((pickup) => {
                  const status = getPickupStatus(pickup);
                  const payment = getPaymentStatus(pickup);
                  const canSchedule =
                    status === "APPROVED" || status === "SCHEDULED";
                  const canCollect = status === "SCHEDULED";

                  return (
                    <tr key={pickup._id} className="transition-colors hover:bg-emerald-50/30">
                      <th
                        scope="row"
                        className="py-3.5 pr-2.5 pl-4 align-top font-semibold text-slate-900"
                      >
                        <p className="font-mono text-xs text-brand-forest">
                          {pickup.requestNumber || pickup._id.slice(-8)}
                        </p>
                        <p className="mt-0.5 break-words">
                          {pickup.customerName}
                        </p>
                        <p className="text-xs font-normal break-all text-slate-500">
                          {pickup.customerEmail}
                        </p>
                      </th>
                      <td className="px-2.5 py-3.5 align-top text-slate-700">
                        <p className="font-medium break-words text-slate-900">
                          {getPickupCategoryLabel(pickup)}
                        </p>
                        <p className="text-xs text-slate-500">
                          Est. {getPickupEstimatedWeight(pickup).toFixed(1)} kg
                          {pickup.finalFee != null
                            ? ` · Final: $${Number(pickup.finalFee).toFixed(2)}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-2.5 py-3.5 align-top text-slate-600">
                        <p className="font-medium break-words text-slate-800">
                          {pickup.areaId?.name || "—"}
                        </p>
                        <p className="text-xs break-words text-slate-500">
                          {pickup.address}
                        </p>
                      </td>
                      <td className="px-2.5 py-3.5 align-top text-slate-600">
                        <p className="break-words">
                          {formatPickupDate(
                            pickup.scheduledDate || pickup.pickupDate
                          )}
                        </p>
                        <p className="text-xs break-words text-slate-500">
                          {pickup.scheduledTimeSlot || pickup.timeSlot}
                        </p>
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <StatusBadge status={status} />
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <PaymentBadge paymentStatus={payment} />
                      </td>
                      <td className="py-3.5 pr-4 pl-2.5 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canSchedule && (
                            <button
                              type="button"
                              onClick={() => openScheduleModal(pickup)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                            >
                              <CalendarClock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {status === "SCHEDULED"
                                  ? "Reschedule"
                                  : "Schedule"}
                              </span>
                            </button>
                          )}

                          {canCollect && (
                            <button
                              type="button"
                              onClick={() => openCollectModal(pickup)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-brand-forest"
                            >
                              <Scale
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Record Collection</span>
                            </button>
                          )}

                          {status === "PAID" && (
                            <Link
                              href="/operator/recycling"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <span>Sort &amp; Complete</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          )}

                          {!canSchedule && !canCollect && status !== "PAID" && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <OperatorAnalyticsCharts analytics={analytics} loading={loading} />

      {/* Schedule Modal */}
      <dialog
        ref={scheduleDialogRef}
        closedby="any"
        aria-labelledby="schedule-modal-title"
        onClose={() => setScheduleTarget(null)}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {scheduleTarget && (
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <h1 id="schedule-modal-title" className="text-xl font-bold">
              Schedule Pickup ({scheduleTarget.requestNumber || ""})
            </h1>
            <div>
              <label
                htmlFor="op-sched-date"
                className="block text-sm font-medium text-slate-800"
              >
                Scheduled Date
              </label>
              <input
                id="op-sched-date"
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="op-sched-slot"
                className="block text-sm font-medium text-slate-800"
              >
                Time Slot
              </label>
              <select
                id="op-sched-slot"
                value={scheduledTimeSlot}
                onChange={(e) => setScheduledTimeSlot(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => scheduleDialogRef.current?.close()}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scheduling}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {scheduling && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Confirm Schedule</span>
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Collect Actual Weights Modal */}
      <dialog
        ref={collectDialogRef}
        closedby="any"
        aria-labelledby="collect-modal-title"
        onClose={() => setCollectTarget(null)}
        className="m-auto w-[min(94vw,34rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {collectTarget && (
          <form onSubmit={handleCollectSubmit} className="space-y-4">
            <div>
              <h1 id="collect-modal-title" className="text-xl font-bold">
                Record Actual Weights ({collectTarget.requestNumber || ""})
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                The backend computes the final fee exclusively from actual
                collected weights and locked per-kg category rates.
              </p>
            </div>

            <div className="space-y-3">
              {collectItemsPreview.items.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.categoryId?.name || item.categoryName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Est: {Number(item.estimatedWeight || 0).toFixed(1)} kg ·
                      Rate: ${Number(item.savedPricePerKg || 0).toFixed(2)}/kg
                    </p>
                  </div>
                  <div className="w-32">
                    <label
                      htmlFor={`actual-weight-${item._id}`}
                      className="sr-only"
                    >
                      Actual weight for {item.categoryName}
                    </label>
                    <input
                      id={`actual-weight-${item._id}`}
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={collectWeights[item._id] ?? ""}
                      onChange={(e) =>
                        setCollectWeights((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
              <span className="font-semibold text-emerald-950">
                Calculated Final Fee Preview
              </span>
              <span className="text-lg font-bold text-emerald-700">
                ${collectItemsPreview.fee.toFixed(2)}
              </span>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 uppercase">
                Optional Collection Proof Image
              </span>
              <div className="mt-1.5 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingProof ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {uploadingProof ? "Uploading..." : "Upload Proof"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProofUpload}
                    disabled={uploadingProof}
                    className="sr-only"
                  />
                </label>
                {collectionProofUrl && (
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-emerald-200 bg-brand-tint/40 p-1.5">
                    <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={collectionProofUrl}
                        alt="Collection proof preview"
                        fill
                        unoptimized
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-brand-forest">
                      Proof uploaded
                    </span>
                    <button
                      type="button"
                      onClick={() => setCollectionProofUrl("")}
                      aria-label="Remove proof image"
                      className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-800"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="op-collect-notes"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Collection Notes (Optional)
              </label>
              <textarea
                id="op-collect-notes"
                rows={2}
                value={collectionNotes}
                onChange={(e) => setCollectionNotes(e.target.value)}
                placeholder="Any field weighing observations..."
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => collectDialogRef.current?.close()}
                disabled={collecting}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={collecting || uploadingProof}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {collecting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Submit Collection &amp; Invoice</span>
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
