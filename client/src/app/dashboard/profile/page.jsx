"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { getRoleLabel } from "@/lib/role-redirect";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters"),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,24}$/.test(val),
      "Please enter a valid phone number"
    ),
});

export default function CustomerProfilePage() {
  const { data: session, refetch } = useSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      phone: "",
    },
  });

  const handleRetry = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/api/users/me");
      const loaded = data?.user || null;
      setProfile(loaded);
      if (loaded) {
        reset({
          name: loaded.name || "",
          phone: loaded.phone || "",
        });
      }
    } catch (err) {
      setError(err?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/users/me")
      .then((data) => {
        if (!active) return;
        const loaded = data?.user || null;
        setProfile(loaded);
        if (loaded) {
          reset({
            name: loaded.name || "",
            phone: loaded.phone || "",
          });
        }
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load profile.");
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
  }, [reset]);

  const onSubmit = async (values) => {
    try {
      const data = await apiFetch("/api/users/me", {
        method: "PATCH",
        body: {
          name: values.name,
          phone: values.phone,
        },
      });

      const updated = data?.user;
      if (updated) {
        setProfile(updated);
        reset({
          name: updated.name || "",
          phone: updated.phone || "",
        });
      }

      if (typeof refetch === "function") {
        await refetch();
      }
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err?.message || "Could not update your profile.");
    }
  };

  const displayEmail = profile?.email || session?.user?.email || "";
  const displayRole = profile?.role || session?.user?.role || "customer";

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your display name and contact phone number for pickup
          coordination.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={displayEmail}
                readOnly
                disabled
                className="mt-1.5 block w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="block text-sm font-medium text-slate-700"
              >
                Account Role
              </label>
              <input
                id="profile-role"
                type="text"
                value={getRoleLabel(displayRole)}
                readOnly
                disabled
                className="mt-1.5 block w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-slate-800"
            >
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              required
              aria-invalid={errors.name ? "true" : "false"}
              {...register("name")}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="block text-sm font-medium text-slate-800"
            >
              Phone number
            </label>
            <input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="+880 1700 000000"
              aria-invalid={errors.phone ? "true" : "false"}
              {...register("phone")}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            {errors.phone && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {errors.phone.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
