"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarPlus,
  CreditCard,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import {
  formatPickupDate,
  getPaymentStatus,
  getPickupCategoryLabel,
  getPickupEstimatedWeight,
  getPickupStatus,
  PaymentBadge,
  REQUEST_STATUSES,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const CANCELLABLE_STATUSES = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);

function PickupsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200" />
      <div className="h-10 w-96 animate-pulse rounded-full bg-slate-200" />
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

function MyPickupsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState(() => {
    const param = String(searchParams.get("status") || "").toUpperCase();
    return REQUEST_STATUSES.includes(param) ? param : "ALL";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [payingId, setPayingId] = useState(null);
  const dialogRef = useRef(null);
  const handledPaymentRef = useRef("");

  const handleRetry = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/pickups/my");
      setPickups(Array.isArray(data?.pickups) ? data.pickups : []);
    } catch (err) {
      setError(err?.message || "Failed to load pickup history.");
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
          setError(err?.message || "Failed to load pickup history.");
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

  // Verify Stripe Checkout return status when redirected back from Stripe
  useEffect(() => {
    const paymentState = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");
    if (!paymentState) return;

    const handleKey = `${paymentState}:${sessionId || ""}`;
    if (handledPaymentRef.current === handleKey) return;
    handledPaymentRef.current = handleKey;

    if (paymentState === "cancelled") {
      toast.info("Payment was cancelled. You can retry checkout anytime.");
      router.replace("/dashboard/pickups", { scroll: false });
      return;
    }

    if (paymentState === "success" && sessionId) {
      let active = true;

      apiFetch(
        `/api/payments/verify-session?sessionId=${encodeURIComponent(sessionId)}`
      )
        .then(async (verifyData) => {
          if (!active) return;
          if (verifyData?.paid) {
            const refreshed = await apiFetch("/api/pickups/my");
            if (active) {
              setPickups(
                Array.isArray(refreshed?.pickups) ? refreshed.pickups : []
              );
              toast.success("Payment verified! Request status is now PAID.");
            }
          } else {
            toast.info(
              "Payment is still processing. Refresh shortly to check status."
            );
          }
        })
        .catch((err) => {
          if (active) {
            toast.error(
              err?.message || "Could not verify payment session automatically."
            );
          }
        })
        .finally(() => {
          if (active) {
            router.replace("/dashboard/pickups", { scroll: false });
          }
        });

      return () => {
        active = false;
      };
    }

    return undefined;
  }, [searchParams, router]);

  // Light-dismiss fallback for browsers lacking <dialog closedby="any">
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
    const handlePointerDown = (event) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const statusCounts = useMemo(() => {
    const counts = {};
    for (const p of pickups) {
      const status = getPickupStatus(p);
      counts[status] = (counts[status] || 0) + 1;
    }
    return counts;
  }, [pickups]);

  const filteredPickups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return pickups.filter((p) => {
      const status = getPickupStatus(p);
      if (statusFilter !== "ALL" && status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      return (
        p.requestNumber?.toLowerCase().includes(q) ||
        getPickupCategoryLabel(p).toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q) ||
        p.areaId?.name?.toLowerCase().includes(q)
      );
    });
  }, [pickups, statusFilter, searchQuery]);

  const handlePayNow = async (pickup) => {
    try {
      setPayingId(pickup._id);
      const data = await apiFetch("/api/payments/create-checkout-session", {
        method: "POST",
        body: { pickupId: pickup._id },
      });

      if (!data?.url) {
        toast.error("Stripe checkout URL was not returned.");
        setPayingId(null);
        return;
      }

      window.location.assign(data.url);
    } catch (err) {
      toast.error(err?.message || "Could not start Stripe Checkout.");
      setPayingId(null);
    }
  };

  const openCancelDialog = (pickup) => {
    setCancelTarget(pickup);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeCancelDialog = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setCancelTarget(null);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const data = await apiFetch(`/api/pickups/${cancelTarget._id}/cancel`, {
        method: "PATCH",
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === cancelTarget._id
            ? updated || {
                ...item,
                requestStatus: "CANCELLED",
                status: "CANCELLED",
              }
            : item
        )
      );
      toast.success("Pickup request cancelled.");
      closeCancelDialog();
    } catch (err) {
      toast.error(err?.message || "Unable to cancel this pickup request.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Customer Portal"
        title="My Pickups"
        description="Track request numbers, pay finalized invoices at Awaiting Payment, and view recycling outcomes."
        actions={
          <Link
            href="/dashboard/schedule"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-black/20 transition-colors hover:bg-emerald-400"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>New Pickup</span>
          </Link>
        }
      />

      {/* Search & 9-Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="customer-pickup-search" className="sr-only">
            Search by request number or category
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="customer-pickup-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search request #, category, address..."
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-64">
          <label htmlFor="customer-pickup-status" className="sr-only">
            Filter by request status
          </label>
          <select
            id="customer-pickup-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          >
            <option value="ALL">All Statuses ({pickups.length})</option>
            {REQUEST_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status === "REQUESTED"
                  ? `Pending / Requested (${statusCounts.REQUESTED || 0})`
                  : `${status.replace("_", " ")} (${statusCounts[status] || 0})`}
              </option>
            ))}
          </select>
        </div>
      </div>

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
              No pickup requests match this filter
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Clear your search or status filter, or schedule a new pickup.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="my-pickups-caption"
            className="max-h-[540px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="my-pickups-caption" className="sr-only">
                Customer pickup request history
              </caption>
              <thead className="sticky top-0 z-10 bg-emerald-50/40 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-2.5 pl-4"
                  >
                    Request #
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Categories
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Schedule
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Fee
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Payment
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-4 pl-2.5 text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPickups.map((pickup) => {
                  const status = getPickupStatus(pickup);
                  const payment = getPaymentStatus(pickup);
                  const hasFinalFee =
                    pickup.finalFee !== null && pickup.finalFee !== undefined;

                  const canPay =
                    status === "AWAITING_PAYMENT" && payment !== "PAID";
                  const canCancel =
                    CANCELLABLE_STATUSES.has(status) && payment !== "PAID";
                  const isPaying = payingId === pickup._id;

                  return (
                    <tr key={pickup._id} className="transition-colors hover:bg-emerald-50/30">
                      <th
                        scope="row"
                        className="py-3.5 pr-2.5 pl-4 align-top font-mono text-xs font-semibold whitespace-nowrap text-brand-forest"
                      >
                        <Link
                          href={`/dashboard/requests/${pickup._id}`}
                          className="hover:underline"
                        >
                          {pickup.requestNumber || pickup._id.slice(-8)}
                        </Link>
                      </th>
                      <td className="px-2.5 py-3.5 align-top text-slate-700">
                        <p className="font-semibold break-words text-slate-900">
                          {getPickupCategoryLabel(pickup)}
                        </p>
                        <p className="text-xs break-words text-slate-500">
                          {pickup.areaId?.name || "—"} · {pickup.address}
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
                      <td className="px-2.5 py-3.5 align-top text-slate-700">
                        <p className="text-xs text-slate-500">
                          Est. {getPickupEstimatedWeight(pickup).toFixed(1)} kg ($
                          {Number(pickup.estimatedAmount || 0).toFixed(2)})
                        </p>
                        {hasFinalFee && (
                          <p className="text-xs font-bold text-slate-900">
                            Final: ${Number(pickup.finalFee).toFixed(2)}
                          </p>
                        )}
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <StatusBadge
                          status={status}
                          labelOverride={
                            status === "PAID" ? "Awaiting Sorting" : undefined
                          }
                        />
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <PaymentBadge paymentStatus={payment} />
                      </td>
                      <td className="py-3.5 pr-4 pl-2.5 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/requests/${pickup._id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Details</span>
                          </Link>

                          {canPay && (
                            <button
                              type="button"
                              disabled={isPaying}
                              onClick={() => handlePayNow(pickup)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-emerald px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-brand-forest disabled:opacity-60"
                            >
                              {isPaying ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <CreditCard
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {isPaying
                                  ? "Redirecting..."
                                  : payment === "FAILED"
                                    ? `Retry $${Number(pickup.finalFee || 0).toFixed(2)}`
                                    : `Pay $${Number(pickup.finalFee || 0).toFixed(2)}`}
                              </span>
                            </button>
                          )}

                          {canCancel && (
                            <button
                              type="button"
                              disabled={isPaying}
                              onClick={() => openCancelDialog(pickup)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                            >
                              <XCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Cancel</span>
                            </button>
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

      {/* Native Cancel Confirmation Dialog */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="cancel-pickup-title"
        onClose={() => setCancelTarget(null)}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <h1
              id="cancel-pickup-title"
              className="text-xl font-bold text-slate-900"
            >
              Cancel {cancelTarget.requestNumber || "this pickup"}?
            </h1>
            <p className="text-sm leading-6 text-slate-600">
              Your{" "}
              <span className="font-semibold text-slate-800">
                {getPickupCategoryLabel(cancelTarget)}
              </span>{" "}
              request scheduled for{" "}
              <span className="font-semibold text-slate-800">
                {formatPickupDate(
                  cancelTarget.scheduledDate || cancelTarget.pickupDate
                )}
              </span>{" "}
              will be marked as CANCELLED.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                autoFocus
                onClick={closeCancelDialog}
                disabled={cancelling}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Keep Pickup
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {cancelling && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{cancelling ? "Cancelling..." : "Cancel Pickup"}</span>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default function MyPickupsPage() {
  return (
    <Suspense fallback={<PickupsSkeleton />}>
      <MyPickupsContent />
    </Suspense>
  );
}
