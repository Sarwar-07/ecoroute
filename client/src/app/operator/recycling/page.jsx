"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Recycle,
  RefreshCw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import {
  getPaymentStatus,
  getPickupStatus,
  PaymentBadge,
  ProcessingStatusBadge,
  StatusBadge,
  weightsMatch,
} from "@/components/dashboard/PickupBadges";

function buildInitialDrafts(pickups) {
  const next = {};
  for (const p of pickups) {
    if (getPickupStatus(p) !== "PAID") continue;
    next[p._id] = {};
    for (const item of p.items || []) {
      const actual = Number(item.actualWeight || 0);
      next[p._id][item._id] = {
        recyclableWeight:
          item.recyclableWeight !== null && item.recyclableWeight !== undefined
            ? String(item.recyclableWeight)
            : String(actual),
        nonRecyclableWeight:
          item.nonRecyclableWeight !== null &&
          item.nonRecyclableWeight !== undefined
            ? String(item.nonRecyclableWeight)
            : "0",
        recyclingCenterId:
          item.recyclingCenterId?._id ||
          item.recyclingCenterId ||
          p.centerId?._id ||
          p.centerId ||
          "",
        processingNotes: item.processingNotes || "",
      };
    }
  }
  return next;
}

export default function OperatorRecyclingPage() {
  const [pickups, setPickups] = useState([]);
  const [centers, setCenters] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [completingId, setCompletingId] = useState(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const [assignedRes, centersRes] = await Promise.all([
        apiFetch("/api/pickups/assigned"),
        apiFetch("/api/recycling-centers", { auth: false }),
      ]);
      const list = Array.isArray(assignedRes?.pickups)
        ? assignedRes.pickups
        : [];
      setPickups(list);
      setCenters(
        Array.isArray(centersRes?.recyclingCenters)
          ? centersRes.recyclingCenters
          : []
      );
      setDrafts(buildInitialDrafts(list));
    } catch (err) {
      setError(err?.message || "Failed to load recycling queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch("/api/pickups/assigned"),
      apiFetch("/api/recycling-centers", { auth: false }),
    ])
      .then(([assignedRes, centersRes]) => {
        if (!active) return;
        const list = Array.isArray(assignedRes?.pickups)
          ? assignedRes.pickups
          : [];
        setPickups(list);
        setCenters(
          Array.isArray(centersRes?.recyclingCenters)
            ? centersRes.recyclingCenters
            : []
        );
        setDrafts(buildInitialDrafts(list));
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load recycling queue.");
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

  const paidPickups = useMemo(
    () => pickups.filter((p) => getPickupStatus(p) === "PAID"),
    [pickups]
  );

  const completedPickups = useMemo(
    () => pickups.filter((p) => getPickupStatus(p) === "COMPLETED"),
    [pickups]
  );

  const updateDraftField = (pickupId, itemId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [pickupId]: {
        ...(prev[pickupId] || {}),
        [itemId]: {
          ...(prev[pickupId]?.[itemId] || {}),
          [field]: value,
        },
      },
    }));
  };

  const isPickupSplitValid = (pickup) => {
    const items = pickup.items || [];
    if (items.length === 0) return false;

    return items.every((item) => {
      const d = drafts[pickup._id]?.[item._id];
      if (!d) return false;
      const rec = Number(d.recyclableWeight);
      const nonRec = Number(d.nonRecyclableWeight);
      const actual = Number(item.actualWeight || 0);
      return (
        Number.isFinite(rec) &&
        Number.isFinite(nonRec) &&
        rec >= 0 &&
        nonRec >= 0 &&
        actual > 0 &&
        weightsMatch(rec + nonRec, actual)
      );
    });
  };

  const handleSaveSorting = async (pickup) => {
    if (!isPickupSplitValid(pickup)) {
      toast.error(
        "Recyclable + Non-Recyclable weights must equal Actual Weight for every item."
      );
      return;
    }

    try {
      setSavingId(pickup._id);
      const payloadItems = (pickup.items || []).map((item) => {
        const d = drafts[pickup._id][item._id];
        return {
          itemId: item._id,
          recyclableWeight: Number(d.recyclableWeight),
          nonRecyclableWeight: Number(d.nonRecyclableWeight),
          recyclingCenterId: d.recyclingCenterId || null,
          processingNotes: d.processingNotes || "",
        };
      });

      const data = await apiFetch(`/api/pickups/${pickup._id}/recycle`, {
        method: "PATCH",
        body: { items: payloadItems },
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((p) => (p._id === pickup._id ? updated || p : p))
      );
      toast.success(
        "Sorting weights saved! Items marked PROCESSED. You can now mark Completed."
      );
    } catch (err) {
      toast.error(err?.message || "Failed to save recycling breakdown.");
    } finally {
      setSavingId(null);
    }
  };

  const handleMarkCompleted = async (pickup) => {
    try {
      setCompletingId(pickup._id);
      const data = await apiFetch(`/api/pickups/${pickup._id}/complete`, {
        method: "PATCH",
      });
      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((p) => (p._id === pickup._id ? updated || p : p))
      );
      toast.success(
        `Request ${pickup.requestNumber || ""} marked COMPLETED!`
      );
    } catch (err) {
      toast.error(err?.message || "Cannot mark request completed yet.");
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/operator/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-forest hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Assigned Pickups</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Sorting &amp; Recycling Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Process PAID collections by splitting actual weights into recyclable
            and non-recyclable streams at an active recycling center.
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
          <span>Refresh</span>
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

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : paidPickups.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
          <Recycle
            className="mx-auto h-10 w-10 text-brand-emerald"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No PAID requests awaiting sorting
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Once a collected request is paid via Stripe, it will appear here for
            sorting and completion.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {paidPickups.map((pickup) => {
            const status = getPickupStatus(pickup);
            const payment = getPaymentStatus(pickup);
            const allProcessed =
              Array.isArray(pickup.items) &&
              pickup.items.length > 0 &&
              pickup.items.every((it) => it.processingStatus === "PROCESSED");
            const splitValid = isPickupSplitValid(pickup);
            const canComplete =
              status === "PAID" && payment === "PAID" && allProcessed;

            return (
              <section
                key={pickup._id}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-brand-forest">
                        {pickup.requestNumber || pickup._id}
                      </span>
                      <StatusBadge status={status} />
                      <PaymentBadge paymentStatus={payment} />
                    </div>
                    <p className="mt-1 text-sm text-slate-700">
                      Customer:{" "}
                      <span className="font-semibold">
                        {pickup.customerName}
                      </span>{" "}
                      · Final Fee:{" "}
                      <span className="font-bold text-slate-900">
                        ${Number(pickup.finalFee || 0).toFixed(2)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={!splitValid || savingId === pickup._id}
                      onClick={() => handleSaveSorting(pickup)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald bg-white px-4 py-2 text-xs font-semibold text-brand-forest hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingId === pickup._id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Save Sorting Data</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canComplete || completingId === pickup._id}
                      onClick={() => handleMarkCompleted(pickup)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-xs font-semibold text-white hover:bg-brand-forest disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {completingId === pickup._id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Mark Completed</span>
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  {(pickup.items || []).map((item) => {
                    const d = drafts[pickup._id]?.[item._id] || {};
                    const actual = Number(item.actualWeight || 0);
                    const rec = Number(d.recyclableWeight || 0);
                    const nonRec = Number(d.nonRecyclableWeight || 0);
                    const sum = rec + nonRec;
                    const matches =
                      Number.isFinite(rec) &&
                      Number.isFinite(nonRec) &&
                      rec >= 0 &&
                      nonRec >= 0 &&
                      weightsMatch(sum, actual);

                    return (
                      <div
                        key={item._id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {item.categoryId?.name || item.categoryName}
                            </h3>
                            <p className="text-xs text-slate-600">
                              Actual Collected Weight:{" "}
                              <span className="font-bold text-slate-900">
                                {actual.toFixed(2)} kg
                              </span>
                            </p>
                          </div>
                          <ProcessingStatusBadge
                            processingStatus={item.processingStatus}
                          />
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <div>
                            <label
                              htmlFor={`rec-${item._id}`}
                              className="block text-xs font-medium text-slate-700"
                            >
                              Recyclable Weight (kg)
                            </label>
                            <input
                              id={`rec-${item._id}`}
                              type="number"
                              step="0.1"
                              min="0"
                              value={d.recyclableWeight ?? ""}
                              onChange={(e) =>
                                updateDraftField(
                                  pickup._id,
                                  item._id,
                                  "recyclableWeight",
                                  e.target.value
                                )
                              }
                              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`nonrec-${item._id}`}
                              className="block text-xs font-medium text-slate-700"
                            >
                              Non-Recyclable (kg)
                            </label>
                            <input
                              id={`nonrec-${item._id}`}
                              type="number"
                              step="0.1"
                              min="0"
                              value={d.nonRecyclableWeight ?? ""}
                              onChange={(e) =>
                                updateDraftField(
                                  pickup._id,
                                  item._id,
                                  "nonRecyclableWeight",
                                  e.target.value
                                )
                              }
                              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`center-${item._id}`}
                              className="block text-xs font-medium text-slate-700"
                            >
                              Recycling Center
                            </label>
                            <select
                              id={`center-${item._id}`}
                              value={d.recyclingCenterId ?? ""}
                              onChange={(e) =>
                                updateDraftField(
                                  pickup._id,
                                  item._id,
                                  "recyclingCenterId",
                                  e.target.value
                                )
                              }
                              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                            >
                              <option value="">Select center...</option>
                              {centers.map((c) => (
                                <option key={c._id} value={c._id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`notes-${item._id}`}
                              className="block text-xs font-medium text-slate-700"
                            >
                              Sorting Notes
                            </label>
                            <input
                              id={`notes-${item._id}`}
                              type="text"
                              value={d.processingNotes ?? ""}
                              onChange={(e) =>
                                updateDraftField(
                                  pickup._id,
                                  item._id,
                                  "processingNotes",
                                  e.target.value
                                )
                              }
                              placeholder="Contamination / bale notes"
                              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                            />
                          </div>
                        </div>

                        <p
                          className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                            matches ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {matches ? (
                            <>
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                Split balanced: {rec.toFixed(2)} +{" "}
                                {nonRec.toFixed(2)} = {actual.toFixed(2)} kg
                              </span>
                            </>
                          ) : (
                            <>
                              <AlertCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                Split mismatch: {sum.toFixed(2)} kg entered,
                                must equal {actual.toFixed(2)} kg
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {completedPickups.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Recently Completed ({completedPickups.length})
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {completedPickups.slice(0, 6).map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-mono font-bold text-emerald-700">
                    {p.requestNumber || p._id.slice(-8)}
                  </p>
                  <p className="text-slate-600">{p.customerName}</p>
                </div>
                <StatusBadge status="COMPLETED" />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
