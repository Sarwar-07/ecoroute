"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  CheckCircle2,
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

const ASSIGNABLE_STATUSES = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);
const REJECTABLE_STATUSES = new Set(["REQUESTED", "APPROVED"]);
const CANCELLABLE_STATUSES = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);

export default function AdminPickupsPage() {
  const [pickups, setPickups] = useState([]);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [selectedOperators, setSelectedOperators] = useState({});
  const [approvingId, setApprovingId] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const rejectDialogRef = useRef(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const cancelDialogRef = useRef(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const query = statusFilter
        ? `?status=${encodeURIComponent(statusFilter)}`
        : "";
      const [pickupsRes, operatorsRes] = await Promise.all([
        apiFetch(`/api/pickups${query}`),
        apiFetch("/api/users?role=operator&activeOnly=true"),
      ]);
      setPickups(Array.isArray(pickupsRes?.pickups) ? pickupsRes.pickups : []);
      setOperators(
        Array.isArray(operatorsRes?.users) ? operatorsRes.users : []
      );
    } catch (err) {
      setError(err?.message || "Failed to load pickups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const query = statusFilter
      ? `?status=${encodeURIComponent(statusFilter)}`
      : "";

    Promise.all([
      apiFetch(`/api/pickups${query}`),
      apiFetch("/api/users?role=operator&activeOnly=true"),
    ])
      .then(([pickupsRes, operatorsRes]) => {
        if (!active) return;
        setPickups(
          Array.isArray(pickupsRes?.pickups) ? pickupsRes.pickups : []
        );
        setOperators(
          Array.isArray(operatorsRes?.users) ? operatorsRes.users : []
        );
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load pickups.");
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
  }, [statusFilter]);

  const filteredPickups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pickups;

    return pickups.filter((p) => {
      return (
        p.requestNumber?.toLowerCase().includes(q) ||
        p.customerName?.toLowerCase().includes(q) ||
        p.customerEmail?.toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q) ||
        getPickupCategoryLabel(p).toLowerCase().includes(q)
      );
    });
  }, [pickups, searchQuery]);

  const handleApproveAndAssign = async (
    pickupId,
    operatorId,
    { isReassign = false } = {}
  ) => {
    if (!operatorId) return;
    try {
      if (isReassign) {
        setBusyId(pickupId);
      } else {
        setApprovingId(pickupId);
      }
      const data = await apiFetch(`/api/pickups/${pickupId}/approve`, {
        method: "PATCH",
        body: { assignedOperatorId: operatorId },
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) => (item._id === pickupId ? updated || item : item))
      );
      setSelectedOperators((prev) => {
        if (!(pickupId in prev)) return prev;
        const next = { ...prev };
        delete next[pickupId];
        return next;
      });
      toast.success(
        isReassign
          ? "Operator reassigned."
          : "Request approved and operator assigned."
      );
    } catch (err) {
      toast.error(err?.message || "Could not approve and assign operator.");
    } finally {
      if (isReassign) {
        setBusyId(null);
      } else {
        setApprovingId(null);
      }
    }
  };

  const openRejectDialog = (pickup) => {
    setRejectTarget(pickup);
    setRejectionReason("");
    rejectDialogRef.current?.showModal();
  };

  const confirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectionReason.trim().length < 3) {
      toast.error("Please enter a clear rejection reason (at least 3 chars).");
      return;
    }

    try {
      setRejecting(true);
      const data = await apiFetch(`/api/pickups/${rejectTarget._id}/reject`, {
        method: "PATCH",
        body: { rejectionReason: rejectionReason.trim() },
      });
      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === rejectTarget._id ? updated || item : item
        )
      );
      toast.success("Pickup request rejected.");
      rejectDialogRef.current?.close();
      setRejectTarget(null);
    } catch (err) {
      toast.error(err?.message || "Could not reject request.");
    } finally {
      setRejecting(false);
    }
  };

  const openCancelDialog = (pickup) => {
    setCancelTarget(pickup);
    cancelDialogRef.current?.showModal();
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
          item._id === cancelTarget._id ? updated || item : item
        )
      );
      toast.success("Pickup request cancelled.");
      cancelDialogRef.current?.close();
      setCancelTarget(null);
    } catch (err) {
      toast.error(err?.message || "Could not cancel request.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Admin Console"
        title="All Pickup Requests"
        description="Search by request number or customer, approve & assign active operators, reassign before collection, or reject with a reason."
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-950 shadow-sm transition-colors hover:bg-emerald-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Search & 9-Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="admin-pickup-search" className="sr-only">
            Search pickups
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="admin-pickup-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search REQ #, customer, email, address..."
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-56">
          <label htmlFor="admin-pickup-status" className="sr-only">
            Filter by status
          </label>
          <select
            id="admin-pickup-status"
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
            }}
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {REQUEST_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-emerald-950/5">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredPickups.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No matching pickup requests
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Adjust your status filter or search query to view requests.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-pickups-caption"
            className="max-h-[580px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="admin-pickups-caption" className="sr-only">
                All platform pickup requests
              </caption>
              <thead className="sticky top-0 z-10 bg-emerald-50/40 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-2.5 pl-4"
                  >
                    Request &amp; Customer
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Categories &amp; Fee
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Area &amp; Schedule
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
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Operator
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
                  const canAssign = ASSIGNABLE_STATUSES.has(status);
                  const canReject = REJECTABLE_STATUSES.has(status);
                  const canCancel =
                    CANCELLABLE_STATUSES.has(status) && payment !== "PAID";
                  const isRequested = status === "REQUESTED";
                  const isBusy = busyId === pickup._id;
                  const isApproving = approvingId === pickup._id;
                  const selectedOperatorId =
                    selectedOperators[pickup._id] || "";
                  const hasFinalFee =
                    pickup.finalFee !== null && pickup.finalFee !== undefined;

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
                          Est. {getPickupEstimatedWeight(pickup).toFixed(1)} kg ($
                          {Number(pickup.estimatedAmount || 0).toFixed(2)})
                        </p>
                        {hasFinalFee && (
                          <p className="text-xs font-semibold text-brand-forest">
                            Final: ${Number(pickup.finalFee).toFixed(2)}
                          </p>
                        )}
                      </td>
                      <td className="px-2.5 py-3.5 align-top text-slate-600">
                        <p className="font-medium break-words text-slate-800">
                          {pickup.areaId?.name || "—"}
                        </p>
                        <p className="text-xs break-words text-slate-500">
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
                        {status === "REJECTED" && pickup.rejectionReason && (
                          <p className="mt-1 max-w-[150px] text-xs break-words text-rose-700">
                            {pickup.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <PaymentBadge paymentStatus={payment} />
                      </td>
                      <td className="px-2.5 py-3.5 align-top">
                        <select
                          aria-label={`Assign operator for ${pickup.requestNumber || pickup.customerName}`}
                          disabled={!canAssign || isBusy || isApproving}
                          value={
                            isRequested
                              ? selectedOperatorId
                              : pickup.assignedOperatorId || ""
                          }
                          onChange={(e) => {
                            const nextOperatorId = e.target.value;
                            if (isRequested) {
                              setSelectedOperators((prev) => ({
                                ...prev,
                                [pickup._id]: nextOperatorId,
                              }));
                              return;
                            }
                            handleApproveAndAssign(pickup._id, nextOperatorId, {
                              isReassign: true,
                            });
                          }}
                          className="w-36 max-w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-9 pl-2.5 text-xs text-slate-800 focus:border-brand-emerald focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="">
                            {operators.length === 0
                              ? "No active operators"
                              : isRequested
                                ? "Assign operator..."
                                : "Reassign operator..."}
                          </option>
                          {operators.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.name || op.email}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 pr-4 pl-2.5 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {isRequested && (
                            <button
                              type="button"
                              disabled={
                                !selectedOperatorId || isApproving || isBusy
                              }
                              onClick={() =>
                                handleApproveAndAssign(
                                  pickup._id,
                                  selectedOperatorId
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-brand-emerald px-2 py-1 text-xs font-semibold text-white hover:bg-brand-forest disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              {isApproving ? (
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
                              <span>
                                {isApproving ? "Approving..." : "Approve"}
                              </span>
                            </button>
                          )}
                          {canReject && (
                            <button
                              type="button"
                              disabled={isBusy || isApproving}
                              onClick={() => openRejectDialog(pickup)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              disabled={isBusy || isApproving}
                              onClick={() => openCancelDialog(pickup)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              <XCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Cancel</span>
                            </button>
                          )}
                          {!isRequested && !canReject && !canCancel && (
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

      {/* Reject Dialog */}
      <dialog
        ref={rejectDialogRef}
        closedby="any"
        aria-labelledby="reject-modal-title"
        onClose={() => setRejectTarget(null)}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {rejectTarget && (
          <form onSubmit={confirmReject} className="space-y-4">
            <h1 id="reject-modal-title" className="text-xl font-bold">
              Reject {rejectTarget.requestNumber || "Request"}?
            </h1>
            <p className="text-sm text-slate-600">
              Provide a clear rejection reason for {rejectTarget.customerName}.
            </p>
            <div>
              <label
                htmlFor="rejection-reason-input"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Rejection Reason
              </label>
              <textarea
                id="rejection-reason-input"
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Hazardous materials are not supported in this pickup zone."
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-rose-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => rejectDialogRef.current?.close()}
                disabled={rejecting}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Keep Request
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {rejecting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Confirm Reject</span>
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Cancel Dialog */}
      <dialog
        ref={cancelDialogRef}
        closedby="any"
        aria-labelledby="admin-cancel-title"
        onClose={() => setCancelTarget(null)}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <h1 id="admin-cancel-title" className="text-xl font-bold">
              Cancel {cancelTarget.requestNumber || "Request"}?
            </h1>
            <p className="text-sm text-slate-600">
              This will mark the pickup request as CANCELLED.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => cancelDialogRef.current?.close()}
                disabled={cancelling}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Keep Request
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {cancelling ? "Cancelling..." : "Cancel Request"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
