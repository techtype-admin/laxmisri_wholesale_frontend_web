import { useCallback, useEffect, useMemo, useState } from "react";
import { UserPlus, RefreshCw, KeyRound, Pencil, ShieldCheck, ShieldOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getAllUsers, toggleEmployeeStatus } from "../services/api";
import CreateUserModal from "../components/modals/users/CreateUserModal";
import EditUserModal from "../components/modals/users/EditUserModal";
import ResetUserPasswordModal from "../components/modals/users/ResetUserPasswordModal";

export default function Users() {
  const { user: currentUser } = useAuth() || {};
  const { currentAccent } = useTheme() || {};

  const primaryBtn =
    currentAccent?.primary || "bg-amber-600 hover:bg-amber-700 text-white";
  const accentBorder = currentAccent?.border || "border-amber-500";
  const accentText =
    currentAccent?.text || "text-amber-600 dark:text-amber-400";
  const accentRing = currentAccent?.ring || "focus:ring-amber-500";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [busyId, setBusyId] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getAllUsers();
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.users)
        ? res.data.users
        : [];
      setUsers(list);
    } catch (err) {
      // Fallback if GET /users endpoint is not yet added in auth.routes.js
      if (currentUser) {
        setUsers([currentUser]);
      }
      setError(
        err?.response?.data?.message ||
          err.message ||
          "Unable to load user directory."
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const role = String(u.role || "CUSTOMER").toUpperCase();
      if (roleFilter !== "ALL" && role !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const upsertUser = (updated) => {
    if (!updated) return;
    const id = updated._id || updated.id;
    setUsers((prev) => {
      const exists = prev.some((item) => (item._id || item.id) === id);
      return exists
        ? prev.map((item) => ((item._id || item.id) === id ? updated : item))
        : [updated, ...prev];
    });
  };

  const handleToggleStatus = async (targetUser) => {
    const id = targetUser._id || targetUser.id;
    if (!id) return;
    try {
      setBusyId(id);
      setError("");
      const nextActive = targetUser.isActive === false;
      const res = await toggleEmployeeStatus(id, { isActive: nextActive });
      const updated = res.data?.user || res.user || { ...targetUser, isActive: nextActive };
      upsertUser(updated);
      setBanner(
        res.data?.message ||
          `${updated.name} ${nextActive ? "enabled" : "disabled"}.`
      );
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || "Failed to update status."
      );
    } finally {
      setBusyId("");
    }
  };

  const currentUserId = currentUser?._id || currentUser?.id;

  return (
    <div className="min-h-screen bg-slate-50 p-6 transition-colors dark:bg-slate-950">
      <div className="mx-auto max-w-7xl space-y-6">
        <div
          className={`flex flex-col justify-between gap-4 border-l-4 ${accentBorder} bg-white p-5 shadow-sm dark:bg-slate-900 sm:flex-row sm:items-center`}
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Users &amp; Staff
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Manage accounts, roles, passwords, and employee access ({users.length}{" "}
              users)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadUsers}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-sm font-medium transition cursor-pointer ${primaryBtn}`}
            >
              <UserPlus className="h-4 w-4" />
              Add User
            </button>
          </div>
        </div>

        {banner && (
          <div className="flex items-center justify-between rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner("")}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className={`flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={`rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="MANAGER">MANAGER</option>
            <option value="STAFF">STAFF</option>
            <option value="CUSTOMER">CUSTOMER</option>
          </select>
        </div>

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Loading users...
          </div>
        ) : error && filteredUsers.length === 0 ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => {
                  const id = u._id || u.id;
                  const isActive = u.isActive !== false;
                  const isSelf = id && currentUserId && id === currentUserId;

                  return (
                    <tr
                      key={id || u.email}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {u.name}
                        </div>
                        <div className={`text-xs ${accentText}`}>{u.email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {u.phone || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {u.role || "CUSTOMER"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                          }`}
                        >
                          {isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                          : "Never"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingUser(u)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPasswordUser(u)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Password
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || busyId === id}
                            onClick={() => handleToggleStatus(u)}
                            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                              isActive
                                ? "bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                            }`}
                          >
                            {isActive ? (
                              <>
                                <ShieldOff className="h-3.5 w-3.5" />
                                Disable
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Enable
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateUserModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          upsertUser(created);
          setBanner(`Created user ${created?.email || ""}.`);
        }}
      />

      <EditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onUpdated={(updated) => {
          upsertUser(updated);
          setBanner(`Updated user ${updated?.email || ""}.`);
        }}
      />

      <ResetUserPasswordModal
        user={passwordUser}
        isSelf={
          Boolean(passwordUser) &&
          (passwordUser?._id || passwordUser?.id) === currentUserId
        }
        onClose={() => setPasswordUser(null)}
        onSuccess={(msg) => setBanner(msg)}
      />
    </div>
  );
}