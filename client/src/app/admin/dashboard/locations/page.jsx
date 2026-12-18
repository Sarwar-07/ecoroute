"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";

const areaSchema = z.object({
  name: z.string().trim().min(2, "Area name is required"),
  city: z.string().trim().min(2, "City is required"),
  postalCodesText: z.string().trim().optional().default(""),
  description: z.string().trim().optional().default(""),
});

const centerSchema = z.object({
  name: z.string().trim().min(2, "Center name is required"),
  address: z.string().trim().min(5, "Address is required"),
  areaId: z.string().optional().default(""),
  contactPhone: z.string().trim().optional().default(""),
  operatingHours: z.string().trim().optional().default(""),
  capacityKgPerDay: z.coerce.number().min(0).optional().default(0),
});

export default function AdminLocationsPage() {
  const [activeTab, setActiveTab] = useState("areas");
  const [areas, setAreas] = useState([]);
  const [centers, setCenters] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Area form state
  const [areaFormOpen, setAreaFormOpen] = useState(false);
  const [editingArea, setEditingArea] = useState(null);

  // Center form state
  const [centerFormOpen, setCenterFormOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);

  // Deactivate dialog
  const [deactivateItem, setDeactivateItem] = useState(null); // { type: 'area' | 'center', item }
  const [deactivating, setDeactivating] = useState(false);
  const dialogRef = useRef(null);

  const areaForm = useForm({
    resolver: zodResolver(areaSchema),
    defaultValues: { name: "", city: "", postalCodesText: "", description: "" },
  });

  const centerForm = useForm({
    resolver: zodResolver(centerSchema),
    defaultValues: {
      name: "",
      address: "",
      areaId: "",
      contactPhone: "",
      operatingHours: "Sat-Thu, 9:00 AM - 6:00 PM",
      capacityKgPerDay: "2000",
    },
  });

  const reloadAll = async () => {
    const [areasRes, centersRes, catsRes] = await Promise.all([
      apiFetch("/api/areas?all=true"),
      apiFetch("/api/recycling-centers?all=true"),
      apiFetch("/api/categories?all=true"),
    ]);

    setAreas(Array.isArray(areasRes?.areas) ? areasRes.areas : []);
    setCenters(
      Array.isArray(centersRes?.recyclingCenters)
        ? centersRes.recyclingCenters
        : []
    );
    setCategories(
      Array.isArray(catsRes?.categories) ? catsRes.categories : []
    );
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch("/api/areas?all=true"),
      apiFetch("/api/recycling-centers?all=true"),
      apiFetch("/api/categories?all=true"),
    ])
      .then(([areasRes, centersRes, catsRes]) => {
        if (!active) return;
        setAreas(Array.isArray(areasRes?.areas) ? areasRes.areas : []);
        setCenters(
          Array.isArray(centersRes?.recyclingCenters)
            ? centersRes.recyclingCenters
            : []
        );
        setCategories(
          Array.isArray(catsRes?.categories) ? catsRes.categories : []
        );
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load locations data.");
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

  const openCreateArea = () => {
    setEditingArea(null);
    areaForm.reset({ name: "", city: "", postalCodesText: "", description: "" });
    setAreaFormOpen(true);
  };

  const openEditArea = (area) => {
    setEditingArea(area);
    areaForm.reset({
      name: area.name || "",
      city: area.city || "",
      postalCodesText: Array.isArray(area.postalCodes)
        ? area.postalCodes.join(", ")
        : "",
      description: area.description || "",
    });
    setAreaFormOpen(true);
  };

  const submitArea = async (values) => {
    const postalCodes = values.postalCodesText
      ? values.postalCodesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const payload = {
      name: values.name,
      city: values.city,
      postalCodes,
      description: values.description || "",
    };

    try {
      if (editingArea) {
        await apiFetch(`/api/areas/${editingArea._id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success("Service area updated.");
      } else {
        await apiFetch("/api/areas", { method: "POST", body: payload });
        toast.success("Service area created.");
      }
      await reloadAll();
      setAreaFormOpen(false);
      setEditingArea(null);
    } catch (err) {
      toast.error(err?.message || "Failed to save service area.");
    }
  };

  const openCreateCenter = () => {
    setEditingCenter(null);
    setSelectedCategories([]);
    centerForm.reset({
      name: "",
      address: "",
      areaId: "",
      contactPhone: "",
      operatingHours: "Sat-Thu, 9:00 AM - 6:00 PM",
      capacityKgPerDay: "2000",
    });
    setCenterFormOpen(true);
  };

  const openEditCenter = (center) => {
    setEditingCenter(center);
    setSelectedCategories(
      Array.isArray(center.acceptedCategories)
        ? center.acceptedCategories.map((c) => c._id || c)
        : []
    );
    centerForm.reset({
      name: center.name || "",
      address: center.address || "",
      areaId: center.areaId?._id || center.areaId || "",
      contactPhone: center.contactPhone || "",
      operatingHours: center.operatingHours || "Sat-Thu, 9:00 AM - 6:00 PM",
      capacityKgPerDay: String(center.capacityKgPerDay ?? 0),
    });
    setCenterFormOpen(true);
  };

  const toggleCategorySelection = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId]
    );
  };

  const submitCenter = async (values) => {
    const payload = {
      name: values.name,
      address: values.address,
      areaId: values.areaId || null,
      contactPhone: values.contactPhone || "",
      operatingHours: values.operatingHours || "Sat-Thu, 9:00 AM - 6:00 PM",
      capacityKgPerDay: Number(values.capacityKgPerDay || 0),
      acceptedCategories: selectedCategories,
    };

    try {
      if (editingCenter) {
        await apiFetch(`/api/recycling-centers/${editingCenter._id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success("Recycling center updated.");
      } else {
        await apiFetch("/api/recycling-centers", {
          method: "POST",
          body: payload,
        });
        toast.success("Recycling center created.");
      }
      await reloadAll();
      setCenterFormOpen(false);
      setEditingCenter(null);
    } catch (err) {
      toast.error(err?.message || "Failed to save recycling center.");
    }
  };

  const openDeactivateDialog = (type, item) => {
    setDeactivateItem({ type, item });
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  };

  const closeDeactivateDialog = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setDeactivateItem(null);
  };

  const confirmDeactivate = async () => {
    if (!deactivateItem) return;
    const { type, item } = deactivateItem;
    const endpoint =
      type === "area"
        ? `/api/areas/${item._id}`
        : `/api/recycling-centers/${item._id}`;

    try {
      setDeactivating(true);
      await apiFetch(endpoint, { method: "DELETE" });
      await reloadAll();
      toast.success(
        type === "area"
          ? "Service area deactivated."
          : "Recycling center deactivated."
      );
      closeDeactivateDialog();
    } catch (err) {
      toast.error(err?.message || "Could not deactivate item.");
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (type, item) => {
    const endpoint =
      type === "area"
        ? `/api/areas/${item._id}`
        : `/api/recycling-centers/${item._id}`;
    try {
      await apiFetch(endpoint, { method: "PATCH", body: { isActive: true } });
      await reloadAll();
      toast.success("Reactivated successfully.");
    } catch (err) {
      toast.error(err?.message || "Could not reactivate item.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Service Areas &amp; Recycling Centers
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure covered pickup zones and partnered recycling facilities.
          </p>
        </div>

        <button
          type="button"
          onClick={activeTab === "areas" ? openCreateArea : openCreateCenter}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>
            {activeTab === "areas" ? "Add Service Area" : "Add Recycling Center"}
          </span>
        </button>
      </div>

      {/* Switch Tabs */}
      <div role="tablist" aria-label="Locations sections" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "areas"}
          onClick={() => setActiveTab("areas")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
            activeTab === "areas"
              ? "bg-emerald-600 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Service Areas ({areas.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "centers"}
          onClick={() => setActiveTab("centers")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
            activeTab === "centers"
              ? "bg-emerald-600 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Recycling Centers ({centers.length})</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {/* Area Form */}
      {activeTab === "areas" && areaFormOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingArea ? `Edit Area: ${editingArea.name}` : "New Service Area"}
            </h2>
            <button
              type="button"
              onClick={() => setAreaFormOpen(false)}
              aria-label="Close area form"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <form
            onSubmit={areaForm.handleSubmit(submitArea)}
            noValidate
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="area-name"
                className="block text-sm font-medium text-slate-800"
              >
                Area Name
              </label>
              <input
                id="area-name"
                type="text"
                {...areaForm.register("name")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
              {areaForm.formState.errors.name && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {areaForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="area-city"
                className="block text-sm font-medium text-slate-800"
              >
                City
              </label>
              <input
                id="area-city"
                type="text"
                {...areaForm.register("city")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
              {areaForm.formState.errors.city && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {areaForm.formState.errors.city.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="area-postal"
                className="block text-sm font-medium text-slate-800"
              >
                Postal Codes (comma-separated)
              </label>
              <input
                id="area-postal"
                type="text"
                placeholder="1205, 1209"
                {...areaForm.register("postalCodesText")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="area-desc"
                className="block text-sm font-medium text-slate-800"
              >
                Description
              </label>
              <input
                id="area-desc"
                type="text"
                {...areaForm.register("description")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setAreaFormOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={areaForm.formState.isSubmitting}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {editingArea ? "Update Area" : "Create Area"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Center Form */}
      {activeTab === "centers" && centerFormOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingCenter
                ? `Edit Center: ${editingCenter.name}`
                : "New Recycling Center"}
            </h2>
            <button
              type="button"
              onClick={() => setCenterFormOpen(false)}
              aria-label="Close center form"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <form
            onSubmit={centerForm.handleSubmit(submitCenter)}
            noValidate
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="center-name"
                className="block text-sm font-medium text-slate-800"
              >
                Center Name
              </label>
              <input
                id="center-name"
                type="text"
                {...centerForm.register("name")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
              {centerForm.formState.errors.name && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {centerForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="center-area"
                className="block text-sm font-medium text-slate-800"
              >
                Service Area
              </label>
              <select
                id="center-area"
                {...centerForm.register("areaId")}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
              >
                <option value="">Unassigned</option>
                {areas
                  .filter((a) => a.isActive)
                  .map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.city})
                    </option>
                  ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="center-address"
                className="block text-sm font-medium text-slate-800"
              >
                Address
              </label>
              <input
                id="center-address"
                type="text"
                {...centerForm.register("address")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
              {centerForm.formState.errors.address && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {centerForm.formState.errors.address.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="center-phone"
                className="block text-sm font-medium text-slate-800"
              >
                Contact Phone
              </label>
              <input
                id="center-phone"
                type="text"
                {...centerForm.register("contactPhone")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="center-hours"
                className="block text-sm font-medium text-slate-800"
              >
                Operating Hours
              </label>
              <input
                id="center-hours"
                type="text"
                {...centerForm.register("operatingHours")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="center-cap"
                className="block text-sm font-medium text-slate-800"
              >
                Daily Capacity (kg/day)
              </label>
              <input
                id="center-cap"
                type="number"
                min="0"
                {...centerForm.register("capacityKgPerDay")}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <span className="block text-sm font-medium text-slate-800">
                Supported Waste Categories
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const checked = selectedCategories.includes(cat._id);
                  return (
                    <label
                      key={cat._id}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        checked
                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategorySelection(cat._id)}
                        className="accent-emerald-600"
                      />
                      <span>{cat.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setCenterFormOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={centerForm.formState.isSubmitting}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {editingCenter ? "Update Center" : "Create Center"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : activeTab === "areas" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {areas.map((area) => (
            <article
              key={area._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {area.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      {area.city}
                      {Array.isArray(area.postalCodes) &&
                      area.postalCodes.length > 0
                        ? ` · Postal: ${area.postalCodes.join(", ")}`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      area.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {area.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                {area.description && (
                  <p className="mt-2 text-xs leading-5 text-slate-600">
                    {area.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditArea(area)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {area.isActive ? (
                  <button
                    type="button"
                    onClick={() => openDeactivateDialog("area", area)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Deactivate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleReactivate("area", area)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reactivate</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {centers.map((center) => (
            <article
              key={center._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {center.name}
                    </h2>
                    <p className="text-xs text-slate-500">{center.address}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      center.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {center.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  Area: {center.areaId?.name || "Unassigned"} ·{" "}
                  {center.operatingHours || "Sat-Thu, 9:00 AM - 6:00 PM"}
                </p>
                {Array.isArray(center.acceptedCategories) &&
                  center.acceptedCategories.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {center.acceptedCategories.map((cat) => (
                        <span
                          key={cat._id || cat.name}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                        >
                          {cat.name}
                        </span>
                      ))}
                    </div>
                  )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditCenter(center)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {center.isActive ? (
                  <button
                    type="button"
                    onClick={() => openDeactivateDialog("center", center)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Deactivate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleReactivate("center", center)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reactivate</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="deactivate-loc-title"
        onClose={() => setDeactivateItem(null)}
        className="m-auto w-[min(92vw,27rem)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        {deactivateItem && (
          <div className="space-y-4">
            <h1
              id="deactivate-loc-title"
              className="text-xl font-bold text-slate-900"
            >
              Deactivate {deactivateItem.item.name}?
            </h1>
            <p className="text-sm leading-6 text-slate-600">
              This will mark it inactive while preserving all historical pickup
              records.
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
