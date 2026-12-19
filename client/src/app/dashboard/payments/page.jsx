"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  ReceiptText,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import apiFetch from "@/lib/api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import {
  PAYMENT_STATUSES,
  PaymentBadge,
} from "@/components/dashboard/PickupBadges";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncateId(value, start = 10, end = 6) {
  if (!value) return "—";
  const str = String(value);
  if (str.length <= start + end + 3) return str;
  return `${str.slice(0, start)}...${str.slice(-end)}`;
}

export default function CustomerPaymentsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedTx, setSelectedTx] = useState(null);
  const dialogRef = useRef(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/payments/my");
      setTransactions(
        Array.isArray(data?.transactions) ? data.transactions : []
      );
    } catch (err) {
      setError(err?.message || "Failed to load payment history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/payments/my")
      .then((data) => {
        if (active) {
          setTransactions(
            Array.isArray(data?.transactions) ? data.transactions : []
          );
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load payment history.");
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

  const stats = useMemo(() => {
    const total = transactions.length;
    const paidTxs = transactions.filter((t) => t.status === "PAID");
    const totalPaidAmount = paidTxs.reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );
    return {
      total,
      paidCount: paidTxs.length,
      totalPaidAmount,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== "ALL" && tx.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tx.requestNumber?.toLowerCase().includes(q) ||
        tx.stripeSessionId?.toLowerCase().includes(q) ||
        tx.stripePaymentIntentId?.toLowerCase().includes(q) ||
        tx._id?.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, statusFilter]);

  const openDetails = (tx) => {
    setSelectedTx(tx);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeDetails = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setSelectedTx(null);
  };

  const kpiCards = [
    {
      label: "Total Transactions",
      value: stats.total,
      icon: ReceiptText,
      accent: "bg-slate-100 text-slate-700",
      topBorder: "border-t-slate-400",
    },
    {
      label: "Verified Paid",
      value: stats.paidCount,
      icon: CheckCircle2,
      accent: "bg-emerald-100 text-emerald-700",
      topBorder: "border-t-emerald-500",
    },
    {
      label: "Total Amount Paid",
      value: `$${stats.totalPaidAmount.toFixed(2)}`,
      icon: DollarSign,
      accent: "bg-teal-100 text-teal-700",
      topBorder: "border-t-teal-500",
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Customer Portal"
        title="Payment History"
        description="Inspect verified Stripe transactions, checkout session IDs, and linked pickup invoices."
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

      {/* KPI Row */}
      <section
        aria-label="Payment summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {loading
          ? Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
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

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="payment-search" className="sr-only">
            Search transactions
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="payment-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search REQ #, session or payment ID..."
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-52">
          <label htmlFor="payment-status-filter" className="sr-only">
            Filter by payment status
          </label>
          <select
            id="payment-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          >
            <option value="ALL">All Statuses ({transactions.length})</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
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
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Transactions Table */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-emerald-950/5">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard
              className="mx-auto h-10 w-10 text-brand-emerald"
              aria-hidden="true"
            />
            <p className="mt-3 text-base font-semibold text-slate-900">
              {transactions.length === 0
                ? "No payment transactions yet"
                : "No transactions match this filter"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {transactions.length === 0
                ? "Verified Stripe invoices will appear here once you complete checkout for a collected pickup."
                : "Clear your search or status filter to view all transactions."}
            </p>
            {transactions.length === 0 && (
              <Link
                href="/dashboard/pickups"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white hover:bg-brand-forest"
              >
                <span>Go to My Pickups</span>
              </Link>
            )}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="payments-table-caption"
            className="max-h-[540px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <table className="w-full min-w-[740px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="payments-table-caption" className="sr-only">
                Customer payment transaction history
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
                    Transaction / Session
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Amount
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Method
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-2.5 py-3"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-4 pl-2.5 text-right"
                  >
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx._id}
                    className="transition-colors hover:bg-emerald-50/30"
                  >
                    <th
                      scope="row"
                      className="py-3.5 pr-2.5 pl-4 align-top font-mono text-xs font-semibold whitespace-nowrap text-brand-forest"
                    >
                      {tx.pickupId ? (
                        <Link
                          href={`/dashboard/requests/${tx.pickupId}`}
                          className="hover:underline"
                        >
                          {tx.requestNumber || tx.pickupId.slice(-8)}
                        </Link>
                      ) : (
                        <span>{tx.requestNumber || "—"}</span>
                      )}
                    </th>
                    <td className="px-2.5 py-3.5 align-top font-mono text-xs text-slate-600">
                      <p title={tx.stripeSessionId}>
                        {truncateId(tx.stripeSessionId)}
                      </p>
                      {tx.stripePaymentIntentId && (
                        <p
                          title={tx.stripePaymentIntentId}
                          className="text-[11px] text-slate-400"
                        >
                          {truncateId(tx.stripePaymentIntentId)}
                        </p>
                      )}
                    </td>
                    <td className="px-2.5 py-3.5 align-top whitespace-nowrap">
                      <p className="font-bold text-slate-900">
                        ${Number(tx.amount || 0).toFixed(2)}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {tx.currency || "USD"}
                      </p>
                    </td>
                    <td className="px-2.5 py-3.5 align-top whitespace-nowrap text-xs text-slate-700">
                      {tx.paymentMethod || "Stripe Card"}
                    </td>
                    <td className="px-2.5 py-3.5 align-top text-xs text-slate-600">
                      {formatDateTime(tx.paidAt || tx.createdAt)}
                    </td>
                    <td className="px-2.5 py-3.5 align-top">
                      <PaymentBadge paymentStatus={tx.status} />
                    </td>
                    <td className="py-3.5 pr-4 pl-2.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => openDetails(tx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-brand-tint/50 hover:text-brand-forest"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Details Dialog */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="tx-detail-title"
        onClose={() => setSelectedTx(null)}
        className="m-auto w-[min(94vw,32rem)] rounded-2xl border border-emerald-950/10 bg-white p-6 text-slate-900 shadow-2xl"
      >
        {selectedTx && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
                  Transaction Details
                </p>
                <h2
                  id="tx-detail-title"
                  className="mt-1 font-mono text-lg font-bold text-slate-900"
                >
                  {selectedTx.requestNumber || "EcoRoute Invoice"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDetails}
                aria-label="Close transaction details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-600">
                  Amount ({selectedTx.currency || "USD"})
                </p>
                <p className="text-2xl font-bold text-brand-forest">
                  ${Number(selectedTx.amount || 0).toFixed(2)}
                </p>
              </div>
              <PaymentBadge paymentStatus={selectedTx.status} />
            </div>

            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="font-medium text-slate-500">Payment Method</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedTx.paymentMethod || "Stripe Card"}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="font-medium text-slate-500">Paid Date</dt>
                <dd className="text-slate-800">
                  {selectedTx.paidAt ? formatDateTime(selectedTx.paidAt) : "Not paid yet"}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="font-medium text-slate-500">Created Date</dt>
                <dd className="text-slate-800">
                  {formatDateTime(selectedTx.createdAt)}
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-2.5">
                <dt className="font-medium text-slate-500">
                  Stripe Session ID
                </dt>
                <dd className="mt-1 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-[11px] break-all text-slate-700">
                  {selectedTx.stripeSessionId}
                </dd>
              </div>
              {selectedTx.stripePaymentIntentId && (
                <div>
                  <dt className="font-medium text-slate-500">
                    Payment Intent ID
                  </dt>
                  <dd className="mt-1 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-[11px] break-all text-slate-700">
                    {selectedTx.stripePaymentIntentId}
                  </dd>
                </div>
              )}
              {selectedTx.failureReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <dt className="text-xs font-semibold text-rose-800">
                    Failure Reason
                  </dt>
                  <dd className="mt-0.5 text-xs text-rose-700">
                    {selectedTx.failureReason}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              {selectedTx.pickupId && (
                <Link
                  href={`/dashboard/requests/${selectedTx.pickupId}`}
                  onClick={closeDetails}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-xs font-semibold text-white hover:bg-brand-forest"
                >
                  <span>View Request</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
