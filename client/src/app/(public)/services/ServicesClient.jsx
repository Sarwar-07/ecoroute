"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  MapPin,
  Phone,
  Recycle,
  RefreshCw,
} from "lucide-react";
import apiFetch from "@/lib/api";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

export default function ServicesClient() {
  const [areas, setAreas] = useState([]);
  const [categories, setCategories] = useState([]);
  const [centers, setCenters] = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingCenters, setLoadingCenters] = useState(true);
  const [error, setError] = useState("");

  const fetchBaseData = useCallback(async () => {
    const [areasData, categoriesData] = await Promise.all([
      apiFetch("/api/areas", { auth: false }),
      apiFetch("/api/categories", { auth: false }),
    ]);

    return {
      areas: Array.isArray(areasData?.areas) ? areasData.areas : [],
      categories: Array.isArray(categoriesData?.categories)
        ? categoriesData.categories
        : [],
    };
  }, []);

  const fetchCentersByArea = useCallback(async (areaId) => {
    const query = areaId ? `?areaId=${encodeURIComponent(areaId)}` : "";
    const data = await apiFetch(`/api/recycling-centers${query}`, {
      auth: false,
    });
    return Array.isArray(data?.recyclingCenters) ? data.recyclingCenters : [];
  }, []);

  const handleSelectArea = (areaId) => {
    setLoadingCenters(true);
    setError("");
    setSelectedAreaId(areaId);
  };

  const handleRetry = async () => {
    try {
      setLoadingBase(true);
      setLoadingCenters(true);
      setError("");
      const [base, centerList] = await Promise.all([
        fetchBaseData(),
        fetchCentersByArea(selectedAreaId),
      ]);
      setAreas(base.areas);
      setCategories(base.categories);
      setCenters(centerList);
    } catch (err) {
      setError(err?.message || "Unable to load service coverage right now.");
    } finally {
      setLoadingBase(false);
      setLoadingCenters(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetchBaseData()
      .then((base) => {
        if (active) {
          setAreas(base.areas);
          setCategories(base.categories);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to load service coverage right now.");
        }
      })
      .finally(() => {
        if (active) {
          setLoadingBase(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchBaseData]);

  useEffect(() => {
    let active = true;

    fetchCentersByArea(selectedAreaId)
      .then((list) => {
        if (active) {
          setCenters(list);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to load recycling centers.");
        }
      })
      .finally(() => {
        if (active) {
          setLoadingCenters(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedAreaId, fetchCentersByArea]);

  return (
    <div className="w-full overflow-x-clip bg-[#f4fbf7]">
      {/* Page Hero Band */}
      <section className="relative overflow-hidden border-b border-emerald-900/5 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(52,211,153,0.08),transparent_50%),linear-gradient(180deg,#ffffff_0%,#fbfffd_68%,#f4fbf7_100%)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-mint/15 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold tracking-wide text-brand-forest uppercase shadow-2xs">
                <MapPin className="h-3.5 w-3.5 text-brand-emerald" aria-hidden="true" />
                Services &amp; Coverage
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Pickup Services, Areas &amp;{" "}
                <span className="text-emerald-600">Recycling Centers</span>
              </h1>
              <p className="mt-3 text-base leading-7 text-slate-600">
                Every collection service reads live from EcoRoute&apos;s active
                waste categories, covered pickup zones, and verified recycling
                facilities.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href="#service-areas"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-brand-tint/50"
              >
                <MapPin className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
                <span>Service Areas</span>
              </a>
              <a
                href="#recycling-centers"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>Recycling Centers</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <EcoSurfaceBackground>
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {error && (
          <div
            role="alert"
            className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row"
          >
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Active Waste Collection Services (Single Source of Truth: wasteCategories) */}
        <section aria-labelledby="active-services-heading">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2
                id="active-services-heading"
                className="text-2xl font-bold text-slate-900"
              >
                Active Waste Collection Services
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Doorstep collection rates per kilogram across active waste
                streams.
              </p>
            </div>
            <Link
              href="/waste-categories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-forest hover:text-brand-emerald hover:underline"
            >
              <span>View full category guidelines</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loadingBase ? (
            <div
              aria-label="Loading active waste collection services"
              className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-2/5 animate-pulse rounded bg-slate-200" />
                    <div className="h-5 w-16 animate-pulse rounded-full bg-emerald-100" />
                  </div>
                  <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-200" />
                  <div className="mt-1.5 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="mt-5 h-4 w-32 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-900">
                No active waste collection services available
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Active categories configured by EcoRoute will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {cat.name}
                      </h3>
                      <span className="rounded-full bg-brand-tint px-3 py-0.5 text-xs font-semibold text-brand-forest">
                        ${Number(cat.pricePerKg || 0).toFixed(2)}/kg
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {cat.description}
                    </p>
                  </div>
                  <Link
                    href="/register"
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-emerald hover:text-brand-forest hover:underline"
                  >
                    <span>Book {cat.name} pickup</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Service Areas */}
        <section
          id="service-areas"
          aria-labelledby="areas-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2
                id="areas-heading"
                className="text-2xl font-bold text-slate-900"
              >
                Active Service Areas
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Select a pickup zone to filter partnered recycling centers
                below.
              </p>
            </div>

            <div className="w-full md:w-64">
              <label
                htmlFor="area-filter-select"
                className="block text-xs font-semibold tracking-wide text-slate-600 uppercase"
              >
                Filter by Service Area
              </label>
              <select
                id="area-filter-select"
                value={selectedAreaId}
                onChange={(e) => handleSelectArea(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
              >
                <option value="">All Service Areas</option>
                {areas.map((area) => (
                  <option key={area._id} value={area._id}>
                    {area.name} ({area.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingBase ? (
            <div
              aria-label="Loading service areas"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 animate-pulse rounded-xl bg-emerald-100" />
                      <div className="space-y-1.5">
                        <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                      </div>
                    </div>
                    <div className="h-6 w-14 animate-pulse rounded-lg bg-slate-200" />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <div className="h-5 w-14 animate-pulse rounded-md bg-slate-200" />
                    <div className="h-5 w-14 animate-pulse rounded-md bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : areas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-900">
                No active service areas listed yet
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Supported pickup zones will appear here once enabled by an
                administrator.
              </p>
            </div>
          ) : (
            <>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Area quick filters"
              >
                <button
                  type="button"
                  onClick={() => handleSelectArea("")}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    selectedAreaId === ""
                      ? "bg-brand-emerald text-white shadow-2xs"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  All Areas ({areas.length})
                </button>
                {areas.map((area) => {
                  const active = selectedAreaId === area._id;
                  return (
                    <button
                      key={area._id}
                      type="button"
                      onClick={() => handleSelectArea(area._id)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-brand-emerald text-white shadow-2xs"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {area.name}
                      {Array.isArray(area.postalCodes) &&
                      area.postalCodes.length > 0
                        ? ` · ${area.postalCodes.join(", ")}`
                        : ""}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {areas.map((area) => {
                  const isSelected = selectedAreaId === area._id;
                  return (
                    <div
                      key={`card-${area._id}`}
                      className={`rounded-2xl border p-5 shadow-xs transition-all ${
                        isSelected
                          ? "border-brand-emerald bg-brand-tint/40 ring-1 ring-brand-emerald/30"
                          : "border-slate-200/90 bg-white hover:border-emerald-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand-forest">
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {area.name}
                            </h3>
                            <p className="text-xs text-slate-500">{area.city}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectArea(isSelected ? "" : area._id)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-forest hover:bg-brand-tint"
                        >
                          {isSelected ? "Show All" : "Filter"}
                        </button>
                      </div>
                      {Array.isArray(area.postalCodes) &&
                        area.postalCodes.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {area.postalCodes.map((code) => (
                              <span
                                key={code}
                                className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700"
                              >
                                {code}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Partnered Recycling Centers */}
        <section
          id="recycling-centers"
          aria-labelledby="centers-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="centers-heading"
                className="text-2xl font-bold text-slate-900"
              >
                Partnered Recycling Centers
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Certified facilities receiving, weighing, and sorting collected
                materials.
              </p>
            </div>
            {selectedAreaId && (
              <button
                type="button"
                onClick={() => handleSelectArea("")}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Clear Area Filter
              </button>
            )}
          </div>

          {loadingCenters ? (
            <div
              aria-label="Loading recycling centers"
              className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-11 w-11 animate-pulse rounded-xl bg-emerald-100" />
                    <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200" />
                  </div>
                  <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="mt-3 space-y-2">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                  </div>
                  <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                    <div className="h-6 w-16 animate-pulse rounded-lg bg-emerald-100" />
                    <div className="h-6 w-16 animate-pulse rounded-lg bg-emerald-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : centers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-900">
                No active recycling centers found for this area
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Select &ldquo;All Areas&rdquo; to inspect every partnered
                facility.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {centers.map((center) => (
                <article
                  key={center._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand-forest">
                        <Building2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      {center.areaId && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {center.areaId.name}, {center.areaId.city}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-slate-900">
                      {center.name}
                    </h3>

                    <dl className="mt-3 space-y-2.5 text-sm text-slate-600">
                      <div className="flex items-start gap-2.5">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-emerald"
                          aria-hidden="true"
                        />
                        <dd>{center.address}</dd>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Clock
                          className="h-4 w-4 shrink-0 text-brand-emerald"
                          aria-hidden="true"
                        />
                        <dd>
                          {center.operatingHours ||
                            "Sat-Thu, 9:00 AM - 6:00 PM"}
                        </dd>
                      </div>
                      {center.contactPhone && (
                        <div className="flex items-center gap-2.5">
                          <Phone
                            className="h-4 w-4 shrink-0 text-brand-emerald"
                            aria-hidden="true"
                          />
                          <dd>{center.contactPhone}</dd>
                        </div>
                      )}
                      {center.capacityKgPerDay > 0 && (
                        <div className="flex items-center gap-2.5">
                          <Recycle
                            className="h-4 w-4 shrink-0 text-brand-emerald"
                            aria-hidden="true"
                          />
                          <dd>
                            Daily capacity:{" "}
                            <span className="font-semibold text-slate-800">
                              {center.capacityKgPerDay.toLocaleString()} kg/day
                            </span>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {Array.isArray(center.acceptedCategories) &&
                    center.acceptedCategories.length > 0 && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                          Supported Categories
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {center.acceptedCategories.map((cat) => (
                            <span
                              key={cat._id || cat.name}
                              className="rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-medium text-brand-forest"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </article>
              ))}
            </div>
          )}
        </section>
        </div>
      </EcoSurfaceBackground>
    </div>
  );
}
