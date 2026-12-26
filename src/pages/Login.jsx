import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const DASHBOARD_ROUTE = "/dashboard";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { login, user, loading: authLoading } = useAuth();
  const { currentAccent } = useTheme() || {};

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isDeactivatedNotice = searchParams.get("reason") === "deactivated";

  const primaryBtnClass =
    currentAccent?.primary || "bg-amber-600 hover:bg-amber-700 text-white";
  const accentTextClass =
    currentAccent?.text || "text-amber-600 dark:text-amber-400";
  const accentBorderClass = currentAccent?.border || "border-amber-600";
  const accentRingClass = currentAccent?.ring || "focus:ring-amber-500";

  useEffect(() => {
    if (!authLoading && user) {
      navigate(DASHBOARD_ROUTE, { replace: true });
    }
  }, [authLoading, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || typeof login !== "function") return;

    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setError("Please enter your email (or mobile) and password.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const result = await login(trimmed, password);
      if (!result?.success) {
        setError(result?.message || "Invalid credentials. Please try again.");
        return;
      }

      navigate(DASHBOARD_ROUTE, { replace: true });
    } catch (err) {
      setError(err?.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className={`mb-6 border-l-4 ${accentBorderClass} pl-3.5`}>
          <Link
            to="/store"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Laxmisri <span className={accentTextClass}>Art &amp; Jewellery</span>
          </Link>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sign in to access your account or catalog workspace
          </p>
        </div>

        {isDeactivatedNotice && !error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Your account has been disabled. Please contact an administrator.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-identifier"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Email or Mobile
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or mobile number"
                className={`w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRingClass} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRingClass} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || authLoading}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${primaryBtnClass}`}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <Link
            to="/store"
            className="hover:text-amber-700 dark:hover:text-amber-400"
          >
            ← Back to Store
          </Link>
          <Link
            to="/register"
            className={`font-medium hover:underline ${accentTextClass}`}
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}