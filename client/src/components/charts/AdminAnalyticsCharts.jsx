"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SPLIT_COLORS = ["#059669", "#cbd5e1"];

function EmptyChart({ message }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
      {message}
    </div>
  );
}

function ChartCard({ title, subtitle, badge, children }) {
  return (
    <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm shadow-emerald-950/5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {badge && (
          <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand-forest">
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export default function AdminAnalyticsCharts({ analytics, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-80 animate-pulse rounded-2xl border border-emerald-950/10 bg-white p-6"
          />
        ))}
      </div>
    );
  }

  const monthlyRequests = analytics?.monthlyRequests || [];
  const monthlyRevenue = analytics?.monthlyRevenue || [];
  const wasteByCategory = analytics?.wasteByCategory || [];
  const splitData = analytics?.recyclableVsNonRecyclable || [];
  const areaWise = analytics?.areaWiseCollection || [];
  const centerPerf = analytics?.recyclingCenterPerformance || [];
  const statusDist = (analytics?.statusDistribution || []).filter(
    (s) => s.count > 0
  );

  const totalSplitWeight = splitData.reduce(
    (sum, item) => sum + Number(item.weight || 0),
    0
  );
  const recycledPct =
    totalSplitWeight > 0
      ? Math.round(
          (Number(splitData[0]?.weight || 0) / totalSplitWeight) * 100
        )
      : 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* 1. Monthly Collection Requests & Collected Weight */}
      <ChartCard
        title="Monthly Collection Requests & Weight"
        subtitle="Pickup volume and actual collected kilograms by month."
      >
        {monthlyRequests.length === 0 ? (
          <EmptyChart message="No monthly collection requests recorded yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={monthlyRequests}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="requests"
                  name="Requests"
                  fill="#065f46"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="collectedWeight"
                  name="Collected (kg)"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* 2. Monthly Revenue */}
      <ChartCard
        title="Monthly Verified Revenue"
        subtitle="Stripe-verified paid invoices grouped by payment month."
      >
        {monthlyRevenue.length === 0 ? (
          <EmptyChart message="No verified paid revenue recorded yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={monthlyRevenue}>
                <defs>
                  <linearGradient id="ecoRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip formatter={(value) => [`$${Number(value).toFixed(2)}`, "Revenue"]} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#ecoRevenueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* 3. Waste Category Distribution */}
      <ChartCard
        title="Waste Category Distribution"
        subtitle="Collected vs. estimated kilograms across categories."
      >
        {wasteByCategory.length === 0 ? (
          <EmptyChart message="No category weight records yet." />
        ) : (
          <div className="h-64 w-full">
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
      </ChartCard>

      {/* 4. Recycled vs. Non-Recycled Split */}
      <ChartCard
        title="Recycled vs. Non-Recycled Waste"
        subtitle="Material recovery breakdown from processed sorting logs."
        badge={totalSplitWeight > 0 ? `${recycledPct}% Recovery` : null}
      >
        {totalSplitWeight <= 0 ? (
          <EmptyChart message="No processed recycling splits logged yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={splitData}
                  dataKey="weight"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {splitData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SPLIT_COLORS[idx % SPLIT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${Number(v).toFixed(2)} kg`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* 5. Area-Wise Collection */}
      <ChartCard
        title="Area-Wise Collection Stats"
        subtitle="Requests and collected kilograms per active service area."
      >
        {areaWise.length === 0 ? (
          <EmptyChart message="No area-wise collection data yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={areaWise}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="area" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="requests"
                  name="Requests"
                  fill="#0f766e"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="collectedWeight"
                  name="Collected (kg)"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* 6. Recycling Center Performance */}
      <ChartCard
        title="Recycling Center Performance"
        subtitle="Recyclable vs. non-recyclable tonnage sorted per facility."
      >
        {centerPerf.length === 0 ? (
          <EmptyChart message="No recycling center sorting data logged yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={centerPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="center"
                  tick={{ fontSize: 10, fill: "#475569" }}
                />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(2)} kg`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="recyclableWeight"
                  name="Recyclable (kg)"
                  stackId="a"
                  fill="#059669"
                />
                <Bar
                  dataKey="nonRecyclableWeight"
                  name="Non-Recyclable (kg)"
                  stackId="a"
                  fill="#94a3b8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* 7. Request Status Distribution */}
      <div className="lg:col-span-2">
        <ChartCard
          title="Collection Request Status Distribution"
          subtitle="Visual breakdown of active request counts across workflow stages."
        >
          {statusDist.length === 0 ? (
            <EmptyChart message="No pickup requests in the database yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={statusDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#475569" }}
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
        </ChartCard>
      </div>
    </div>
  );
}
