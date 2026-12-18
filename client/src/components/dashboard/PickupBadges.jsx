const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-sky-100 text-sky-800 border-sky-200",
  assigned: "bg-indigo-100 text-indigo-800 border-indigo-200",
  in_progress: "bg-purple-100 text-purple-800 border-purple-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-slate-200 text-slate-700 border-slate-300",
};

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const PAYMENT_STYLES = {
  unpaid: "bg-slate-100 text-slate-700 border-slate-200",
  paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  refunded: "bg-rose-100 text-rose-800 border-rose-200",
};

const PAYMENT_LABELS = {
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

export function StatusBadge({ status }) {
  const key = String(status || "pending").toLowerCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.pending;
  const label = STATUS_LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {label}
    </span>
  );
}

export function PaymentBadge({ paymentStatus }) {
  const key = String(paymentStatus || "unpaid").toLowerCase();
  const style = PAYMENT_STYLES[key] || PAYMENT_STYLES.unpaid;
  const label = PAYMENT_LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {label}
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
