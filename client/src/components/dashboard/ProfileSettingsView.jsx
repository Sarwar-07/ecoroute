"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Loader2, RefreshCw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { getRoleLabel } from "@/lib/role-redirect";
import UserAvatar from "@/components/shared/UserAvatar";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

export default function ProfileSettingsView() {
  const { data: session, refetch } = useSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");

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

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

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

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setAvatarError("");

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      const msg = "Please select a JPG, PNG, or WebP image.";
      setAvatarError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      const msg = "Profile photo must be 5MB or smaller.";
      setAvatarError(msg);
      toast.error(msg);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", "ecoroute/avatars");

      const uploadRes = await apiFetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes?.url) {
        throw new Error("Image upload did not return a URL.");
      }

      const saveRes = await apiFetch("/api/users/me", {
        method: "PATCH",
        body: { image: uploadRes.url },
      });

      const updated = saveRes?.user;
      setProfile((prev) =>
        updated || (prev ? { ...prev, image: uploadRes.url } : prev)
      );
      setPreviewUrl("");

      if (typeof refetch === "function") {
        await refetch();
      }
      toast.success("Profile photo updated.");
    } catch (err) {
      const msg = err?.message || "Could not upload profile photo.";
      setAvatarError(msg);
      setPreviewUrl("");
      toast.error(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setAvatarError("");
      setUploadingAvatar(true);
      const saveRes = await apiFetch("/api/users/me", {
        method: "PATCH",
        body: { image: "" },
      });

      const updated = saveRes?.user;
      setProfile((prev) => (updated || (prev ? { ...prev, image: "" } : prev)));
      setPreviewUrl("");

      if (typeof refetch === "function") {
        await refetch();
      }
      toast.success("Profile photo removed.");
    } catch (err) {
      const msg = err?.message || "Could not remove profile photo.";
      setAvatarError(msg);
      toast.error(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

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
  const currentImage = profile?.image ?? session?.user?.image ?? "";
  const avatarUser = {
    name: profile?.name || session?.user?.name,
    email: displayEmail,
    image: currentImage,
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your profile photo, display name, and contact details.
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
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200/90 bg-white p-6" />
      ) : (
        <div className="space-y-6">
          {/* Profile Photo Upload Card */}
          <section
            aria-label="Profile picture"
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  {previewUrl ? (
                    <span className="relative inline-flex h-20 w-20 overflow-hidden rounded-full bg-slate-100 ring-2 ring-brand-emerald/40">
                      <Image
                        src={previewUrl}
                        alt="New profile photo preview"
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-cover"
                      />
                    </span>
                  ) : (
                    <UserAvatar
                      user={avatarUser}
                      sizeClass="h-20 w-20"
                      textClass="text-xl"
                      alt={`${avatarUser.name || "User"} profile photo`}
                    />
                  )}
                  {uploadingAvatar && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/50 text-white"
                    >
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Profile Photo
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    JPG, PNG, or WebP up to 5MB. Shown in your navigation menu.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-emerald px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest">
                  {uploadingAvatar ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {uploadingAvatar
                      ? "Uploading..."
                      : currentImage
                        ? "Change Photo"
                        : "Upload Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    disabled={uploadingAvatar}
                    className="sr-only"
                  />
                </label>

                {currentImage && !uploadingAvatar && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {avatarError && (
              <p
                role="alert"
                className="mt-3 text-xs font-medium text-red-600"
              >
                {avatarError}
              </p>
            )}
          </section>

          {/* Profile Details Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
              />
              {errors.name && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
              />
              {errors.phone && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.phone.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || uploadingAvatar}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-emerald px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-forest disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
