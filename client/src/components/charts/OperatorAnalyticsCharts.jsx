"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function EmptyChart({ message }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
      {message}
    </div>
  );
}

export default function OperatorAnalyticsCharts({ analytics, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl border border-emerald-950/10 bg-white p-6" />
        <div className="h-72 animate-pulse rounded-2xl border border-emerald-950/10 bg-white p-6" />
      </div>
    );
  }

  const statusDistribution = analytics?.statusDistribution || [];
  const wasteByCategory = analytics?.wasteByCategory || [];
  const totalCollectedWeight = Number(
    analytics?.summary?.totalCollectedWeight || 0
  );
  const totalRecycledWeight = Number(
    analytics?.summary?.totalRecycledWeight || 0
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Collection Statistics by Status */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm shadow-emerald-950/5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Collection Statistics
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your assigned requests across workflow stages.
            </p>
          </div>
          <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand-forest">
            {analytics?.summary?.totalAssigned || 0} Total
          </span>
        </div>

        {statusDistribution.every((item) => item.count === 0) ? (
          <EmptyChart message="No assigned pickups to visualize yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={statusDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#475569" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Requests"
                  fill="#065f46"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Waste Category Distribution */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm shadow-emerald-950/5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Waste Category Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Estimated vs. collected weights across assigned categories.
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-brand-forest">
            {totalCollectedWeight.toFixed(1)} kg collected ·{" "}
            {totalRecycledWeight.toFixed(1)} kg recycled
          </span>
        </div>

        {wasteByCategory.length === 0 ? (
          <EmptyChart message="No category weight records assigned yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={wasteByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(1)} kg`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="collectedWeight"
                  name="Collected (kg)"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="estimatedWeight"
                  name="Estimated (kg)"
                  fill="#99f6e4"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
