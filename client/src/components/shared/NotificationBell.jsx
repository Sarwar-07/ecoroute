"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";

function formatRelativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getNotificationHref(notification, role) {
  if (!notification?.relatedRequestId) return null;
  if (role === "admin") return "/admin/dashboard/pickups";
  if (role === "operator") return "/operator/dashboard";
  return `/dashboard/requests/${notification.relatedRequestId}`;
}

export default function NotificationBell({ user }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef(null);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!user) return;
    try {
      if (!silent) setLoading(true);
      setError("");
      const data = await apiFetch("/api/notifications?limit=25");
      setNotifications(
        Array.isArray(data?.notifications) ? data.notifications : []
      );
      setUnreadCount(Number(data?.unreadCount || 0));
    } catch (err) {
      if (!silent) {
        setError(err?.message || "Unable to load notifications.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;

    let active = true;

    const fetchSilent = () => {
      apiFetch("/api/notifications?limit=25")
        .then((data) => {
          if (!active) return;
          setNotifications(
            Array.isArray(data?.notifications) ? data.notifications : []
          );
          setUnreadCount(Number(data?.unreadCount || 0));
        })
        .catch(() => {
          // Silent background refresh; explicit open displays errors
        });
    };

    fetchSilent();

    const handleFocus = () => {
      fetchSilent();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [user]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  if (!user) return null;

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      loadNotifications();
    }
  };

  const handleMarkRead = async (notificationId) => {
    try {
      setBusyId(notificationId);
      await apiFetch(`/api/notifications/${notificationId}/read`, {
        method: "PATCH",
      });
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notificationId ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      toast.error(err?.message || "Failed to mark notification as read.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    try {
      setMarkingAll(true);
      await apiFetch("/api/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err?.message || "Could not mark all notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-emerald-200 hover:bg-brand-tint/60 hover:text-brand-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
      >
        <Bell
          className={`h-4 w-4${unreadCount > 0 ? " eco-bell-ring" : ""}`}
          aria-hidden="true"
        />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-brand-emerald px-1 py-0.5 text-[10px] leading-none font-bold text-white shadow-xs ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="In-app notifications"
          className="absolute right-0 z-50 mt-2 flex max-h-[28rem] w-[min(92vw,23rem)] flex-col overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-xl shadow-emerald-950/15"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-emerald-50/40 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">Notifications</p>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                  : "All caught up"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-brand-forest hover:bg-brand-tint disabled:opacity-60"
                >
                  {markingAll ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCheck className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>Mark all</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => loadNotifications()}
                disabled={loading}
                aria-label="Refresh notifications"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading && notifications.length === 0 ? (
              <div className="space-y-2.5 p-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="p-5 text-center">
                <p className="text-xs font-medium text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => loadNotifications()}
                  className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell
                  className="mx-auto h-8 w-8 text-slate-300"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  No notifications yet
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Updates on your requests, payments, and sorting will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const href = getNotificationHref(item, user.role);
                const isBusy = busyId === item._id;

                return (
                  <div
                    key={item._id}
                    className={`px-4 py-3 transition-colors ${
                      item.isRead ? "bg-white hover:bg-slate-50/80" : "bg-emerald-50/45 hover:bg-emerald-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2">
                        {!item.isRead && (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-emerald"
                            aria-label="Unread"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-600">
                            {item.message}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-end gap-2">
                      {href && (
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-forest hover:text-brand-emerald hover:underline"
                        >
                          <span>View</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                      {!item.isRead && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkRead(item._id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-emerald-200 hover:text-brand-forest disabled:opacity-50"
                        >
                          {isBusy ? "Saving..." : "Mark as read"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
