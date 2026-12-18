"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Recycle, RefreshCw } from "lucide-react";
import apiFetch from "@/lib/api";
import {
  getDefaultCategoryImage,
  resolveCategoryImageUrl,
} from "@/lib/category-images";

function HomeCategoryImage({ src, fallbackSrc, alt }) {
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
        <Recycle className="h-10 w-10" aria-hidden="true" />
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

export default function DynamicWasteCategoriesSection() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      setError(err?.message || "Unable to load waste categories.");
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
          setError(err?.message || "Unable to load waste categories.");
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

  return (
    <section
      aria-labelledby="home-categories-heading"
      className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-brand-emerald uppercase">
            Live Catalog
          </p>
          <h2
            id="home-categories-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
          >
            Active waste categories we collect
          </h2>
          <p className="mt-2 text-base leading-7 text-slate-600">
            Fetched live from our database with transparent per-kilogram rates
            snapshotted when you submit a pickup request.
          </p>
        </div>

        <Link
          href="/waste-categories"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-forest hover:text-brand-emerald hover:underline"
        >
          <span>View all categories</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div
          aria-label="Loading active waste categories"
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm"
            >
              <div className="h-44 w-full animate-pulse rounded-xl bg-slate-200" />
              <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-slate-200" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-200" />
              <div className="mt-4 h-4 w-24 animate-pulse rounded bg-emerald-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-center sm:flex-row sm:text-left"
        >
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-emerald-950/10 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">
            No active waste categories available yet
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Categories published by an EcoRoute administrator will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const resolvedImage = resolveCategoryImageUrl(category);
            const fallbackImage = getDefaultCategoryImage(category);

            return (
              <article
                key={category._id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-emerald-950/5 transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <HomeCategoryImage
                    key={resolvedImage || category._id}
                    src={resolvedImage}
                    fallbackSrc={fallbackImage}
                    alt={category.name}
                  />
                  <span className="absolute top-3.5 right-3.5 rounded-full bg-brand-forest/95 px-3 py-1 text-xs font-semibold text-white shadow-xs backdrop-blur">
                    ${Number(category.pricePerKg || 0).toFixed(2)} / kg
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    {category.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-slate-600">
                    {category.description}
                  </p>
                  <div className="mt-auto pt-5">
                    <Link
                      href="/waste-categories"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-emerald transition-colors hover:text-brand-forest"
                    >
                      <span>Learn More</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
