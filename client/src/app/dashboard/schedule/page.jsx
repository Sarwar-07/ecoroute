"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarPlus, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";

const TIME_SLOTS = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

const itemSchema = z.object({
  categoryId: z.string().min(1, "Select a waste category"),
  estimatedWeight: z.coerce
    .number({ message: "Enter a valid weight" })
    .gt(0, "Weight must be > 0 kg")
    .max(10000, "Weight cannot exceed 10,000 kg"),
});

const scheduleSchema = z.object({
  items: z.array(itemSchema).min(1, "Add at least one waste item"),
  areaId: z.string().min(1, "Please select a service area"),
  centerId: z.string().optional().default(""),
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
      items: [{ categoryId: "", estimatedWeight: "5" }],
      areaId: "",
      centerId: "",
      pickupDate: "",
      timeSlot: TIME_SLOTS[0],
      address: "",
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const [watchedItems, watchedAreaId] = useWatch({
    control,
    name: ["items", "areaId"],
  });

  const handleRetryOptions = async () => {
    try {
      setLoadingOptions(true);
      setOptionsError("");
      const [catData, areaData, centerData] = await Promise.all([
        apiFetch("/api/categories", { auth: false }),
        apiFetch("/api/areas", { auth: false }),
        apiFetch("/api/recycling-centers", { auth: false }),
      ]);
      setCategories(
        Array.isArray(catData?.categories) ? catData.categories : []
      );
      setAreas(Array.isArray(areaData?.areas) ? areaData.areas : []);
      setCenters(
        Array.isArray(centerData?.recyclingCenters)
          ? centerData.recyclingCenters
          : []
      );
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

  const categoriesById = useMemo(
    () => new Map(categories.map((c) => [c._id, c])),
    [categories]
  );

  const filteredCenters = useMemo(() => {
    if (!watchedAreaId) return centers;
    return centers.filter(
      (c) => (c.areaId?._id || c.areaId) === watchedAreaId
    );
  }, [centers, watchedAreaId]);

  const previewSummary = useMemo(() => {
    const safeItems = Array.isArray(watchedItems) ? watchedItems : [];

    const lines = safeItems.map((entry, idx) => {
      const cat = categoriesById.get(entry?.categoryId);
      const rate = Number(cat?.pricePerKg || 0);
      const weight = Number(entry?.estimatedWeight || 0);
      const validWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
      const lineTotal = rate * validWeight;
      return {
        key: idx,
        name: cat?.name || `Item #${idx + 1}`,
        weight: validWeight,
        rate,
        lineTotal,
      };
    });

    const totalWeight = lines.reduce((sum, l) => sum + l.weight, 0);
    const totalAmount = lines.reduce((sum, l) => sum + l.lineTotal, 0);

    return { lines, totalWeight, totalAmount };
  }, [watchedItems, categoriesById]);

  const onSubmit = async (values) => {
    try {
      const data = await apiFetch("/api/pickups", {
        method: "POST",
        body: {
          items: values.items.map((item) => ({
            categoryId: item.categoryId,
            estimatedWeight: Number(item.estimatedWeight),
          })),
          areaId: values.areaId,
          centerId: values.centerId || null,
          pickupDate: values.pickupDate,
          timeSlot: values.timeSlot,
          address: values.address,
          notes: values.notes || "",
        },
      });

      const createdId = data?.pickup?._id;
      toast.success(
        `Pickup request ${data?.pickup?.requestNumber || ""} submitted!`
      );
      router.push(
        createdId ? `/dashboard/requests/${createdId}` : "/dashboard/pickups"
      );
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
          Add one or more waste categories, choose your service area, and submit
          your preferred pickup window.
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
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          >
            {/* Multi-Item Waste List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
                  Waste Items
                </h2>
                <button
                  type="button"
                  onClick={() => append({ categoryId: "", estimatedWeight: "3" })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Waste Item</span>
                </button>
              </div>

              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-7">
                      <label
                        htmlFor={`item-cat-${index}`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Waste Category
                      </label>
                      <select
                        id={`item-cat-${index}`}
                        {...register(`items.${index}.categoryId`)}
                        className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="">Select category...</option>
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name} (${Number(cat.pricePerKg || 0).toFixed(2)}
                            /kg)
                          </option>
                        ))}
                      </select>
                      {errors.items?.[index]?.categoryId && (
                        <p role="alert" className="mt-1 text-xs text-red-600">
                          {errors.items[index].categoryId.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`item-weight-${index}`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Est. Weight (kg)
                      </label>
                      <input
                        id={`item-weight-${index}`}
                        type="number"
                        step="0.1"
                        min="0.1"
                        {...register(`items.${index}.estimatedWeight`)}
                        className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                      {errors.items?.[index]?.estimatedWeight && (
                        <p role="alert" className="mt-1 text-xs text-red-600">
                          {errors.items[index].estimatedWeight.message}
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                        aria-label={`Remove waste item ${index + 1}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  Preferred Time Slot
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
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Category rates are snapshotted when submitted. Your final billable
              fee is computed on the server from actual collected weights.
            </p>

            <div className="mt-5 space-y-2.5 border-t border-emerald-200 pt-4 text-sm">
              {previewSummary.lines.map((line) => (
                <div
                  key={line.key}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-slate-700">
                    {line.name} ({line.weight.toFixed(1)} kg × $
                    {line.rate.toFixed(2)})
                  </span>
                  <span className="font-semibold text-slate-900">
                    ${line.lineTotal.toFixed(2)}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-emerald-200 pt-3 text-xs">
                <span className="text-slate-600">Total Est. Weight</span>
                <span className="font-semibold text-slate-900">
                  {previewSummary.totalWeight.toFixed(1)} kg
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-900">Estimated Total</span>
                <span className="text-xl font-bold text-emerald-700">
                  ${previewSummary.totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
