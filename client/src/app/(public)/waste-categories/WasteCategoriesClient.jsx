"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Recycle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import apiFetch from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import {
  getDefaultCategoryImage,
  resolveCategoryImageUrl,
} from "@/lib/category-images";
import { getDashboardPathByRole } from "@/lib/role-redirect";

function CategoryImage({ src, fallbackSrc, alt }) {
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const activeSrc =
    !primaryFailed && src
      ? src
      : !fallbackFailed && fallbackSrc && fallbackSrc !== src
        ? fallbackSrc
        : "";

  if (!activeSrc) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100 text-brand-forest">
        <Recycle className="h-12 w-12" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={activeSrc}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      className="object-cover transition-transform duration-300 group-hover:scale-105"
      onError={() => {
        if (!primaryFailed && src) {
          setPrimaryFailed(true);
        } else {
          setFallbackFailed(true);
        }
      }}
    />
  );
}

export default function WasteCategoriesClient() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const dialogRef = useRef(null);

  const fetchCategories = useCallback(async () => {
    const data = await apiFetch("/api/categories", { auth: false });
    return Array.isArray(data?.categories) ? data.categories : [];
  }, []);

  const handleRetry = async () => {
    try {
      setLoading(true);
      setError("");
      const list = await fetchCategories();
      setCategories(list);
    } catch (err) {
      setError(err?.message || "Unable to load waste categories right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetchCategories()
      .then((list) => {
        if (active) {
          setCategories(list);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to load waste categories right now.");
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
  }, [fetchCategories]);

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

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;

    return categories.filter((cat) => {
      const inName = cat.name?.toLowerCase().includes(q);
      const inDesc = cat.description?.toLowerCase().includes(q);
      const inExamples = Array.isArray(cat.acceptedExamples)
        ? cat.acceptedExamples.some((ex) => ex.toLowerCase().includes(q))
        : false;
      return inName || inDesc || inExamples;
    });
  }, [categories, searchQuery]);

  const openCategoryModal = (category) => {
    setSelectedCategory(category);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeCategoryModal = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setSelectedCategory(null);
  };

  const user = session?.user;
  const ctaHref = user
    ? user.role === "customer"
      ? "/dashboard/schedule"
      : getDashboardPathByRole(user.role)
    : "/register";
  const ctaLabel = user
    ? user.role === "customer"
      ? "Request Pickup"
      : "Go to Dashboard"
    : "Schedule Pickup";

  return (
    <div className="w-full overflow-x-clip bg-[#f4fbf7]">
      {/* Page Hero Band */}
      <section className="border-b border-emerald-900/5 bg-gradient-to-b from-white via-white to-[#f4fbf7]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold tracking-wide text-brand-forest uppercase shadow-2xs">
                <Recycle className="h-3.5 w-3.5 text-brand-emerald" aria-hidden="true" />
                Live Waste Catalog
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Supported Waste Categories
              </h1>
              <p className="mt-3 text-base leading-7 text-slate-600">
                Transparent per-kilogram pricing managed directly by EcoRoute.
                Rates are snapshotted at request creation and applied to
                verified collected weights.
              </p>
            </div>

            <div className="w-full md:w-80">
              <label htmlFor="category-search" className="sr-only">
                Search waste categories
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="category-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by category or item..."
                  className="block w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative w-full overflow-hidden bg-[linear-gradient(180deg,#f4fbf7_0%,#ebf6f0_52%,#f7fbf9_100%)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-emerald-200/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/5 h-80 w-80 rounded-full bg-teal-100/40 blur-3xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 720"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.055]"
        >
          <path
            d="M-80 140 C 260 240, 560 40, 940 160 C 1200 240, 1340 110, 1520 150"
            fill="none"
            stroke="#059669"
            strokeWidth="1.5"
          />
          <path
            d="M-60 360 C 300 250, 620 470, 980 340 C 1220 250, 1360 390, 1520 330"
            fill="none"
            stroke="#059669"
            strokeWidth="1.5"
          />
          <path
            d="M-80 580 C 240 480, 580 680, 960 550 C 1220 460, 1360 600, 1520 540"
            fill="none"
            stroke="#059669"
            strokeWidth="1.25"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Loading waste categories"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
              >
                <div className="h-44 w-full animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-200" />
                <div className="mt-1.5 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="mt-5 flex gap-2">
                  <div className="h-9 flex-1 animate-pulse rounded-xl bg-slate-200" />
                  <div className="h-9 flex-1 animate-pulse rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
          >
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
            <p className="text-base font-semibold text-slate-900">
              No matching waste categories found
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {searchQuery
                ? "Try clearing your search filter to view all active categories."
                : "Active waste categories will appear here once configured by an administrator."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((category) => {
              const resolvedImage = resolveCategoryImageUrl(category);
              const defaultImage = getDefaultCategoryImage(category);

              return (
                <article
                  key={category._id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                    <CategoryImage
                      key={resolvedImage || category._id}
                      src={resolvedImage}
                      fallbackSrc={defaultImage}
                      alt={category.name}
                    />
                    <span className="absolute top-3.5 right-3.5 rounded-full bg-brand-forest/95 px-3 py-1 text-xs font-semibold text-white shadow-xs backdrop-blur">
                      ${Number(category.pricePerKg || 0).toFixed(2)} / kg
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-xl font-bold text-slate-900">
                      {category.name}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {category.description}
                    </p>

                    {Array.isArray(category.acceptedExamples) &&
                      category.acceptedExamples.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            Accepted Examples
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {category.acceptedExamples
                              .slice(0, 4)
                              .map((example) => (
                                <span
                                  key={example}
                                  className="rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-medium text-brand-forest"
                                >
                                  {example}
                                </span>
                              ))}
                          </div>
                        </div>
                      )}

                    <div className="mt-auto flex items-center gap-2.5 pt-6">
                      <button
                        type="button"
                        onClick={() => openCategoryModal(category)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-emerald"
                      >
                        <Info className="h-4 w-4" aria-hidden="true" />
                        <span>Guidelines</span>
                      </button>
                      <Link
                        href={ctaHref}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-emerald px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest focus-visible:outline-2 focus-visible:outline-brand-emerald"
                      >
                        <span>{ctaLabel}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </div>
      </section>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="category-modal-title"
        onClose={() => setSelectedCategory(null)}
        className="m-auto w-[min(92vw,34rem)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
      >
        {selectedCategory && (
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex rounded-full bg-brand-tint px-3 py-0.5 text-xs font-semibold text-brand-forest">
                  ${Number(selectedCategory.pricePerKg || 0).toFixed(2)} / kg
                </span>
                <h1
                  id="category-modal-title"
                  className="mt-2 text-2xl font-bold text-slate-900"
                >
                  {selectedCategory.name}
                </h1>
              </div>
              <button
                type="button"
                onClick={closeCategoryModal}
                aria-label="Close category details"
                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-emerald"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              {selectedCategory.description}
            </p>

            {Array.isArray(selectedCategory.acceptedExamples) &&
              selectedCategory.acceptedExamples.length > 0 && (
                <div className="mt-5">
                  <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    Accepted Materials
                  </h2>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {selectedCategory.acceptedExamples.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-brand-emerald"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {selectedCategory.guidelines && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-brand-tint/70 p-4">
                <h2 className="text-xs font-semibold tracking-wider text-brand-forest uppercase">
                  Preparation Guidelines
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-emerald-950">
                  {selectedCategory.guidelines}
                </p>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeCategoryModal}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <Link
                href={ctaHref}
                onClick={closeCategoryModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-emerald px-4 py-2 text-sm font-semibold text-white hover:bg-brand-forest"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
