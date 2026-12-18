"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import apiFetch from "@/lib/api";
import { useSession } from "@/lib/auth-client";

const ROLE_TABS = [
  { key: "", label: "All Users" },
  { key: "admin", label: "Admins" },
  { key: "operator", label: "Operators" },
  { key: "customer", label: "Customers" },
];

export default function AdminUsersPage() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState(null);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      const query = roleFilter
        ? `?role=${encodeURIComponent(roleFilter)}`
        : "";
      const data = await apiFetch(`/api/users${query}`);
      setUsers(Array.isArray(data?.users) ? data.users : []);
    } catch (err) {
      setError(err?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const query = roleFilter
      ? `?role=${encodeURIComponent(roleFilter)}`
      : "";

    apiFetch(`/api/users${query}`)
      .then((data) => {
        if (active) {
          setUsers(Array.isArray(data?.users) ? data.users : []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Failed to load users.");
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
  }, [roleFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const handleRoleChange = async (userId, nextRole) => {
    try {
      setBusyId(userId);
      const data = await apiFetch(`/api/users/${userId}/role`, {
        method: "PATCH",
        body: { role: nextRole },
      });
      const updated = data?.user;
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? updated || { ...u, role: nextRole } : u))
      );
      toast.success("User role updated.");
    } catch (err) {
      toast.error(err?.message || "Could not update user role.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (user) => {
    const nextActive = !user.isActive;
    try {
      setBusyId(user.id);
      const data = await apiFetch(`/api/users/${user.id}/status`, {
        method: "PATCH",
        body: { isActive: nextActive },
      });
      const updated = data?.user;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? updated || { ...u, isActive: nextActive } : u
        )
      );
      toast.success(nextActive ? "User activated." : "User deactivated.");
    } catch (err) {
      toast.error(err?.message || "Could not update user status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            User Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage account roles and active status across Customers, Operators,
            and Admins.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filter users by role" className="flex flex-wrap gap-2">
          {ROLE_TABS.map((tab) => {
            const selected = roleFilter === tab.key;
            return (
              <button
                key={tab.key || "all"}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setLoading(true);
                  setRoleFilter(tab.key);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? "bg-brand-emerald text-white shadow-2xs"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="admin-user-search" className="sr-only">
            Search users
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="admin-user-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, phone..."
            className="block w-full rounded-xl border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No matching users found
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-users-caption"
            className="max-h-[580px] overflow-x-auto overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <table className="w-full min-w-[700px] border-separate border-spacing-0 text-left text-sm lg:min-w-0">
              <caption id="admin-users-caption" className="sr-only">
                Platform user accounts
              </caption>
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-3 pl-4"
                  >
                    Name
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Email
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Phone
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3 py-3"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 py-3 pr-4 pl-3 text-right"
                  >
                    Access Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isSelf = String(user.id) === String(currentUserId);
                  const isBusy = busyId === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/80">
                      <th
                        scope="row"
                        className="py-3.5 pr-3 pl-4 align-top font-semibold text-slate-900"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-words">
                            {user.name || "Unnamed User"}
                          </span>
                          {isSelf && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand-forest">
                              <ShieldCheck
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              You
                            </span>
                          )}
                        </div>
                      </th>
                      <td className="px-3 py-3.5 align-top break-all text-slate-600">
                        {user.email}
                      </td>
                      <td className="px-3 py-3.5 align-top whitespace-nowrap text-slate-600">
                        {user.phone || "—"}
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <select
                          aria-label={`Change role for ${user.email}`}
                          disabled={isSelf || isBusy}
                          value={user.role}
                          onChange={(e) =>
                            handleRoleChange(user.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-emerald focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                        >
                          <option value="customer">Customer</option>
                          <option value="operator">Operator</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            user.isActive
                              ? "bg-brand-tint text-brand-forest"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {user.isActive ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 pl-3 text-right align-top">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleStatus(user)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            user.isActive
                              ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              : "border-emerald-200 bg-brand-tint text-brand-forest hover:bg-emerald-100"
                          }`}
                        >
                          {user.isActive ? (
                            <>
                              <UserX
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Deactivate</span>
                            </>
                          ) : (
                            <>
                              <UserCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
