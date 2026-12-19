"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  Recycle,
  RefreshCw,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import {
  formatPickupDate,
  getPaymentStatus,
  getPickupActualWeight,
  getPickupEstimatedWeight,
  getPickupStatus,
  PaymentBadge,
  ProcessingStatusBadge,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const TIMELINE_STEPS = [
  { key: "REQUESTED", label: "Requested" },
  { key: "APPROVED", label: "Approved" },
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "COLLECTED", label: "Collected" },
  { key: "AWAITING_PAYMENT", label: "Awaiting Payment" },
  { key: "PAID", label: "Paid" },
  { key: "COMPLETED", label: "Completed" },
];

const CANCELLABLE_STATUSES = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);

function RequestDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
      <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}

function CustomerRequestDetailContent() {
  const params = useParams();
  const requestId = params?.id;

  const [pickup, setPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const dialogRef = useRef(null);

  const handleRetry = async () => {
    if (!requestId) return;
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch(`/api/pickups/${requestId}`);
      setPickup(data?.pickup || null);
    } catch (err) {
      setError(err?.message || "Failed to load pickup request details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!requestId) return undefined;
    let active = true;

    apiFetch(`/api/pickups/${requestId}`)
      .then((data) => {
        if (active) {
          setPickup(data?.pickup || null);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load pickup request details.");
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
  }, [requestId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) {
      return undefined;
    }
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const status = getPickupStatus(pickup);
  const payment = getPaymentStatus(pickup);

  const timelineIndex = useMemo(() => {
    // Once AWAITING_PAYMENT is reached, COLLECTED has already been completed
    return TIMELINE_STEPS.findIndex((s) => s.key === status);
  }, [status]);

  const recyclingTotals = useMemo(() => {
    const items = Array.isArray(pickup?.items) ? pickup.items : [];
    const totalActual = Number(getPickupActualWeight(pickup) || 0);
    const totalRecyclable = items.reduce(
      (sum, it) => sum + Number(it.recyclableWeight || 0),
      0
    );
    const totalNonRecyclable = items.reduce(
      (sum, it) => sum + Number(it.nonRecyclableWeight || 0),
      0
    );
    const allProcessed =
      items.length > 0 &&
      items.every((it) => it.processingStatus === "PROCESSED");
    const recoveryPct =
      totalActual > 0 ? Math.round((totalRecyclable / totalActual) * 100) : 0;

    return {
      totalActual,
      totalRecyclable,
      totalNonRecyclable,
      allProcessed,
      recoveryPct,
    };
  }, [pickup]);

  const handlePayNow = async () => {
    if (!pickup) return;
    try {
      setPaying(true);
      const data = await apiFetch("/api/payments/create-checkout-session", {
        method: "POST",
        body: { pickupId: pickup._id },
      });
      if (!data?.url) {
        toast.error("Stripe checkout URL was not returned.");
        setPaying(false);
        return;
      }
      window.location.assign(data.url);
    } catch (err) {
      toast.error(err?.message || "Could not launch Stripe Checkout.");
      setPaying(false);
    }
  };

  const confirmCancel = async () => {
    if (!pickup) return;
    try {
      setCancelling(true);
      const data = await apiFetch(`/api/pickups/${pickup._id}/cancel`, {
        method: "PATCH",
      });
      setPickup(data?.pickup || { ...pickup, requestStatus: "CANCELLED" });
      toast.success("Pickup request cancelled.");
      dialogRef.current?.close();
    } catch (err) {
      toast.error(err?.message || "Unable to cancel pickup.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !pickup) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/pickups"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Pickups</span>
        </Link>
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="text-sm font-medium text-red-800">
            {error || "Pickup request not found."}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const isClosed = status === "CANCELLED" || status === "REJECTED";
  const canPay = status === "AWAITING_PAYMENT" && payment !== "PAID";
  const canCancel = CANCELLABLE_STATUSES.has(status) && payment !== "PAID";
  const totalEstWeight = getPickupEstimatedWeight(pickup);
  const totalActualWeight = getPickupActualWeight(pickup);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/pickups"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-forest hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to My Pickups</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-slate-900">
              {pickup.requestNumber || pickup._id}
            </h1>
            <StatusBadge
              status={status}
              labelOverride={status === "PAID" ? "Awaiting Sorting" : undefined}
            />
            <PaymentBadge paymentStatus={payment} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Created {formatPickupDate(pickup.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canPay && (
            <button
              type="button"
              disabled={paying}
              onClick={handlePayNow}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-emerald px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest disabled:opacity-60"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {paying
                  ? "Redirecting..."
                  : payment === "FAILED"
                    ? `Retry Payment ($${Number(pickup.finalFee || 0).toFixed(2)})`
                    : `Pay Now ($${Number(pickup.finalFee || 0).toFixed(2)})`}
              </span>
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              disabled={paying}
              onClick={() => dialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Cancel Request</span>
            </button>
          )}
        </div>
      </div>

      {/* Rejection or Cancellation Alert */}
      {status === "REJECTED" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-bold text-rose-900">
              Request Rejected by Admin
            </h2>
            <p className="mt-1 text-sm text-rose-800">
              {pickup.rejectionReason || "No rejection reason provided."}
            </p>
          </div>
        </div>
      )}

      {status === "CANCELLED" && (
        <div className="rounded-2xl border border-slate-300 bg-slate-100 p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Request Cancelled
          </h2>
          {pickup.cancellationReason && (
            <p className="mt-1 text-sm text-slate-700">
              Reason: {pickup.cancellationReason}
            </p>
          )}
        </div>
      )}

      {/* Lifecycle Timeline */}
      {status !== "REJECTED" && status !== "CANCELLED" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-bold tracking-wide text-slate-700 uppercase">
            Collection Lifecycle
          </h2>
          <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = timelineIndex >= idx;
              const current = timelineIndex === idx;
              return (
                <li
                  key={step.key}
                  className={`rounded-xl border p-3 text-center ${
                    current
                      ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20"
                      : reached
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
                    {reached ? (
                      <CheckCircle2
                        className="h-5 w-5 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                        {idx + 1}
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-2 text-xs font-semibold ${
                      reached ? "text-emerald-900" : "text-slate-500"
                    }`}
                  >
                    {step.label}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Payment Confirmed — Awaiting Sorting Notice */}
      {status === "PAID" && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/80 p-5"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-bold text-teal-950">
              Payment received — awaiting sorting
            </h2>
            <p className="mt-1 text-sm text-teal-900">
              Your payment has been confirmed. Our operator is sorting your
              items at the recycling facility, and your final recycling summary
              will appear here once processing is complete.
            </p>
          </div>
        </div>
      )}

      {/* Weight & Fee Summary + Operator & Collection Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Pickup &amp; Operator Details</span>
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Service Area</dt>
              <dd className="font-medium text-slate-900">
                {pickup.areaId?.name || "—"} ({pickup.areaId?.city || ""})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Pickup Address</dt>
              <dd className="text-right font-medium text-slate-900">
                {pickup.address}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Preferred Window</dt>
              <dd className="text-slate-800">
                {formatPickupDate(pickup.pickupDate)} · {pickup.timeSlot}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Assigned Operator</dt>
              <dd className="font-semibold text-slate-900">
                {pickup.assignedOperatorName ||
                  (pickup.assignedOperatorId ? "Assigned" : "Pending assignment")}
              </dd>
            </div>
            {pickup.scheduledDate && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Confirmed Schedule</dt>
                <dd className="font-semibold text-indigo-700">
                  {formatPickupDate(pickup.scheduledDate)} ·{" "}
                  {pickup.scheduledTimeSlot}
                </dd>
              </div>
            )}
            {pickup.collectedAt && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Collected At</dt>
                <dd className="text-slate-800">
                  {formatPickupDate(pickup.collectedAt)}
                </dd>
              </div>
            )}
            {pickup.collectionNotes && (
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-xs font-semibold text-slate-500 uppercase">
                  Operator Collection Notes
                </dt>
                <dd className="mt-1 text-sm text-slate-700">
                  {pickup.collectionNotes}
                </dd>
              </div>
            )}
            {pickup.collectionProofUrl && (
              <div className="border-t border-slate-100 pt-2">
                <a
                  href={pickup.collectionProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <span>View Collection Proof Image</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Recycle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Weight, Billing &amp; Recycling Summary</span>
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Estimated Total Weight</dt>
              <dd className="font-medium text-slate-900">
                {totalEstWeight.toFixed(2)} kg
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Actual Collected Weight</dt>
              <dd className="font-semibold text-slate-900">
                {totalActualWeight !== null
                  ? `${totalActualWeight.toFixed(2)} kg`
                  : isClosed
                    ? "—"
                    : "Pending collection"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Estimated Amount</dt>
              <dd className="text-slate-700">
                ${Number(pickup.estimatedAmount || 0).toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-100 pt-2">
              <dt className="font-semibold text-slate-900">
                Verified Final Fee
              </dt>
              <dd
                className={
                  isClosed && pickup.finalFee == null
                    ? "text-sm font-medium text-slate-500"
                    : "text-lg font-bold text-brand-forest"
                }
              >
                {pickup.finalFee !== null && pickup.finalFee !== undefined
                  ? `$${Number(pickup.finalFee).toFixed(2)}`
                  : isClosed
                    ? "Not billed"
                    : "Calculated after weighing"}
              </dd>
            </div>

            {recyclingTotals.allProcessed && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-bold tracking-wide text-emerald-900 uppercase">
                  Recycling Outcome ({recyclingTotals.recoveryPct}% Recovered)
                </p>
                <div className="mt-2 flex justify-between text-xs text-emerald-950">
                  <span>
                    Recyclable: {recyclingTotals.totalRecyclable.toFixed(2)} kg
                  </span>
                  <span>
                    Non-Recyclable:{" "}
                    {recyclingTotals.totalNonRecyclable.toFixed(2)} kg
                  </span>
                </div>
              </div>
            )}
          </dl>
        </section>
      </div>

      {/* Itemized Breakdown Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Waste Item Breakdown
          </h2>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="request-items-caption"
          className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <table className="w-full min-w-[680px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
            <caption id="request-items-caption" className="sr-only">
              Per-item waste weights, rates, and recycling processing status
            </caption>
            <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th className="border-b border-slate-200 py-3 pr-3 pl-4">
                  Category
                </th>
                <th className="border-b border-slate-200 px-3 py-3">Rate/kg</th>
                <th className="border-b border-slate-200 px-3 py-3">
                  Est. / Actual
                </th>
                <th className="border-b border-slate-200 px-3 py-3">
                  Recyclable / Non-Recyclable
                </th>
                <th className="border-b border-slate-200 px-3 py-3">
                  Recycling Center
                </th>
                <th className="border-b border-slate-200 py-3 pr-4 pl-3">
                  Processing
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(pickup.items || []).map((item) => (
                <tr key={item._id || item.categoryName}>
                  <th
                    scope="row"
                    className="py-3.5 pr-3 pl-4 font-semibold break-words text-slate-900"
                  >
                    {item.categoryId?.name || item.categoryName}
                  </th>
                  <td className="px-3 py-3.5 text-slate-700">
                    ${Number(item.savedPricePerKg || 0).toFixed(2)}
                  </td>
                  <td className="px-3 py-3.5 text-slate-700">
                    {Number(item.estimatedWeight || 0).toFixed(1)} kg /{" "}
                    {item.actualWeight != null
                      ? `${Number(item.actualWeight).toFixed(1)} kg`
                      : "—"}
                  </td>
                  <td className="px-3 py-3.5 text-slate-700">
                    {item.processingStatus === "PROCESSED"
                      ? `${Number(item.recyclableWeight || 0).toFixed(1)} kg / ${Number(item.nonRecyclableWeight || 0).toFixed(1)} kg`
                      : isClosed
                        ? "—"
                        : "Pending sorting"}
                  </td>
                  <td className="px-3 py-3.5 break-words text-slate-600">
                    {item.recyclingCenterId?.name || "—"}
                  </td>
                  <td className="py-3.5 pr-4 pl-3">
                    {isClosed && item.processingStatus !== "PROCESSED" ? (
                      <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        {status === "REJECTED" ? "Rejected" : "Cancelled"}
                      </span>
                    ) : (
                      <ProcessingStatusBadge
                        processingStatus={item.processingStatus}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="detail-cancel-title"
        className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        <div className="space-y-4">
          <h1 id="detail-cancel-title" className="text-xl font-bold">
            Cancel {pickup.requestNumber || "this request"}?
          </h1>
          <p className="text-sm text-slate-600">
            This action will mark your pickup request as CANCELLED.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              disabled={cancelling}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Keep Pickup
            </button>
            <button
              type="button"
              onClick={confirmCancel}
              disabled={cancelling}
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {cancelling ? "Cancelling..." : "Cancel Pickup"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default function CustomerRequestDetailPage() {
  return (
    <Suspense fallback={<RequestDetailSkeleton />}>
      <CustomerRequestDetailContent />
    </Suspense>
  );
}
