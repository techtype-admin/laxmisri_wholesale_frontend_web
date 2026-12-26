import { useContext, useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { ThemeContext } from "../context/ThemeContext";
import Layout from "./Layout";

const ACCESS_DENIED_MESSAGE =
  "You don't have access. Please contact an administrator.";

const PRIVILEGED_ROLES = new Set(["ADMIN", "MANAGER", "STAFF", "HR"]);

const normalizeRole = (rawRole) =>
  String(rawRole || "")
    .toUpperCase()
    .trim()
    .replace(/[\s-]+/g, "_");

function clearStoredSession() {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("employeeId");
    localStorage.removeItem("employeeRole");
  } catch {
    // ignore storage errors
  }
}

function AccessDeniedBox({ redirectPath = "/store" }) {
  const navigate = useNavigate();
  const { theme, currentAccent } = useContext(ThemeContext) || {};
  const isDark = theme ? theme === "dark" : false;
  const btnClass = currentAccent?.primary || "bg-amber-600 hover:bg-amber-700 text-white";

  return (
    <div className="m-6 flex items-center justify-center min-h-[60vh]">
      <div
        className={`max-w-md w-full p-6 rounded-2xl border text-center space-y-4 ${
          isDark
            ? "bg-slate-900/90 border-slate-800 text-slate-100"
            : "bg-white border-gray-200 text-slate-800 shadow-sm"
        }`}
      >
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
          <ShieldAlert size={24} />
        </div>

        <h2 className="text-base font-bold">Access Restricted</h2>

        <p
          className={`text-xs leading-relaxed ${
            isDark ? "text-slate-300" : "text-gray-600"
          }`}
        >
          {ACCESS_DENIED_MESSAGE}
        </p>

        <button
          type="button"
          onClick={() => navigate(redirectPath, { replace: true })}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${btnClass}`}
        >
          <ArrowLeft size={14} />
          <span>Back to Store</span>
        </button>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, token: contextToken, loading, logout } =
    useContext(AuthContext) || {};
  const location = useLocation();

  const token =
    contextToken ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  const isDeactivated = Boolean(user && user.isActive === false);

  useEffect(() => {
    if (!loading && isDeactivated) {
      clearStoredSession();
      logout?.();
    }
  }, [isDeactivated, loading, logout]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-200 text-xs">
        Loading Laxmisri Workspace...
      </div>
    );
  }

  if (isDeactivated) {
    return (
      <Navigate
        to="/login?reason=deactivated"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const userRole = normalizeRole(
    user?.role ||
      user?.role_name ||
      user?.user_role ||
      localStorage.getItem("employeeRole")
  );

  const fallbackPath = PRIVILEGED_ROLES.has(userRole) ? "/home" : "/store";

  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map(normalizeRole);
    if (!normalizedAllowed.includes(userRole)) {
      return children ? (
        <AccessDeniedBox redirectPath={fallbackPath} />
      ) : (
        <Layout>
          <AccessDeniedBox redirectPath={fallbackPath} />
        </Layout>
      );
    }
  }

  return children ? children : <Layout />;
}