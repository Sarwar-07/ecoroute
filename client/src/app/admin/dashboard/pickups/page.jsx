"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import {
  formatPickupDate,
  PaymentBadge,
  StatusBadge,
} from "@/components/dashboard/PickupBadges";

const STATUS_OPTIONS = [
  "pending",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
];

export default function AdminPickupsPage() {
  const [pickups, setPickups] = useState([]);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchInitialData = async (status = statusFilter) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const [pickupsRes, operatorsRes] = await Promise.all([
      apiFetch(`/api/pickups${query}`),
      apiFetch("/api/users?role=operator&activeOnly=true"),
    ]);

    return {
      pickups: Array.isArray(pickupsRes?.pickups) ? pickupsRes.pickups : [],
      operators: Array.isArray(operatorsRes?.users) ? operatorsRes.users : [],
    };
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetchInitialData(statusFilter);
      setPickups(res.pickups);
      setOperators(res.operators);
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
        p.customerName?.toLowerCase().includes(q) ||
        p.customerEmail?.toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q) ||
        (p.categoryId?.name || p.categoryName || "").toLowerCase().includes(q)
      );
    });
  }, [pickups, searchQuery]);

  const handleAssignOperator = async (pickupId, operatorId) => {
    if (!operatorId) return;
    try {
      setBusyId(pickupId);
      const data = await apiFetch(`/api/pickups/${pickupId}/assign`, {
        method: "PATCH",
        body: { assignedOperatorId: operatorId },
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === pickupId ? updated || item : item
        )
      );
      toast.success("Operator assigned to pickup.");
    } catch (err) {
      toast.error(err?.message || "Could not assign operator.");
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusUpdate = async (pickupId, nextStatus) => {
    if (!nextStatus || nextStatus === "pending") return;
    try {
      setBusyId(pickupId);
      const data = await apiFetch(`/api/pickups/${pickupId}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });

      const updated = data?.pickup;
      setPickups((prev) =>
        prev.map((item) =>
          item._id === pickupId
            ? updated || { ...item, status: nextStatus }
            : item
        )
      );
      toast.success("Pickup status updated.");
    } catch (err) {
      toast.error(err?.message || "Could not update pickup status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            All Pickup Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter requests, assign active field operators, and update workflow
            statuses.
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

      {/* Filters */}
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
            placeholder="Search customer, email, address..."
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-52">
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
            className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}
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

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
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
            className="max-h-[580px] overflow-auto focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left text-sm">
              <caption id="admin-pickups-caption" className="sr-only">
                All platform pickup requests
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
                    Category &amp; Est.
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Area &amp; Schedule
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
                    className="border-b border-slate-200 px-4 py-3.5"
                  >
                    Assign Operator
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-6 py-3.5"
                  >
                    Update Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPickups.map((pickup) => {
                  const lockedAssign =
                    pickup.status === "completed" ||
                    pickup.status === "cancelled";
                  const isBusy = busyId === pickup._id;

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
                          {Number(pickup.estimatedWeightKg || 0).toFixed(1)} kg ·
                          ${Number(pickup.estimatedAmount || 0).toFixed(2)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <p className="font-medium text-slate-800">
                          {pickup.areaId?.name || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatPickupDate(pickup.pickupDate)} ·{" "}
                          {pickup.timeSlot}
                        </p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge status={pickup.status} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <PaymentBadge paymentStatus={pickup.paymentStatus} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <select
                          aria-label={`Assign operator for ${pickup.customerName}`}
                          disabled={lockedAssign || isBusy}
                          value={pickup.assignedOperatorId || ""}
                          onChange={(e) =>
                            handleAssignOperator(pickup._id, e.target.value)
                          }
                          className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="">
                            {operators.length === 0
                              ? "No active operators"
                              : "Select operator..."}
                          </option>
                          {operators.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.name || op.email}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          aria-label={`Update status for ${pickup.customerName}`}
                          disabled={isBusy}
                          value={pickup.status}
                          onChange={(e) =>
                            handleStatusUpdate(pickup._id, e.target.value)
                          }
                          className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 disabled:opacity-60"
                        >
                          <option value="pending" disabled>
                            Pending
                          </option>
                          <option value="confirmed">Confirmed</option>
                          <option value="assigned">Assigned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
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
