import { useEffect, useState } from "react";
import { useTheme } from '../../../context/ThemeContext.jsx';
import { registerUser } from '../../../services/api';

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "STAFF",
};

export default function CreateUserModal({ isOpen, onClose, onCreated }) {
  const { currentAccent } = useTheme() || {};
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const primaryBtn =
    currentAccent?.primary || "bg-amber-600 hover:bg-amber-700 text-white";
  const accentBorder = currentAccent?.border || "border-amber-500";
  const accentRing = currentAccent?.ring || "focus:ring-amber-500";

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setError("");
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      setError("Name, email, and a password (min 6 chars) are required.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const res = await registerUser({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      });
      onCreated?.(res.data?.user || res.user || res.data);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to create user.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = `mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`flex items-center justify-between border-b border-slate-200 border-l-4 ${accentBorder} pl-3 pb-3 dark:border-slate-800`}
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Create User
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                Name *
              </label>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                Email *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                Phone
              </label>
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                Role
              </label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
                <option value="STAFF">STAFF</option>
                <option value="CUSTOMER">CUSTOMER</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              Password * (min 6 chars)
            </label>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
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
              disabled={submitting}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer ${primaryBtn}`}
            >
              {submitting ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}