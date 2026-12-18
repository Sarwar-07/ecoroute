"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Recycle,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import { resolveCategoryImageUrl } from "@/lib/category-images";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters"),
  pricePerKg: z.coerce
    .number({ message: "Enter a valid per-kg price" })
    .min(0, "Price must be 0 or greater"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (val) => /^https?:\/\/.+/i.test(val) || /^\/[a-zA-Z0-9/._-]+$/.test(val),
      "A valid image URL or local image path is required"
    ),
  imagePublicId: z.string().trim().optional().default(""),
  acceptedExamplesText: z.string().trim().optional().default(""),
  guidelines: z.string().trim().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const dialogRef = useRef(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      description: "",
      pricePerKg: "1.50",
      imageUrl: "",
      imagePublicId: "",
      acceptedExamplesText: "",
      guidelines: "",
      isActive: true,
    },
  });

  const currentImageUrl = useWatch({ control, name: "imageUrl" });

  const reloadCategories = async () => {
    const data = await apiFetch("/api/categories?all=true");
    setCategories(Array.isArray(data?.categories) ? data.categories : []);
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/categories?all=true")
      .then((data) => {
        if (active) {
          setCategories(Array.isArray(data?.categories) ? data.categories : []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load categories.");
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

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(q) ||
        cat.description?.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const openCreateForm = () => {
    setEditingCategory(null);
    reset({
      name: "",
      description: "",
      pricePerKg: "1.50",
      imageUrl: "",
      imagePublicId: "",
      acceptedExamplesText: "",
      guidelines: "",
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEditForm = (category) => {
    setEditingCategory(category);
    reset({
      name: category.name || "",
      description: category.description || "",
      pricePerKg: String(category.pricePerKg ?? 0),
      imageUrl: category.imageUrl || "",
      imagePublicId: category.imagePublicId || "",
      acceptedExamplesText: Array.isArray(category.acceptedExamples)
        ? category.acceptedExamples.join(", ")
        : "",
      guidelines: category.guidelines || "",
      isActive: category.isActive !== false,
    });
    setFormOpen(true);
  };

  const handleImageFileUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Unsupported file type. Allowed: JPG, PNG, WebP.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image file must be 5MB or smaller.");
      return;
    }

    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", "ecoroute/categories");

      const res = await apiFetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });

      setValue("imageUrl", res.url, { shouldValidate: true, shouldDirty: true });
      setValue("imagePublicId", res.publicId || "", { shouldDirty: true });
      toast.success("Image uploaded to Cloudinary.");
    } catch (err) {
      toast.error(err?.message || "Image upload failed.");
    } finally {
      setUploadingImage(false);
    }
  };

  const onSubmit = async (values) => {
    const acceptedExamples = values.acceptedExamplesText
      ? values.acceptedExamplesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const payload = {
      name: values.name,
      description: values.description,
      pricePerKg: Number(values.pricePerKg),
      imageUrl: values.imageUrl,
      imagePublicId: values.imagePublicId || "",
      acceptedExamples,
      guidelines: values.guidelines || "",
      isActive: values.isActive !== false,
    };

    try {
      if (editingCategory) {
        await apiFetch(`/api/categories/${editingCategory._id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success("Category updated successfully.");
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          body: payload,
        });
        toast.success("Waste category created.");
      }

      await reloadCategories();
      setFormOpen(false);
      setEditingCategory(null);
    } catch (err) {
      toast.error(err?.message || "Could not save waste category.");
    }
  };

  const openDeactivateDialog = (cat) => {
    setDeactivateTarget(cat);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeDeactivateDialog = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setDeactivateTarget(null);
  };

  const confirmDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      setDeactivating(true);
      await apiFetch(`/api/categories/${deactivateTarget._id}`, {
        method: "DELETE",
      });
      await reloadCategories();
      toast.success("Waste category deactivated.");
      closeDeactivateDialog();
    } catch (err) {
      toast.error(err?.message || "Could not deactivate category.");
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (category) => {
    try {
      await apiFetch(`/api/categories/${category._id}`, {
        method: "PATCH",
        body: { isActive: true },
      });
      await reloadCategories();
      toast.success("Waste category reactivated.");
    } catch (err) {
      toast.error(err?.message || "Could not reactivate category.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Waste Categories
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Single source of truth for public services, pricing per kg, and
            pickup forms.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      {formOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingCategory
                ? `Edit Category: ${editingCategory.name}`
                : "New Waste Category"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close form"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="cat-name"
                className="block text-sm font-medium text-slate-800"
              >
                Category Name
              </label>
              <input
                id="cat-name"
                type="text"
                {...register("name")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {errors.name && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cat-price"
                className="block text-sm font-medium text-slate-800"
              >
                Price per kg ($)
              </label>
              <input
                id="cat-price"
                type="number"
                step="0.01"
                min="0"
                {...register("pricePerKg")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {errors.pricePerKg && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.pricePerKg.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cat-desc"
                className="block text-sm font-medium text-slate-800"
              >
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={2}
                {...register("description")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {errors.description && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cat-image-url"
                className="block text-sm font-medium text-slate-800"
              >
                Category Image (Upload via Cloudinary or paste URL)
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="cat-image-url"
                  type="text"
                  placeholder="https://res.cloudinary.com/... or /categories/plastic.png"
                  {...register("imageUrl")}
                  className="block flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingImage ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {uploadingImage ? "Uploading..." : "Upload Image"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageFileUpload}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
              </div>
              {errors.imageUrl && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.imageUrl.message}
                </p>
              )}
              {currentImageUrl && (
                <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-brand-tint/40 p-2.5">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <Image
                      src={currentImageUrl}
                      alt="Category preview"
                      fill
                      unoptimized
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-brand-forest">
                      Uploaded Image Preview
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {currentImageUrl}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="cat-examples"
                className="block text-sm font-medium text-slate-800"
              >
                Accepted Examples (comma-separated)
              </label>
              <input
                id="cat-examples"
                type="text"
                placeholder="PET bottles, HDPE jugs, Crates"
                {...register("acceptedExamplesText")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cat-guidelines"
                className="block text-sm font-medium text-slate-800"
              >
                Preparation Guidelines
              </label>
              <input
                id="cat-guidelines"
                type="text"
                placeholder="Rinse containers before pickup"
                {...register("guidelines")}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || uploadingImage}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {editingCategory ? "Update Category" : "Create Category"}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="relative max-w-sm">
        <label htmlFor="admin-category-search" className="sr-only">
          Search categories
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="admin-category-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter categories..."
          className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((cat) => {
            const resolvedImage = resolveCategoryImageUrl(cat);

            return (
              <article
                key={cat._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-700">
                      {resolvedImage ? (
                        <Image
                          src={resolvedImage}
                          alt={cat.name}
                          fill
                          unoptimized
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <Recycle className="h-6 w-6" aria-hidden="true" />
                      )}
                    </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      cat.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {cat.name}
                  </h2>
                  <span className="text-sm font-semibold text-emerald-700">
                    ${Number(cat.pricePerKg || 0).toFixed(2)}/kg
                  </span>
                </div>

                <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600">
                  {cat.description}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditForm(cat)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {cat.isActive ? (
                  <button
                    type="button"
                    onClick={() => openDeactivateDialog(cat)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Deactivate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleReactivate(cat)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reactivate</span>
                  </button>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="deactivate-cat-title"
        onClose={() => setDeactivateTarget(null)}
        className="m-auto w-[min(92vw,27rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {deactivateTarget && (
          <div className="space-y-4">
            <h1
              id="deactivate-cat-title"
              className="text-xl font-bold text-slate-900"
            >
              Deactivate {deactivateTarget.name}?
            </h1>
            <p className="text-sm leading-6 text-slate-600">
              Soft-deactivating hides this category from public catalogs and new
              pickup requests while preserving existing request history.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                autoFocus
                onClick={closeDeactivateDialog}
                disabled={deactivating}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeactivate}
                disabled={deactivating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deactivating && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Deactivate</span>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
