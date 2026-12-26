import { useEffect, useState } from "react";
import { useTheme } from '../../../context/ThemeContext.jsx';
import { updateUserPassword } from '../../../services/api';

export default function ResetUserPasswordModal({ user, isSelf = false, onClose, onSuccess }) {
  const { currentAccent } = useTheme() || {};
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const primaryBtn =
    currentAccent?.primary || "bg-amber-600 hover:bg-amber-700 text-white";
  const accentBorder = currentAccent?.border || "border-amber-500";
  const accentRing = currentAccent?.ring || "focus:ring-amber-500";

  useEffect(() => {
    if (!user) return;
    setCurrentPassword("");
    setNewPassword("");
    setError("");
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      await updateUserPassword({
        userId: user._id || user.id,
        currentPassword: isSelf ? currentPassword : undefined,
        newPassword,
      });
      onSuccess?.(`Password updated for ${user.email}.`);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Password reset failed.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = `mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`flex items-center justify-between border-b border-slate-200 border-l-4 ${accentBorder} pl-3 pb-3 dark:border-slate-800`}
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Reset Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user.name} ({user.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {isSelf && (
            <div>
              <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                Current Password *
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              New Password * (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer ${primaryBtn}`}
            >
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}