export const REQUEST_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

export const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"];

const STATUS_STYLES = {
  REQUESTED: "bg-amber-100 text-amber-800 border-amber-200",
  APPROVED: "bg-sky-100 text-sky-800 border-sky-200",
  REJECTED: "bg-rose-100 text-rose-800 border-rose-200",
  SCHEDULED: "bg-indigo-100 text-indigo-800 border-indigo-200",
  COLLECTED: "bg-cyan-100 text-cyan-800 border-cyan-200",
  AWAITING_PAYMENT: "bg-orange-100 text-orange-800 border-orange-200",
  PAID: "bg-teal-100 text-teal-800 border-teal-200",
  COMPLETED: "bg-brand-tint text-brand-forest border-emerald-300",
  CANCELLED: "bg-slate-100 text-slate-700 border-slate-300",
};

const STATUS_LABELS = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SCHEDULED: "Scheduled",
  COLLECTED: "Collected",
  AWAITING_PAYMENT: "Awaiting Payment",
  PAID: "Paid",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const PAYMENT_STYLES = {
  UNPAID: "bg-slate-100 text-slate-700 border-slate-200",
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  PAID: "bg-brand-tint text-brand-forest border-emerald-300",
  FAILED: "bg-red-100 text-red-800 border-red-200",
};

const PAYMENT_LABELS = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
};

const PROCESSING_STYLES = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  PROCESSED: "bg-brand-tint text-brand-forest border-emerald-300",
};

export function getPickupStatus(pickup) {
  return String(
    pickup?.requestStatus || pickup?.status || "REQUESTED"
  ).toUpperCase();
}

export function getPaymentStatus(pickup) {
  return String(pickup?.paymentStatus || "UNPAID").toUpperCase();
}

export function getPickupCategoryLabel(pickup) {
  if (Array.isArray(pickup?.items) && pickup.items.length > 0) {
    return pickup.items
      .map((item) => item.categoryId?.name || item.categoryName)
      .filter(Boolean)
      .join(", ");
  }
  return pickup?.categoryId?.name || pickup?.categoryName || "—";
}

export function getPickupEstimatedWeight(pickup) {
  if (Array.isArray(pickup?.items) && pickup.items.length > 0) {
    return pickup.items.reduce(
      (sum, item) => sum + Number(item.estimatedWeight || 0),
      0
    );
  }
  return Number(pickup?.estimatedWeightKg || 0);
}

export function getPickupActualWeight(pickup) {
  if (Array.isArray(pickup?.items) && pickup.items.length > 0) {
    const hasActual = pickup.items.some(
      (item) => item.actualWeight !== null && item.actualWeight !== undefined
    );
    if (!hasActual) return null;
    return pickup.items.reduce(
      (sum, item) => sum + Number(item.actualWeight || 0),
      0
    );
  }
  return null;
}

export function weightsMatch(a, b) {
  return Math.round(Number(a) * 1000) === Math.round(Number(b) * 1000);
}

export function StatusBadge({ status, labelOverride }) {
  const key = String(status || "REQUESTED").toUpperCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.REQUESTED;
  const label = labelOverride || STATUS_LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {label}
    </span>
  );
}

export function PaymentBadge({ paymentStatus }) {
  const key = String(paymentStatus || "UNPAID").toUpperCase();
  const style = PAYMENT_STYLES[key] || PAYMENT_STYLES.UNPAID;
  const label = PAYMENT_LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {label}
    </span>
  );
}

export function ProcessingStatusBadge({ processingStatus }) {
  const key = String(processingStatus || "PENDING").toUpperCase();
  const style = PROCESSING_STYLES[key] || PROCESSING_STYLES.PENDING;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {key === "PROCESSED" ? "Processed" : "Pending"}
    </span>
  );
}

export function formatPickupDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
