"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarPlus, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";

const TIME_SLOTS = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

const scheduleSchema = z.object({
  categoryId: z.string().min(1, "Please select a waste category"),
  areaId: z.string().min(1, "Please select a service area"),
  centerId: z.string().optional().default(""),
  estimatedWeightKg: z.coerce
    .number({ message: "Please enter a valid weight in kg" })
    .gt(0, "Estimated weight must be greater than 0 kg")
    .max(10000, "Estimated weight cannot exceed 10,000 kg"),
  pickupDate: z
    .string()
    .min(1, "Please choose a pickup date")
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Please choose a valid pickup date",
    }),
  timeSlot: z.string().min(1, "Please choose a pickup time slot"),
  address: z
    .string()
    .trim()
    .min(5, "Pickup address must be at least 5 characters")
    .max(300, "Address is too long"),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional(),
});

export default function SchedulePickupPage() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      categoryId: "",
      areaId: "",
      centerId: "",
      estimatedWeightKg: "5",
      pickupDate: "",
      timeSlot: TIME_SLOTS[0],
      address: "",
      notes: "",
    },
  });

  const [watchedCategoryId, watchedWeight, watchedAreaId] = useWatch({
    control,
    name: ["categoryId", "estimatedWeightKg", "areaId"],
  });

  const fetchOptions = async () => {
    const [catData, areaData, centerData] = await Promise.all([
      apiFetch("/api/categories", { auth: false }),
      apiFetch("/api/areas", { auth: false }),
      apiFetch("/api/recycling-centers", { auth: false }),
    ]);

    return {
      categories: Array.isArray(catData?.categories) ? catData.categories : [],
      areas: Array.isArray(areaData?.areas) ? areaData.areas : [],
      centers: Array.isArray(centerData?.recyclingCenters)
        ? centerData.recyclingCenters
        : [],
    };
  };

  const handleRetryOptions = async () => {
    try {
      setLoadingOptions(true);
      setOptionsError("");
      const opts = await fetchOptions();
      setCategories(opts.categories);
      setAreas(opts.areas);
      setCenters(opts.centers);
    } catch (err) {
      setOptionsError(
        err?.message || "Unable to load pickup categories and service areas."
      );
    } finally {
      setLoadingOptions(false);
    }
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch("/api/categories", { auth: false }),
      apiFetch("/api/areas", { auth: false }),
      apiFetch("/api/recycling-centers", { auth: false }),
    ])
      .then(([catData, areaData, centerData]) => {
        if (!active) return;
        setCategories(
          Array.isArray(catData?.categories) ? catData.categories : []
        );
        setAreas(Array.isArray(areaData?.areas) ? areaData.areas : []);
        setCenters(
          Array.isArray(centerData?.recyclingCenters)
            ? centerData.recyclingCenters
            : []
        );
        setOptionsError("");
      })
      .catch((err) => {
        if (active) {
          setOptionsError(
            err?.message || "Unable to load pickup categories and service areas."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadingOptions(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => c._id === watchedCategoryId) || null,
    [categories, watchedCategoryId]
  );

  const filteredCenters = useMemo(() => {
    if (!watchedAreaId) return centers;
    return centers.filter(
      (c) => (c.areaId?._id || c.areaId) === watchedAreaId
    );
  }, [centers, watchedAreaId]);

  const estimatedTotal = useMemo(() => {
    const rate = Number(selectedCategory?.pricePerKg || 0);
    const weight = Number(watchedWeight || 0);
    if (!Number.isFinite(rate) || !Number.isFinite(weight) || weight <= 0) {
      return 0;
    }
    return rate * weight;
  }, [selectedCategory, watchedWeight]);

  const onSubmit = async (values) => {
    try {
      await apiFetch("/api/pickups", {
        method: "POST",
        body: {
          categoryId: values.categoryId,
          areaId: values.areaId,
          centerId: values.centerId || null,
          estimatedWeightKg: Number(values.estimatedWeightKg),
          pickupDate: values.pickupDate,
          timeSlot: values.timeSlot,
          address: values.address,
          notes: values.notes || "",
        },
      });

      toast.success("Pickup request submitted! We will confirm it shortly.");
      router.push("/dashboard/pickups");
    } catch (err) {
      toast.error(err?.message || "Could not schedule pickup right now.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Schedule a Pickup
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose your waste category, service area, and preferred pickup window.
        </p>
      </div>

      {optionsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm font-medium text-red-800">{optionsError}</p>
          <button
            type="button"
            onClick={handleRetryOptions}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loadingOptions ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pickup-category"
                  className="block text-sm font-medium text-slate-800"
                >
                  Waste Category
                </label>
                <select
                  id="pickup-category"
                  required
                  aria-invalid={errors.categoryId ? "true" : "false"}
                  {...register("categoryId")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} (${Number(cat.pricePerKg || 0).toFixed(2)}/kg)
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors.categoryId.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickup-area"
                  className="block text-sm font-medium text-slate-800"
                >
                  Service Area
                </label>
                <select
                  id="pickup-area"
                  required
                  aria-invalid={errors.areaId ? "true" : "false"}
                  {...register("areaId")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                >
                  <option value="">Select service area...</option>
                  {areas.map((area) => (
                    <option key={area._id} value={area._id}>
                      {area.name} ({area.city})
                    </option>
                  ))}
                </select>
                {errors.areaId && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors.areaId.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pickup-weight"
                  className="block text-sm font-medium text-slate-800"
                >
                  Estimated Weight (kg)
                </label>
                <input
                  id="pickup-weight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  aria-invalid={errors.estimatedWeightKg ? "true" : "false"}
                  {...register("estimatedWeightKg")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
                {errors.estimatedWeightKg && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors.estimatedWeightKg.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickup-center"
                  className="block text-sm font-medium text-slate-800"
                >
                  Preferred Recycling Center (Optional)
                </label>
                <select
                  id="pickup-center"
                  {...register("centerId")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                >
                  <option value="">Auto-assign nearest facility</option>
                  {filteredCenters.map((center) => (
                    <option key={center._id} value={center._id}>
                      {center.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pickup-date"
                  className="block text-sm font-medium text-slate-800"
                >
                  Preferred Date
                </label>
                <input
                  id="pickup-date"
                  type="date"
                  required
                  aria-invalid={errors.pickupDate ? "true" : "false"}
                  {...register("pickupDate")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
                {errors.pickupDate && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors.pickupDate.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickup-slot"
                  className="block text-sm font-medium text-slate-800"
                >
                  Time Slot
                </label>
                <select
                  id="pickup-slot"
                  required
                  aria-invalid={errors.timeSlot ? "true" : "false"}
                  {...register("timeSlot")}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                {errors.timeSlot && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors.timeSlot.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="pickup-address"
                className="block text-sm font-medium text-slate-800"
              >
                Pickup Street Address
              </label>
              <input
                id="pickup-address"
                type="text"
                autoComplete="street-address"
                required
                aria-invalid={errors.address ? "true" : "false"}
                placeholder="House 12, Road 4, Block B..."
                {...register("address")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              {errors.address && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="pickup-notes"
                className="block text-sm font-medium text-slate-800"
              >
                Collection Notes (Optional)
              </label>
              <textarea
                id="pickup-notes"
                rows={3}
                placeholder="Gate code, floor instructions, or packaging details..."
                {...register("notes")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              {errors.notes && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.notes.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isSubmitting ? "Submitting Request..." : "Submit Pickup Request"}
              </span>
            </button>
          </form>

          {/* Live Estimated Cost Preview */}
          <aside className="h-fit rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Estimated Cost Preview
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Calculated from the active category rate. The official amount is
              computed and locked on the server upon submission.
            </p>

            <dl className="mt-5 space-y-3 border-t border-emerald-200 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Category</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedCategory?.name || "Not selected"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Rate per kg</dt>
                <dd className="font-medium text-slate-900">
                  ${Number(selectedCategory?.pricePerKg || 0).toFixed(2)} / kg
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Estimated Weight</dt>
                <dd className="font-medium text-slate-900">
                  {Number(watchedWeight || 0) > 0
                    ? `${Number(watchedWeight).toFixed(1)} kg`
                    : "0.0 kg"}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-emerald-200 pt-3">
                <dt className="font-bold text-slate-900">Estimated Total</dt>
                <dd className="text-xl font-bold text-emerald-700">
                  ${estimatedTotal.toFixed(2)}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}
